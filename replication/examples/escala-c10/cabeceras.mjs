// Cabeceras de seguridad, integridad de recursos y CORS por ambiente (contrato ENG-012).
// Todo es lógica pura sobre textos: no abre red ni lee archivos. Cada problema se
// devuelve como un hallazgo con código estable; el texto visible lo pone quien lo muestra.
import { createHash, randomBytes } from 'node:crypto';

const hallazgo = (code, cabecera, mensaje) => ({ code, cabecera, mensaje });

// Convierte "default-src 'self'; img-src 'self' data:" en un Map directiva → fuentes.
// Las directivas repetidas no se combinan: el navegador usa la primera y aquí también.
export function parsearCsp(texto) {
  const directivas = new Map();
  for (const parte of String(texto ?? '').split(';')) {
    const [nombre, ...fuentes] = parte.trim().split(/\s+/).filter(Boolean);
    if (nombre && !directivas.has(nombre.toLowerCase())) directivas.set(nombre.toLowerCase(), fuentes);
  }
  return directivas;
}

// Fuentes que rigen un tipo de recurso: su directiva propia o, si falta, default-src.
const fuentesDe = (csp, directiva) => csp.get(directiva) ?? csp.get('default-src') ?? null;

// Revisa un conjunto de cabeceras de respuesta. `cabeceras` es un objeto plano o un
// Headers; los nombres se comparan sin distinguir mayúsculas.
export function evaluarCabeceras(cabeceras) {
  const leer = nombre => (typeof cabeceras?.get === 'function'
    ? cabeceras.get(nombre)
    : Object.entries(cabeceras ?? {}).find(([k]) => k.toLowerCase() === nombre.toLowerCase())?.[1]) ?? null;
  const hallazgos = [];
  const textoCsp = leer('content-security-policy');
  if (!textoCsp) hallazgos.push(hallazgo('HEADERS_CSP_MISSING', 'content-security-policy', 'No hay política de contenido.'));
  else {
    const csp = parsearCsp(textoCsp);
    for (const directiva of ['script-src', 'style-src']) {
      const fuentes = fuentesDe(csp, directiva) ?? [];
      // 'unsafe-inline' permite ejecutar o aplicar lo que un atacante logre inyectar en la página.
      if (fuentes.includes("'unsafe-inline'"))
        hallazgos.push(hallazgo('HEADERS_CSP_UNSAFE_INLINE', directiva, `${directiva} permite 'unsafe-inline'.`));
      if (fuentes.includes("'unsafe-eval'"))
        hallazgos.push(hallazgo('HEADERS_CSP_UNSAFE_EVAL', directiva, `${directiva} permite 'unsafe-eval'.`));
      if (fuentes.some(f => f === '*' || f === 'https:' || f === 'http:'))
        hallazgos.push(hallazgo('HEADERS_CSP_WILDCARD', directiva, `${directiva} acepta cualquier origen.`));
    }
    if ((fuentesDe(csp, 'object-src') ?? []).join(' ') !== "'none'")
      hallazgos.push(hallazgo('HEADERS_CSP_OBJECT_SRC', 'object-src', "object-src debe ser 'none'."));
    // base-uri y frame-ancestors no heredan de default-src: hay que declararlas.
    if (!csp.has('base-uri')) hallazgos.push(hallazgo('HEADERS_CSP_BASE_URI', 'base-uri', 'Falta base-uri.'));
    if (!csp.has('frame-ancestors')) hallazgos.push(hallazgo('HEADERS_CSP_FRAME_ANCESTORS', 'frame-ancestors', 'Falta frame-ancestors.'));
  }
  // HSTS de al menos 180 días para que el navegador no vuelva a intentar HTTP.
  const edad = Number(/max-age=(\d+)/i.exec(leer('strict-transport-security') ?? '')?.[1] ?? 0);
  if (edad < 15_552_000) hallazgos.push(hallazgo('HEADERS_HSTS_WEAK', 'strict-transport-security', 'HSTS falta o dura menos de 180 días.'));
  if ((leer('x-content-type-options') ?? '').toLowerCase() !== 'nosniff')
    hallazgos.push(hallazgo('HEADERS_NOSNIFF_MISSING', 'x-content-type-options', 'Falta nosniff.'));
  if (!leer('referrer-policy')) hallazgos.push(hallazgo('HEADERS_REFERRER_MISSING', 'referrer-policy', 'Falta Referrer-Policy.'));
  return { ok: hallazgos.length === 0, hallazgos };
}

// Alternativa a 'unsafe-inline': un nonce nuevo por respuesta. Solo los <script> y <style>
// que llevan ese nonce se ejecutan; lo inyectado no lo conoce.
export const generarNonce = () => randomBytes(16).toString('base64');

export function politicaEstricta({ nonce, conexiones = [] }) {
  if (!nonce || !/^[A-Za-z0-9+/=]{16,}$/.test(nonce))
    throw Object.assign(new Error('Nonce ausente o demasiado corto'), { code: 'HEADERS_NONCE_INVALID' });
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`,
    `style-src 'self' 'nonce-${nonce}'`,
    "img-src 'self' data:",
    `connect-src ${["'self'", ...conexiones].join(' ')}`,
    "object-src 'none'", "base-uri 'self'", "frame-ancestors 'none'", "form-action 'self'",
  ].join('; ');
}

// Integridad de subrecursos (SRI): el navegador rechaza un archivo externo cuyo
// resumen no coincide, así un CDN comprometido no puede cambiar el código.
export const calcularIntegridad = bytes => `sha384-${createHash('sha384').update(bytes).digest('base64')}`;

export function verificarSri(recursos, origenPropio) {
  const hallazgos = [];
  for (const { src, integrity } of recursos) {
    const url = new URL(src, origenPropio);
    if (url.origin === new URL(origenPropio).origin) continue; // origen propio: no hace falta
    if (!integrity) hallazgos.push(hallazgo('SRI_MISSING', src, 'Recurso externo sin integrity.'));
    else if (!/^sha(256|384|512)-[A-Za-z0-9+/]+={0,2}$/.test(integrity))
      hallazgos.push(hallazgo('SRI_INVALID', src, 'integrity con formato inválido.'));
  }
  return { ok: hallazgos.length === 0, hallazgos };
}

// CORS cerrado: una lista explícita de orígenes por ambiente. Producción no acepta
// orígenes locales ni el comodín, y nunca se refleja el origen que llega sin comprobarlo.
export function crearCors({ ambiente, origenes }) {
  const lista = origenes?.[ambiente];
  if (!Array.isArray(lista)) throw Object.assign(new Error(`Ambiente sin orígenes: ${ambiente}`), { code: 'CORS_ENVIRONMENT_UNKNOWN' });
  if (lista.includes('*')) throw Object.assign(new Error('El comodín no se permite'), { code: 'CORS_WILDCARD_FORBIDDEN' });
  if (ambiente === 'produccion' && lista.some(o => /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|$)/.test(o)))
    throw Object.assign(new Error('Producción no acepta orígenes locales'), { code: 'CORS_LOCAL_ORIGIN_IN_PRODUCTION' });
  const permitidos = new Set(lista);
  return {
    // Devuelve las cabeceras para un origen permitido, o null: sin cabeceras el navegador bloquea.
    cabeceras(origen) {
      if (!permitidos.has(origen)) return null;
      return { 'Access-Control-Allow-Origin': origen, 'Access-Control-Allow-Credentials': 'true', Vary: 'Origin' };
    },
  };
}
