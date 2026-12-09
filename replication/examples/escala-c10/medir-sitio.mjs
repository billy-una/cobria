// Mide el presupuesto del cliente (ENG-013) sobre el sitio de COBRIA ya construido, sin
// desplegar ni abrir red: carga el Worker de sitio/dist, le pide cada ruta del mapa del
// sitio y lee los recursos de sitio/dist/client. Escribe mediciones/sitio-cliente.json.
// Requiere antes: npm run build --prefix sitio
// Uso: node replication/examples/escala-c10/medir-sitio.mjs
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { medirRuta, evaluarPresupuesto } from './presupuesto-cliente.mjs';

const sitio = new URL('../../../sitio/dist/', import.meta.url);
const cliente = new URL('client/', sitio);
let worker, mapa, buildId;
try {
  worker = (await import(new URL('server/index.js', sitio).href)).default;
  mapa = await readFile(new URL('sitemap.xml', cliente), 'utf8');
  buildId = (await readFile(new URL('server/BUILD_ID', sitio), 'utf8')).trim();
} catch {
  console.log(JSON.stringify({ code: 'SITE_BUILD_MISSING', pista: 'npm run build --prefix sitio' }));
  process.exit(2);
}
const presupuesto = JSON.parse(await readFile(new URL('./presupuesto-cliente.json', import.meta.url), 'utf8'));
const leerRecurso = async ruta => { try { return await readFile(new URL(decodeURIComponent(ruta).replace(/^\//, ''), cliente)); } catch { return null; } };
// La plataforma sirve los archivos públicos con ASSETS; aquí salen de dist/client.
const env = { ASSETS: { fetch: async solicitud => { const b = await leerRecurso(new URL(solicitud.url).pathname); return b ? new Response(b) : new Response('No existe', { status: 404 }); } } };
const ctx = { waitUntil() {}, passThroughOnException() {} };

const rutas = [...mapa.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => new URL(m[1]).pathname);
const mediciones = [], hallazgos = [], memoria = new Map();
for (const ruta of rutas) {
  const respuesta = await worker.fetch(new Request(`https://cobria.test${ruta}`), env, ctx);
  if (respuesta.status !== 200) { hallazgos.push({ code: 'BUDGET_ROUTE_UNAVAILABLE', ruta, estado: respuesta.status }); continue; }
  const medicion = await medirRuta({ ruta, html: await respuesta.text(), leerRecurso, memoria });
  mediciones.push(medicion);
  hallazgos.push(...evaluarPresupuesto(medicion, presupuesto).hallazgos);
}

const resumen = tipo => {
  const v = mediciones.map(m => m[tipo].comprimido).sort((a, b) => a - b);
  return { minimo: v[0], mediana: v[Math.floor(v.length / 2)], maximo: v.at(-1), limite: presupuesto[tipo].valor };
};
const porCodigo = {};
for (const h of hallazgos) porCodigo[h.code] = (porCodigo[h.code] ?? 0) + 1;
const salida = {
  kind: 'medicion-presupuesto-cliente',
  comando: 'node replication/examples/escala-c10/medir-sitio.mjs',
  construccion: { buildId, requisito: 'npm run build --prefix sitio' },
  compresion: 'brotli calidad 11',
  rutas: mediciones.length,
  resumen: { html: resumen('html'), js: resumen('js'), css: resumen('css'), fuentes: resumen('fuentes') },
  formatosDeFuente: [...new Set(mediciones.flatMap(m => m.fuentes.formatos))],
  // Cota superior: todos los archivos de las familias que usan los estilos. El navegador
  // baja solo los pesos que aparecen en la página, pero cada uno es un archivo completo.
  fuentesPorArchivo: [...memoria].filter(([p]) => p.startsWith('/fonts/') && !p.endsWith('.css')).map(([ruta, t]) => ({ ruta, ...t })),
  rutasJsMayores: [...mediciones].sort((a, b) => b.js.comprimido - a.js.comprimido || a.ruta.localeCompare(b.ruta)).slice(0, 5).map(m => ({ ruta: m.ruta, js: m.js.comprimido, modulos: m.js.archivos })),
  rutasSinContenidoSinJs: mediciones.filter(m => !m.sinJs.tieneH1 || m.sinJs.caracteres < presupuesto.textoSinJs.valor).map(m => m.ruta),
  hallazgosPorCodigo: porCodigo,
  detalle: mediciones.map(({ ruta, html, js, css, fuentes, diferido, sinJs }) => ({
    ruta, html: html.comprimido, js: js.comprimido, modulosJs: js.archivos, css: css.comprimido, fuentes: fuentes.comprimido, diferidos: diferido.modulos, caracteresSinJs: sinJs.caracteres,
  })),
};
await mkdir(new URL('./mediciones/', import.meta.url), { recursive: true });
await writeFile(new URL('./mediciones/sitio-cliente.json', import.meta.url), JSON.stringify(salida, null, 2) + '\n');
console.log(JSON.stringify({ ...salida, detalle: `${salida.detalle.length} rutas en mediciones/sitio-cliente.json` }, null, 2));
