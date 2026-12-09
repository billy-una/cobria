/**
 * Punto de entrada del servidor publicado (un Worker de Cloudflare).
 *
 * Recibe cada petición y decide, en este orden:
 * 1. redirecciones permanentes de rutas antiguas (routing-policy.json);
 * 2. archivos estáticos declarados (fuentes, PDF, lecturas, fichas HTML);
 * 3. el índice del archivo histórico /archivo;
 * 4. el optimizador de imágenes de Vinext;
 * 5. todo lo demás lo dibuja la aplicación React (handler).
 * Toda respuesta pasa por secure(), que añade las cabeceras de seguridad y caché.
 * Las páginas de la aplicación reciben un nonce nuevo por respuesta: Vinext lo lee de
 * la cabecera Content-Security-Policy de la petición y lo pone en cada <script> que
 * genera, así la política no necesita 'unsafe-inline'.
 * Lo prueban tests/rendered-html.test.mjs (cabeceras, rutas) y tests/stream-pc8.test.mjs.
 */
import { handleImageOptimization, DEFAULT_DEVICE_SIZES, DEFAULT_IMAGE_SIZES } from "vinext/server/image-optimization";
import handler from "vinext/server/app-router-entry";
import routing from "./routing-policy.json";

// Recursos que la plataforma entrega al Worker: ASSETS sirve archivos estáticos;
// IMAGES transforma imágenes.
interface Env {
  ASSETS: Fetcher;
  IMAGES: {
    input(stream: ReadableStream): {
      transform(options: Record<string, unknown>): {
        output(options: { format: string; quality: number }): Promise<{ response(): Response }>;
      };
    };
  };
}

// Contexto de ejecución. hostRuntime === "node" solo lo pone el servidor Node local,
// nunca una cabecera del cliente.
interface ExecutionContext {
  hostRuntime?: "node";
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

// Imágenes SVG: los archivos .svg no pasan por el optimizador; se sirven directamente.
// Para optimizarlos habría que activar dangerouslyAllowSVG en next.config.ts, lo que
// no se hace porque un SVG puede contener código.

const worker = {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const redirects: Record<string, string> = routing.redirects;

    // 1. Rutas antiguas: redirección permanente (308 conserva el método HTTP).
    if (redirects[url.pathname]) {
      return secure(Response.redirect(new URL(redirects[url.pathname], url), 308));
    }

    // No servir index.html heredados sobre las rutas de la aplicación. Los recursos
    // explícitos sí pasan por ASSETS y reciben los mismos controles que el HTML.
    if (routing.assetPaths.includes(url.pathname) || routing.assetPrefixes.some(prefix => url.pathname.startsWith(prefix))) {
      if (!env.ASSETS) {
        // El adaptador Node resuelve la señal de archivo estático de Vinext.
        // hostRuntime procede del contexto del servidor, nunca de un header.
        if (ctx?.hostRuntime === "node") return secure(await handler.fetch(request, env, ctx), url.pathname.startsWith("/archivo/"));
        return secure(new Response("Recurso no disponible", {status: 503}));
      }
      return secure(await env.ASSETS.fetch(request), url.pathname.startsWith("/archivo/"));
    }

    // 3. /archivo o /archivo/ sirve su index.html; el archivo histórico no se indexa en buscadores.
    if (/^\/archivo\/?$/.test(url.pathname)) {
      const assetUrl = new URL(url);
      assetUrl.pathname = `${url.pathname.replace(/\/$/, "")}/index.html`;
      if (!env.ASSETS) return secure(Response.redirect(assetUrl, 307), url.pathname.startsWith("/archivo"));
      const asset = await env.ASSETS.fetch(new Request(assetUrl, request));
      if (asset.status !== 404) return secure(asset, url.pathname.startsWith("/archivo"));
    }

    // 4. Optimizador de imágenes: solo acepta los anchos predefinidos.
    if (url.pathname === "/_vinext/image") {
      const allowedWidths = [...DEFAULT_DEVICE_SIZES, ...DEFAULT_IMAGE_SIZES];
      return secure(await handleImageOptimization(request, {
        fetchAsset: (path) => env.ASSETS.fetch(new Request(new URL(path, request.url))),
        transformImage: async (body, { width, format, quality }) => {
          const result = await env.IMAGES.input(body).transform(width > 0 ? { width } : {}).output({ format, quality });
          return result.response();
        },
      }, allowedWidths));
    }

    // 5. Páginas de la aplicación.
    const nonce = crearNonce();
    const conNonce = new Request(request, { headers: cabecerasConNonce(request.headers, nonce) });
    return secure(await handler.fetch(conNonce, env, ctx), url.pathname.startsWith("/archivo/"), nonce);
  },
};

/** 16 bytes aleatorios en base64: un valor que un atacante no puede adivinar ni reutilizar. */
function crearNonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...bytes));
}

/** Política de contenido. Sin nonce (archivos estáticos) no se permite ningún script
 *  en línea; con nonce, solo los que lo llevan. Ningún estilo en línea se permite. */
function politicaDeContenido(nonce?: string): string {
  const scripts = nonce ? `'self' 'nonce-${nonce}'` : "'self'";
  return `default-src 'self'; script-src ${scripts}; style-src 'self'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'; upgrade-insecure-requests`;
}

/** Copia las cabeceras de la petición y añade la política con el nonce para Vinext. */
function cabecerasConNonce(original: Headers, nonce: string): Headers {
  const headers = new Headers(original);
  headers.set("Content-Security-Policy", politicaDeContenido(nonce));
  return headers;
}

/**
 * Copia la respuesta y añade cabeceras de seguridad: política de contenido que solo
 * permite recursos del propio sitio, HTTPS obligatorio, sin incrustar en marcos,
 * permisos de cámara, micrófono y similares desactivados.
 * Caché: el HTML y las redirecciones usan htmlCacheControl; PDF y JSON usan
 * mutableCacheControl (ambos en routing-policy.json). Con `archive` se pide a los
 * buscadores no indexar la página.
 */
function secure(response: Response, archive = false, nonce?: string): Response {
  const headers = new Headers(response.headers);
  headers.set("Content-Security-Policy", politicaDeContenido(nonce));
  headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Frame-Options", "DENY");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=()");
  headers.set("Cross-Origin-Opener-Policy", "same-origin");
  // Vinext marca los archivos estáticos con un símbolo interno; de ahí se lee su ruta
  // para decidir la caché aunque la respuesta no traiga Content-Type.
  const signal = Symbol.for('vinext.static-file-signal');
  const descriptor = Object.getOwnPropertyDescriptor(response, signal);
  const staticPath = typeof descriptor?.value === 'string' ? descriptor.value : '';
  const mediaType = headers.get("Content-Type") ?? "";
  if (mediaType.includes("text/html") || /\.html$/.test(staticPath) || response.status >= 300) headers.set("Cache-Control", routing.htmlCacheControl);
  else if (mediaType.includes("application/pdf") || mediaType.includes("application/json") || /\.(pdf|json)$/.test(staticPath)) headers.set("Cache-Control", routing.mutableCacheControl);
  if (archive) headers.set("X-Robots-Tag", "noindex, nofollow");
  const secured = new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  // Vinext señala recursos públicos con un símbolo interno, no con un header del
  // cliente. Conservarlo evita respuestas 200 vacías al envolver la respuesta.
  if (descriptor && typeof descriptor.value === 'string') Object.defineProperty(secured, signal, descriptor);
  return secured;
}

export default worker;
