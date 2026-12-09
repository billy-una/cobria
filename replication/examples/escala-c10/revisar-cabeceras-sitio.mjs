// Aplica la revisión de cabeceras (ENG-012) al propio sitio de COBRIA, sin desplegar:
// carga el Worker construido (sitio/dist), le pide una página y un archivo estático y
// evalúa las cabeceras que devuelve de verdad. Comprueba además que cada <script>
// ejecutable de la página lleve el nonce de la política. Es uno de los dos archivos del
// taller que leen fuera de su carpeta; si el sitio no está construido, lo dice y termina
// con código 2.
// Requiere antes: npm run build --prefix sitio
// Uso: node replication/examples/escala-c10/revisar-cabeceras-sitio.mjs
import { evaluarCabeceras, parsearCsp } from './cabeceras.mjs';

let worker;
try { worker = (await import(new URL('../../../sitio/dist/server/index.js', import.meta.url).href)).default; } catch {
  console.log(JSON.stringify({ code: 'SITE_BUILD_MISSING', pista: 'npm run build --prefix sitio' }));
  process.exit(2);
}
const env = { ASSETS: { fetch: async () => new Response('', { status: 404 }) } };
const ctx = { waitUntil() {}, passThroughOnException() {} };
const revisar = async ruta => {
  const respuesta = await worker.fetch(new Request(`https://cobria.test${ruta}`), env, ctx);
  return { ruta, cabeceras: respuesta.headers, html: await respuesta.text() };
};

const resultados = [];
for (const { ruta, cabeceras, html } of [await revisar('/'), await revisar('/robots.txt')]) {
  const r = evaluarCabeceras(cabeceras);
  // El nonce de script-src debe estar en cada script ejecutable (JSON-LD no se ejecuta).
  const nonce = (parsearCsp(cabeceras.get('content-security-policy')).get('script-src') ?? [])
    .find(f => f.startsWith("'nonce-"))?.slice(7, -1);
  const scripts = [...html.matchAll(/<script\b([^>]*)>/g)].map(m => m[1]).filter(a => !/type="application\/ld\+json"/.test(a));
  const sinNonce = nonce ? scripts.filter(a => !a.includes(`nonce="${nonce}"`)).length : scripts.length;
  if (sinNonce) r.hallazgos.push({ code: 'HEADERS_SCRIPT_WITHOUT_NONCE', cabecera: 'script-src', mensaje: `${sinNonce} scripts sin el nonce de la política.` });
  resultados.push({ ruta, ok: r.hallazgos.length === 0, scripts: scripts.length, hallazgos: r.hallazgos });
}
const ok = resultados.every(r => r.ok);
console.log(JSON.stringify({ kind: 'revision-cabeceras-sitio', fuente: 'sitio/dist (Worker construido)', ok, resultados }, null, 2));
process.exit(ok ? 0 : 1);
