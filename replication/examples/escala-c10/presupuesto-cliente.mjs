// Presupuesto del cliente (contrato ENG-013): mide los bytes que el navegador descarga de
// verdad por ruta, a partir del HTML servido y de los archivos construidos, y los compara
// con un presupuesto. Lógica pura: quien llama entrega el HTML y una función para leer
// cada recurso, así sirve igual para un sitio real que para las pruebas.
import { brotliCompressSync, constants } from 'node:zlib';

const error = (code, message) => Object.assign(new Error(message), { code });

// Bytes transferidos: brotli con calidad 11, la que suelen usar los CDN para archivos
// estáticos. El HTML dinámico suele ir con menos compresión: es un mínimo, no un máximo.
export const comprimido = bytes => brotliCompressSync(bytes, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }).length;

const atributo = (etiqueta, nombre) => new RegExp(`\\s${nombre}=(?:"([^"]*)"|'([^']*)')`, 'i').exec(etiqueta)?.slice(1).find(v => v !== undefined) ?? null;

// Recursos que el HTML pide al cargar: scripts con src, hojas de estilo y módulos
// precargados. Las precargas de estilo cuentan como estilo; los scripts en línea
// (JSON-LD y la carga de datos del servidor) ya están dentro del HTML.
export function extraerRecursos(html) {
  const scripts = new Set(), estilos = new Set();
  for (const [etiqueta] of html.matchAll(/<script\b[^>]*>/gi)) {
    const src = atributo(etiqueta, 'src');
    if (src) scripts.add(src);
  }
  for (const [etiqueta] of html.matchAll(/<link\b[^>]*>/gi)) {
    const rel = (atributo(etiqueta, 'rel') ?? '').toLowerCase(), href = atributo(etiqueta, 'href');
    if (!href) continue;
    if (rel === 'modulepreload') scripts.add(href);
    else if (rel === 'stylesheet' || (rel === 'preload' && atributo(etiqueta, 'as') === 'style')) estilos.add(href);
  }
  return { scripts: [...scripts], estilos: [...estilos] };
}

// Importaciones de un módulo ya construido. Las estáticas se descargan con él; las
// dinámicas (import("...")) solo cuando el código las pide: son carga diferida.
export function importsDe(codigo) {
  const estaticos = new Set(), dinamicos = new Set();
  for (const m of codigo.matchAll(/(?:\bfrom\s*|\bimport\s*)["']([^"']+\.js)["']/g)) estaticos.add(m[1]);
  for (const m of codigo.matchAll(/\bimport\(\s*["']([^"']+\.js)["']\s*\)/g)) dinamicos.add(m[1]);
  for (const d of dinamicos) estaticos.delete(d);
  return { estaticos: [...estaticos], dinamicos: [...dinamicos] };
}

// Fuentes que una hoja de estilo declara, por familia, y familias que usa fuera de @font-face.
export function fuentesDe(css) {
  const declaradas = [];
  for (const [bloque] of css.matchAll(/@font-face\s*{[^}]*}/g)) {
    const familia = /font-family:\s*['"]?([^;'"]+)/.exec(bloque)?.[1]?.trim();
    for (const [, url] of bloque.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)) declaradas.push({ familia, url });
  }
  const usadas = new Set();
  // También cuentan las variables que guardan familias (--font-titulos: 'Manrope', …).
  for (const [, lista] of css.replace(/@font-face\s*{[^}]*}/g, '').matchAll(/(?:font-family|--[\w-]*font[\w-]*):\s*([^;}]+)/g))
    for (const nombre of lista.split(',')) usadas.add(nombre.trim().replace(/^['"]|['"]$/g, ''));
  return { declaradas, usadas };
}

const resolver = (base, ruta) => new URL(ruta, new URL(base, 'https://sitio.local/')).pathname;

// Mide una ruta. `leerRecurso(rutaAbsoluta)` devuelve un Buffer o null si no existe.
// `memoria` (un Map opcional) guarda lo ya comprimido: las rutas comparten casi todos sus
// recursos y comprimir con calidad 11 es lento.
export async function medirRuta({ ruta, html, leerRecurso, memoria = new Map() }) {
  if (typeof html !== 'string' || typeof leerRecurso !== 'function') throw error('BUDGET_INPUT_INVALID', 'Faltan el HTML o el lector');
  const faltantes = [];
  const leer = async p => { const b = await leerRecurso(p); if (!b) faltantes.push(p); return b; };
  const tamano = (p, bytes) => {
    if (!memoria.has(p)) memoria.set(p, { crudo: bytes.length, comprimido: comprimido(bytes) });
    return memoria.get(p);
  };
  const sumar = archivos => archivos.reduce((t, a) => ({ crudo: t.crudo + a.crudo, comprimido: t.comprimido + a.comprimido }), { crudo: 0, comprimido: 0 });
  const { scripts, estilos } = extraerRecursos(html);

  // JavaScript: cada módulo del HTML más sus importaciones estáticas, una sola vez.
  const js = new Map(), diferidos = new Set(), pendientes = scripts.map(s => resolver(ruta, s));
  while (pendientes.length) {
    const p = pendientes.shift();
    if (js.has(p)) continue;
    const bytes = await leer(p);
    if (!bytes) { js.set(p, null); continue; }
    js.set(p, { ruta: p, ...tamano(p, bytes) });
    const { estaticos, dinamicos } = importsDe(bytes.toString('utf8'));
    for (const e of estaticos) pendientes.push(resolver(p, e));
    for (const d of dinamicos) diferidos.add(resolver(p, d));
  }
  for (const p of js.keys()) diferidos.delete(p);

  // CSS y las fuentes de las familias que esos estilos usan (cota superior: el navegador
  // baja solo los pesos que aparecen en la página).
  const css = [], declaradas = [], usadas = new Set();
  for (const e of estilos.map(s => resolver(ruta, s))) {
    const bytes = await leer(e);
    if (!bytes) continue;
    css.push({ ruta: e, ...tamano(e, bytes) });
    const f = fuentesDe(bytes.toString('utf8'));
    declaradas.push(...f.declaradas.map(d => ({ ...d, url: resolver(e, d.url) })));
    f.usadas.forEach(u => usadas.add(u));
  }
  const fuentes = [];
  for (const { familia, url } of declaradas) {
    if (!usadas.has(familia) || fuentes.some(f => f.ruta === url)) continue;
    const bytes = await leer(url);
    if (bytes) fuentes.push({ ruta: url, familia, ...tamano(url, bytes) });
  }

  // Contenido sin JavaScript: la página trae su título y su texto principal en el HTML.
  const principal = /<main\b[^>]*>([\s\S]*?)<\/main>/i.exec(html)?.[1] ?? '';
  const texto = principal.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const htmlBytes = Buffer.from(html);
  const archivosJs = [...js.values()].filter(Boolean);
  return {
    ruta,
    html: { crudo: htmlBytes.length, comprimido: comprimido(htmlBytes) },
    js: { ...sumar(archivosJs), archivos: archivosJs.length },
    css: { ...sumar(css), archivos: css.length },
    fuentes: { ...sumar(fuentes), archivos: fuentes.length, formatos: [...new Set(fuentes.map(f => f.ruta.split('.').pop()))] },
    diferido: { modulos: diferidos.size },
    sinJs: { tieneMain: principal.length > 0, tieneH1: /<h1\b/i.test(html), caracteres: texto.length },
    faltantes: [...new Set(faltantes)],
  };
}

// Compara una medición con el presupuesto (bytes comprimidos por tipo). Cada exceso y
// cada página que necesita JavaScript para mostrar su contenido es un hallazgo.
export function evaluarPresupuesto(medicion, presupuesto) {
  for (const tipo of ['html', 'js', 'css', 'fuentes'])
    if (!(presupuesto?.[tipo]?.valor > 0)) throw error('BUDGET_LIMIT_REQUIRED', `Falta el límite de ${tipo}`);
  const hallazgos = [];
  for (const tipo of ['html', 'js', 'css', 'fuentes'])
    if (medicion[tipo].comprimido > presupuesto[tipo].valor)
      hallazgos.push({ code: `BUDGET_${tipo.toUpperCase()}_EXCEEDED`, ruta: medicion.ruta, medido: medicion[tipo].comprimido, limite: presupuesto[tipo].valor });
  const minimo = presupuesto.textoSinJs?.valor ?? 200;
  if (!medicion.sinJs.tieneH1 || medicion.sinJs.caracteres < minimo)
    hallazgos.push({ code: 'CONTENT_REQUIRES_JS', ruta: medicion.ruta, caracteres: medicion.sinJs.caracteres });
  if (medicion.faltantes.length) hallazgos.push({ code: 'BUDGET_ASSET_MISSING', ruta: medicion.ruta, faltantes: medicion.faltantes });
  return { ok: hallazgos.length === 0, hallazgos };
}
