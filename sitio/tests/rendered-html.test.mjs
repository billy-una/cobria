import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const read = path => readFile(new URL(path, import.meta.url), "utf8");
const securityHeaders = ["content-security-policy","strict-transport-security","x-content-type-options","x-frame-options","referrer-policy","permissions-policy"];

async function loadWorker(label) {
  const workerUrl=new URL("../dist/server/index.js",import.meta.url);
  workerUrl.searchParams.set(label,`${process.pid}-${Date.now()}-${Math.random()}`);
  return (await import(workerUrl.href)).default;
}
const env={ASSETS:{fetch:async request=>{const pathname=new URL(request.url).pathname.replace(/^\//,"");try{return new Response(await readFile(new URL(`../public/${pathname}`,import.meta.url)),{status:200,headers:{"content-type":pathname.endsWith(".html")?"text/html; charset=utf-8":"application/octet-stream"}})}catch{return new Response("Not found",{status:404})}}}};
const ctx={waitUntil(){},passThroughOnException(){}};

test("la publicación conserva un único sitio y 30 fichas indexables", async () => {
  const [sitemap,pattern,robots,archive]=await Promise.all([read("../public/sitemap.xml"),read("../public/patrones/objeto-canonico/index.html"),read("../public/robots.txt"),read("../public/archivo/index.html")]);
  assert.equal((sitemap.match(/<url>/g)||[]).length,51);
  for(const obsolete of ["core-1-1","core-1-2","caso","rutas","errores","decidir","archivo"]) assert.doesNotMatch(sitemap,new RegExp(`/${obsolete}`));
  assert.match(pattern,/application\/ld\+json/); assert.match(pattern,/<h1>Objeto canónico<\/h1>/); assert.match(pattern,/data-copy="contrato"/); assert.match(pattern,/guía de software/);
  assert.match(robots,/Disallow: \/archivo\//); assert.match(archive,/noindex,nofollow/); assert.match(archive,/Archivo histórico/);
  await assert.rejects(access(new URL("../public/index.html",import.meta.url)));
});

test("cada descarga publicada coincide con el manifiesto SHA-256", async () => {
  const [manifest,canonical]=await Promise.all([read("../public/downloads/manifest.json"),read("../public/cobria-canonical.json")].map(async value=>JSON.parse(await value)));
  assert.equal(manifest.items.length,6); assert.equal(manifest.version,canonical.identity.ecosystemVersion); assert.equal(manifest.publicationDate,canonical.release.candidateDate);
  for(const item of manifest.items){const data=await readFile(new URL(`../public${item.href}`,import.meta.url));assert.equal(data.length,item.bytes);assert.equal(createHash("sha256").update(data).digest("hex"),item.sha256);assert.match(item.source,/^output\/pdf\//)}
});

test("la aplicación renderizada conserva identidad, navegación y estado candidato", async () => {
  const worker=await loadWorker("identity");
  for(const route of ["/","/fundamentos","/explorar","/mapa","/laboratorio","/recursos","/historia","/privacidad"]){const response=await worker.fetch(new Request(`http://localhost${route}`,{headers:{accept:"text/html"}}),env,ctx);const html=await response.text();assert.equal(response.status,200,route);assert.match(html,/<html lang="es"/);assert.match(html,/COBRIA/);for(const header of securityHeaders)assert.ok(response.headers.has(header),`${route}: ${header}`)}
  const resources=await worker.fetch(new Request("http://localhost/recursos",{headers:{accept:"text/html"}}),env,ctx);const html=await resources.text();const canonical=JSON.parse(await read("../public/cobria-canonical.json"));assert.match(html,new RegExp(canonical.identity.ecosystemVersion.replaceAll(".","\\.")));assert.match(html,/candidata no estable/i);assert.match(html,/SHA-256/);assert.match(html,/Autoridad y límites/);assert.doesNotMatch(html,/versión estable publicada/i);
});

test("las rutas heredadas redirigen y no se publican como páginas paralelas", async () => {
  const worker=await loadWorker("redirects");
  const expected={"/core-1-1":"/core","/core-1-2":"/core","/caso":"/construir","/rutas":"/mapa","/errores":"/calidad","/decidir":"/laboratorio"};
  for(const [from,to] of Object.entries(expected)){const response=await worker.fetch(new Request(`https://example.test${from}`),env,ctx);assert.equal(response.status,308);assert.equal(new URL(response.headers.get("location")).pathname,to);for(const header of securityHeaders)assert.ok(response.headers.has(header))}
});

test("las fichas y el archivo se sirven mediante sus rutas limpias", async () => {
  const worker=await loadWorker("static-clean-routes");
  const pattern=await worker.fetch(new Request("https://example.test/patrones/objeto-canonico"),env,ctx);const patternHtml=await pattern.text();assert.equal(pattern.status,200);assert.match(patternHtml,/<main id="contenido">/);assert.match(patternHtml,/Copiar/);
  const archive=await worker.fetch(new Request("https://example.test/archivo"),env,ctx);assert.equal(archive.status,200);assert.equal(archive.headers.get("x-robots-tag"),"noindex, nofollow");
});

test("los estilos conservan tipografía, foco, movimiento reducido y navegación móvil", async () => {
  const [css,manual]=await Promise.all([read("../app/globals.css"),read("../app/manual.css")]);
  assert.match(css,/var\(--font-geist-sans\)/); assert.doesNotMatch(`${css}${manual}`,/Iowan Old Style|Palatino Linotype/); assert.match(css,/:focus-visible/); assert.match(css,/prefers-reduced-motion/); assert.match(css,/min-height:44px/);
});

test("el paquete no conserva configuración SQLite o D1 activa", async () => {
  const [pkg,vite]=await Promise.all([read("../package.json"),read("../vite.config.ts")]);
  assert.doesNotMatch(`${pkg}${vite}`,/sqlite|drizzle|\bD1\b/i);
});
