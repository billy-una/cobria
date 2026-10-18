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

test('C10 recorrido, repaso y tipo de fragmento son visibles en el manual y las lecciones',async()=>{
  const worker=await loadWorker('c10-reader');
  const curriculum=JSON.parse(await read('../../editorial/curriculum.json'));
  const reading=JSON.parse(await read('../../editorial/c10/reader-guide.json'));
  for(const course of curriculum.modules){
    const response=await worker.fetch(new Request(`https://cobria.test${course.route}`,{headers:{accept:'text/html'}}),env,ctx);
    assert.equal(response.status,200);const html=(await response.text()).replace(/<!--[\s\S]*?-->/g,'');
    for(const marker of ['En esta parte','id="repaso"','Antes de continuar','Comparar con una respuesta orientativa',reading.codeLabels[course.lessons[0].codeKind]])assert.ok(html.includes(marker),`${course.key}: ${marker}`);
    if(course.key==='inicio')assert.ok(html.includes('Cómo avanzar sin perderse'));
    const lesson=await worker.fetch(new Request(`https://cobria.test/aprender/${course.key}/1`,{headers:{accept:'text/html'}}),env,ctx);
    assert.equal(lesson.status,200);assert.ok((await lesson.text()).includes('Repasar esta parte'));
  }
});

test('C9 conecta documentación y herramientas con simulación y límites',async()=>{
  const worker=await loadWorker('c9-documentation');
  for(const courseKey of ['documentacion','herramientas']){
    const response=await worker.fetch(new Request(`https://cobria.test/${courseKey}`,{headers:{accept:'text/html'}}),env,ctx);
    assert.equal(response.status,200);const html=(await response.text()).replace(/<!--[\s\S]*?-->/g,'');
    for(const marker of ['Documentar y generar sin perder el control','recorrido.mjs','no implementan automáticamente reglas de negocio','ADR-C8-AGREGADO-LOCAL.md','RECUPERACION-C8.md'])assert.ok(html.includes(marker),`${courseKey}: ${marker}`);
  }
});

test('C8 explica integración documental real sin ejecutar un motor en el sitio',async()=>{
  const worker=await loadWorker('c8-integral');
  const response=await worker.fetch(new Request('https://cobria.test/construir',{headers:{accept:'text/html'}}),env,ctx);
  assert.equal(response.status,200);
  const html=(await response.text()).replace(/<!--[\s\S]*?-->/g,'');
  for(const marker of ['El cuaderno que permanece','PouchDB','LevelDB real','1000 documentos','No prueba caída eléctrica','33-aplicacion-integral-neutral.md'])assert.ok(html.includes(marker),marker);
});

test("C7 enseña cortes, abstención y desaciertos sin atribuir calidad de IA",async()=>{
  const worker=await loadWorker('c7');const r=await worker.fetch(new Request('http://localhost/ia',{headers:{accept:'text/html'}}),env,ctx);
  const html=(await r.text()).replace(/<!--[\s\S]*?-->/g,'');assert.equal(r.status,200);
  for(const text of ['Analizar sin mezclar y responder con procedencia','analitica-c7','Doce pruebas locales','no un modelo entrenado','falso positivo y falso negativo','no representa consentimiento real'])assert.ok(html.includes(text),text);
});

test("C6 refleja recuperación y medición acotadas en calidad y operaciones",async()=>{
  const worker=await loadWorker('c6');
  for(const route of ['/calidad','/operaciones']){
    const r=await worker.fetch(new Request(`http://localhost${route}`,{headers:{accept:'text/html'}}),env,ctx);
    const html=(await r.text()).replace(/<!--[\s\S]*?-->/g,'');
    assert.equal(r.status,200);
    for(const text of ['Detectar, medir y recuperar sin improvisar','operacion-c6','Quince pruebas locales','no autentica al autor','no una estimación fiable']) assert.ok(html.includes(text),`${route}: ${text}`);
  }
});

test("C5 refleja el taller local y sus límites en API y seguridad", async () => {
  const worker=await loadWorker("c5");
  for(const route of ['/api-ux','/seguridad']){
    const r=await worker.fetch(new Request(`http://localhost${route}`,{headers:{accept:'text/html'}}),env,ctx);
    const html=(await r.text()).replace(/<!--[\s\S]*?-->/g,'');
    assert.equal(r.status,200);
    for(const text of ['Del formulario al permiso comprobado','api-ux-c5','4096 bytes','sesiones DEMO no sustituyen','Doce pruebas HTTP']) assert.ok(html.includes(text),`${route}: ${text}`);
  }
});

test("C4 enlaza ejemplos, entradas, decisiones y límites en cada ficha renderizada", async () => {
  const worker = await loadWorker("c4");
  const catalog = JSON.parse(await read("../public/pattern-catalog.json"));
  for (const item of catalog.items) {
    const response = await worker.fetch(new Request(`http://localhost/patrones/${item.slug}`, {headers:{accept:"text/html"}}), env, ctx);
    const html = (await response.text()).replace(/<!--[\s\S]*?-->/g, '');
    assert.equal(response.status, 200, item.slug);
    for (const text of ['Ejemplo ejecutable', 'Entrada conforme y resultado esperado', 'Entrada adversa y rechazo o abstención esperados', 'Alternativa más sencilla', 'Cuándo no usarlo', 'Límite de esta demostración', 'patterns-r4']) assert.ok(html.includes(text), `${item.slug}: ${text}`);
  }
});

test("C1 muestra directorio, comando, resultado y práctica en módulo y lección", async () => {
  const worker=await loadWorker("c1");
  for(const route of ["/comenzar","/aprender/inicio/4","/aprender/fundamentos/1"]){
    const response=await worker.fetch(new Request(`http://localhost${route}`,{headers:{accept:"text/html"}}),env,ctx);
    const html=await response.text();
    assert.equal(response.status,200,route);
    assert.match(html,/Práctica verificable/);
    assert.match(html,/raíz de COBRIA/);
    assert.match(html,/Resultado esperado/);
    if(route.includes("inicio/4"))assert.match(html,/OBS_QUANTITY_INVALID/);
  }
});

test("la publicación conserva un sitio, 24 rutas editoriales, 85 lecciones y 30 fichas", async () => {
  const [sitemap,pattern,robots,archive]=await Promise.all([read("../public/sitemap.xml"),read("../public/patrones/objeto-canonico/index.html"),read("../public/robots.txt"),read("../public/archivo/index.html")]);
  assert.equal((sitemap.match(/<url>/g)||[]).length,139);
  for(const route of ["comenzar","arquitectura","codigo","documentacion"]) assert.match(sitemap,new RegExp(`/${route}</loc>`));
  for(const obsolete of ["core-1-1","core-1-2","caso","rutas","errores","decidir","archivo","engineering"]) assert.doesNotMatch(sitemap,new RegExp(`/${obsolete}`));
  assert.match(sitemap,/\/aprender\/inicio\/1<\/loc>/);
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
  for(const route of ["/","/comenzar","/fundamentos","/arquitectura","/codigo","/documentacion","/explorar","/mapa","/laboratorio","/recursos","/historia","/privacidad"]){const response=await worker.fetch(new Request(`http://localhost${route}`,{headers:{accept:"text/html"}}),env,ctx);const html=await response.text();assert.equal(response.status,200,route);assert.match(html,/<html lang="es"/);assert.match(html,/COBRIA/);for(const header of securityHeaders)assert.ok(response.headers.has(header),`${route}: ${header}`)}
  const resources=await worker.fetch(new Request("http://localhost/recursos",{headers:{accept:"text/html"}}),env,ctx);const html=await resources.text();const canonical=JSON.parse(await read("../public/cobria-canonical.json"));assert.match(html,new RegExp(canonical.identity.ecosystemVersion.replaceAll(".","\\.")));assert.match(html,/candidata no estable/i);assert.match(html,/SHA-256/);assert.match(html,/Autoridad y límites/);assert.doesNotMatch(html,/versión estable publicada/i);
});

test("la web refleja el currículo completo sin duplicar su fuente", async () => {
  const pedagogy=JSON.parse(await read("../../editorial/curriculum.json"));
  assert.equal(pedagogy.modules.length,17); assert.equal(pedagogy.lessonCount,85); assert.equal(pedagogy.labs.length,30);
  for(const item of pedagogy.modules) assert.ok(item.lessons.length>=5,`${item.key}: ${item.lessons.length} lecciones`);
  const worker=await loadWorker("pedagogy");
  const home=await (await worker.fetch(new Request("http://localhost/",{headers:{accept:"text/html"}}),env,ctx)).text();
  for(const item of pedagogy.modules){assert.match(home,new RegExp(item.title.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")),item.key)}
  assert.match(home,/No necesitas ser ingeniero en sistemas/);
});

test("las rutas heredadas redirigen y no se publican como páginas paralelas", async () => {
  const worker=await loadWorker("redirects");
  const expected={"/core-1-1":"/core","/core-1-2":"/core","/caso":"/construir","/rutas":"/mapa","/errores":"/calidad","/decidir":"/laboratorio","/engineering":"/construir"};
  for(const [from,to] of Object.entries(expected)){const response=await worker.fetch(new Request(`https://example.test${from}`),env,ctx);assert.equal(response.status,308);assert.equal(new URL(response.headers.get("location")).pathname,to);for(const header of securityHeaders)assert.ok(response.headers.has(header))}
});

test("las prácticas de operación se leen y se encuentran desde sus módulos", async () => {
  const curriculum = JSON.parse(await read("../../editorial/curriculum.json"));
  const worker = await loadWorker("operation-practices");
  const html = await (await worker.fetch(new Request("http://localhost/construir", {headers:{accept:"text/html"}}), env, ctx)).text();
  for (const practice of curriculum.practices) {
    assert.ok(html.includes(`id="practica-${practice.id.toLowerCase()}"`), practice.id);
    assert.ok(html.includes(practice.title), practice.title);
    assert.ok(html.includes(practice.limit), `Límite de ${practice.id}`);
  }
  const data = await (await worker.fetch(new Request("http://localhost/datos", {headers:{accept:"text/html"}}), env, ctx)).text();
  assert.match(data,/\/construir#practica-op05/);
  const search = await (await worker.fetch(new Request("http://localhost/explorar", {headers:{accept:"text/html"}}), env, ctx)).text();
  assert.ok(search.includes("Una caché con ámbito, permisos y vencimiento"));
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

test("las normas se presentan por área sin atribuir certificación", async () => {
  const worker = await loadWorker("standards");
  const html = await (await worker.fetch(new Request("https://cobria.test/calidad"), env, ctx)).text();
  assert.match(html, /Normas y guías para esta área/);
  assert.match(html, /ISO\/IEC 25010:2023/);
  assert.match(html, /no certificación ni evaluación de cláusulas/);
  assert.match(html, /https:\/\/www.iso.org\/standard\/78176.html/);
  const security = await (await worker.fetch(new Request("https://cobria.test/seguridad"), env, ctx)).text();
  assert.match(security, /ISO\/IEC 27701:2025/);
  assert.match(security, /Evidencia esperada/);
});
test("el caso conductor, roles de apoyo y migración llegan al HTML de las lecciones", async () => {
  const worker = await loadWorker("closure23");
  for (const [route, markers] of [
    ["/fundamentos", ["observación", "Contrato y evidencia"]],
    ["/aprender/capas/3", ["Catalog, Indexer y Connector", "protocolo", "autoridad"]],
    ["/aprender/datos/5", ["Migrar documentos sin detener el mundo", "idempotente", "reversión"]],
  ]) {
    const response = await worker.fetch(new Request(`https://cobria.test${route}`), env, ctx);
    assert.equal(response.status, 200, route);
    const html = await response.text();
    for (const marker of markers) assert.ok(html.includes(marker), `${route}: ${marker}`);
  }
});

test("el paquete no conserva configuración SQLite o D1 activa", async () => {
  const [pkg,vite]=await Promise.all([read("../package.json"),read("../vite.config.ts")]);
  assert.doesNotMatch(`${pkg}${vite}`,/sqlite|drizzle|\bD1\b/i);
});

test('C2 muestra el diccionario y cinco prácticas verificables sin atribuir integración remota', async()=>{
  const worker=await loadWorker('c2-data');
  for(const route of ['/datos',...Array.from({length:5},(_,index)=>`/aprender/datos/${index+1}`)]){
    const response=await worker.fetch(new Request(`https://cobria.test${route}`,{headers:{accept:'text/html'}}),env,ctx);
    assert.equal(response.status,200,route);
    const html=await response.text();
    for(const marker of ['Práctica verificable','datos-c2.test.mjs','Resultado esperado'])assert.ok(html.includes(marker),`${route}: ${marker}`);
    if(route==='/datos'||route==='/aprender/datos/1'){
      for(const marker of ['Diccionario del caso de la reserva','catalogoVersion','2026.2','no crea nodos remotos ni índices'])assert.ok(html.includes(marker),marker);
      assert.match(html,/<caption>/);
    }
  }
});

test('C3 muestra el mapa de responsabilidades y diez prácticas del mismo caso',async()=>{
  const worker=await loadWorker('c3-layers');
  for(const courseKey of ['arquitectura','capas']){
    const overview=await worker.fetch(new Request(`https://cobria.test/${courseKey}`,{headers:{accept:'text/html'}}),env,ctx);
    assert.equal(overview.status,200);
    const html=await overview.text();
    const visibleText=html.replace(/<!--[\s\S]*?-->/g,'');
    for(const text of ['El recorrido y sus responsabilidades','Cinco responsabilidades, no cinco servidores',
      '27 archivos','no hay garantía de exactamente una vez','capas-c3.test.mjs'])assert.ok(visibleText.includes(text),`${courseKey}: ${text}`);
    for(let number=1;number<=5;number++){
      const response=await worker.fetch(new Request(`https://cobria.test/aprender/${courseKey}/${number}`,{headers:{accept:'text/html'}}),env,ctx);
      assert.equal(response.status,200);const lesson=await response.text();
      for(const marker of ['Práctica verificable','capas-c3.test.mjs','Resultado esperado'])assert.ok(lesson.includes(marker),`${courseKey}/${number}: ${marker}`);
    }
  }
});
