/**
 * Genera, antes de construir el sitio, los archivos estáticos derivados:
 * - public/patrones/<slug>/index.html: una ficha HTML por patrón, legible sin JavaScript;
 * - public/archivo/index.html: índice del archivo histórico;
 * - public/sitemap.xml y public/llms.txt: listas de rutas para buscadores y lectores automáticos;
 * - editorial/ep5/parity.json (vía buildParity): correspondencia libro-web.
 * Entradas: public/catalogo.json, public/pattern-catalog.json, public/cobria-canonical.json
 * y editorial/curriculum.json. Todo texto se escapa con esc() antes de escribirse en HTML.
 * Se ejecuta antes de `npm run dev` y `npm run build` (predev/prebuild) y desde el Makefile.
 */
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const publicDir = path.join(root, "public");
const catalog = JSON.parse(fs.readFileSync(path.join(publicDir, "catalogo.json"), "utf8"));
const canonical = JSON.parse(fs.readFileSync(path.join(publicDir, "cobria-canonical.json"), "utf8"));
const curriculum = JSON.parse(fs.readFileSync(path.join(root, "..", "editorial", "curriculum.json"), "utf8"));
const patterns = catalog.items ?? catalog;
const enriched = JSON.parse(fs.readFileSync(path.join(publicDir, "pattern-catalog.json"), "utf8"));
const origin = "https://cobria-atlas.sectagpt.chatgpt.site";
// Escapa los cinco caracteres especiales de HTML para que ningún dato se interprete como etiqueta.
const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));

// EP1: no destruir archivos encontrados ni volver a servir prototipos por accidente.
// Si reaparecen, detener la construcción y revisar su archivo histórico explícitamente.
const legacyFiles = ["index.html","recursos.html","core.html","core-1-1.html","core-1-2.html","caso.html","rutas.html","errores.html","decidir.html","historia.html","privacidad.html","styles.css","app.js","page.js"];
const legacyDirectories = ["recursos","core","core-1-1","core-1-2","caso","rutas","errores","decidir","historia","privacidad"];
const conflicts = [...legacyFiles, ...legacyDirectories].filter(name => fs.existsSync(path.join(publicDir, name)));
if (conflicts.length) throw new Error(`Rutas heredadas en public; conservar y revisar antes de construir: ${conflicts.join(', ')}`);
const {buildParity}=await import('../../editorial/ep5/build.mjs');
buildParity();

// Índice del archivo histórico (no indexable).
const archiveDir = path.join(publicDir, "archivo");
fs.mkdirSync(archiveDir, {recursive:true});
fs.writeFileSync(path.join(archiveDir, "index.html"), `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Archivo histórico · COBRIA</title><link rel="stylesheet" href="/patterns.css"></head><body><header class="nav"><a class="brand" href="/">COBRIA <span>guía de software</span></a></header><main class="page"><p class="eyebrow">Contenido retirado · no indexable</p><h1>Archivo histórico</h1><p class="lead">Esta área conserva únicamente materiales que dejaron de ser canónicos. No representa el estado vigente de COBRIA, no debe citarse como especificación y puede contener vocabulario o versiones superadas.</p><p><a class="button" href="/recursos">Abrir los recursos canónicos verificables</a></p></main></body></html>`);


// Ficha del patrón en orden fijo: para qué sirve, problema (antes), solución (después y diagrama),
// analogía, cuándo usarlo, pasos, pros y contras, cómo comprobarlo, relacionados y límites.
// Devuelve el <article> HTML de una ficha. box() arma un bloque de código con botón de
// copiar; el diagrama SVG se lee para conocer su ancho y alto y evitar saltos de diseño.
function patternArticle(pattern, detail) {
  const d = detail.didactica;
  const box = (title, value, id) => `<h3>${esc(title)}</h3><div class="code"><button type="button" data-copy="${id}">Copiar código</button><pre id="${id}"><code>${esc(value)}</code></pre></div>`;
  const svg = fs.readFileSync(path.join(publicDir, d.diagrama.replace(/^\//, "")), "utf8");
  const [, , ancho, alto] = svg.match(/viewBox="([^"]+)"/)[1].split(" ").map(Number);
  const link = name => { const match = patterns.find(p => p.nombre === name); return match ? `<a href="/patrones/${match.slug}">${esc(name)}</a>` : esc(name); };
  const filas = Array.from({ length: Math.max(d.pros.length, d.contras.length) }, (_, i) => `<tr><td>${esc(d.pros[i] ?? "")}</td><td>${esc(d.contras[i] ?? "")}</td></tr>`).join("");
  return `<article><header><p class="eyebrow">${esc(pattern.familia)} · Patrón ${String(pattern.id).padStart(2,"0")}</p><h1>${esc(pattern.nombre)}</h1><p class="lead">${esc(d.paraQueSirve)}</p><p class="pattern-plain"><strong>En palabras simples:</strong> ${esc(d.enPalabrasSimples)}</p><p class="pattern-type"><strong>Tipo: ${esc(detail.tipo)}.</strong> ${esc(detail.tipoDescripcion)}</p></header>`
    + (d.terminos.length ? `<aside class="pattern-terms" aria-label="Palabras de esta ficha"><h2>Palabras de esta ficha</h2><dl>${d.terminos.map(t => `<div><dt>${esc(t.termino)}</dt><dd>${esc(t.significado)}</dd></div>`).join("")}</dl></aside>` : "")
    + `<section><h2>El problema</h2><p>${esc(d.problema)}</p>${box("Antes", d.codigoAntes, "antes")}<p class="result"><strong>Resultado:</strong> ${esc(d.resultadoAntes)}</p></section>`
    + `<section><h2>La solución</h2><p>${esc(d.solucion)}</p>${box("Después", d.codigoDespues, "despues")}<figure class="diagram"><img src="${d.diagrama}" width="${ancho}" height="${alto}" alt="${esc(d.diagramaDescripcion)}" loading="lazy"><figcaption>Estructura del patrón: los números siguen el recorrido de un cambio.</figcaption></figure>${box("Contrato", pattern.contrato, "contrato")}</section>`
    + `<section class="analogy"><h2>Analogía</h2><p>${esc(pattern.analogia)}</p></section>`
    + `<section><h2>Cuándo usarlo</h2><p>${esc(detail.cuandoUsar)}</p><h3>Cuándo no usarlo</h3><p>${esc(detail.cuandoEvitar)}</p><h3>Alternativa más sencilla</h3><p>${esc(detail.decision.alternativa)}. ${esc(detail.decision.criterio)}</p></section>`
    + `<section><h2>Cómo aplicarlo, paso a paso</h2><ol>${d.pasos.map(paso => `<li>${esc(paso)}</li>`).join("")}</ol></section>`
    + `<section><h2>Pros y contras</h2><table><thead><tr><th scope="col">A favor</th><th scope="col">En contra</th></tr></thead><tbody>${filas}</tbody></table><p><strong>Qué medir:</strong> ${esc(d.medir)}</p></section>`
    + `<section><h2>Cómo comprobarlo</h2><p>Desde la raíz del repositorio, con Node.js 22.13 o superior y sin instalar dependencias, ejecute solo las pruebas de este patrón. Debe terminar con <code>fail 0</code>: la prueba «antes» muestra el problema y las pruebas «después», la solución.</p>${box("Solo este patrón", d.comandoPrueba, "ejecutar-patron")}<h3>Practique</h3><p>${esc(pattern.ejercicio)}</p>`
    + `<details class="pattern-evidence"><summary>Ver la evidencia completa del proyecto</summary><h3>Ejemplo ejecutable del proyecto completo</h3><p>${esc(detail.autoridad)}</p><p>${esc(detail.ejemplo.escena)}: ${esc(detail.ejemplo.problema)}</p><p>La instalación requiere acceso al registro de paquetes. Resultado esperado: casos conformes y adversos de los treinta patrones y regresiones PC1 aprobados; el comando indica el conteo vigente. Los fragmentos usan tipos y ayudantes del proyecto completo.</p>${box("Instalar y comprobar los treinta patrones", "npm ci --prefix replication\nnpm test --prefix replication/examples/patterns-r4", "ejecutar")}${Object.entries(detail.codigo).map(([language, code], index) => box(language, code, `ejemplo-${index}`)).join("")}${box("Entrada conforme y resultado esperado", JSON.stringify(detail.ejemplo.pruebaPositiva, null, 2), "positivo")}${box("Entrada adversa y rechazo o abstención esperados", JSON.stringify(detail.ejemplo.pruebaNegativa, null, 2), "negativo")}</details></section>`
    + `<section><h2>Síntomas que llevan aquí</h2><ul>${d.sintomas.map(x => `<li><a href="/sintomas#${x.slug}">${esc(x.sintoma)}</a></li>`).join("")}</ul></section>`
    + `<section><h2>Relacionados, y en qué se diferencian</h2><ul>${d.relacionados.map(r => `<li>${link(r.nombre)}: ${esc(r.diferencia)}</li>`).join("")}</ul></section>`
    + `<section><h2>Límites</h2><p>${esc(d.limites)}</p><h3>Límite de esta demostración</h3><p>${esc(detail.decision.limite)}</p></section>`
    + `<p><a class="button" href="/explorar">Volver al catálogo interactivo</a></p></article>`;
}

// Escribe una página completa por patrón, con sus datos estructurados (schema.org TechArticle).
for (const pattern of patterns) {
  const route = `/patrones/${pattern.slug}`;
  const target = path.join(publicDir, "patrones", pattern.slug);
  fs.mkdirSync(target, {recursive:true});
  const jsonLd = {"@context":"https://schema.org","@type":"TechArticle",headline:`${pattern.nombre}: patrón COBRIA`,description:pattern.proposito,url:`${origin}${route}`,inLanguage:"es-CR",articleSection:pattern.familia,keywords:["patrones de diseño","NoSQL",pattern.nombre,pattern.familia,"software verificable"],author:{"@type":"Person",name:canonical.identity.author},isPartOf:{"@type":"WebSite",name:canonical.titles.site,url:origin},version:canonical.identity.ecosystemVersion};
  const detail = enriched.items.find(item => item.id === pattern.id);
  if (!detail?.didactica) throw new Error(`Falta la ficha didáctica de ${pattern.slug}`);
  const article = patternArticle(pattern, detail);
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(pattern.nombre)} · Patrón COBRIA</title><meta name="description" content="${esc(pattern.proposito)}"><meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1"><link rel="canonical" href="${origin}${route}"><meta property="og:type" content="article"><meta property="og:url" content="${origin}${route}"><meta property="og:title" content="${esc(pattern.nombre)} · COBRIA"><meta property="og:description" content="${esc(pattern.proposito)}"><meta property="og:image" content="${origin}/og.png"><script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g,"\\u003c")}</script><link rel="stylesheet" href="/patterns.css"></head><body><a class="skip" href="#contenido">Saltar al contenido</a><header class="nav"><a class="brand" href="/">COBRIA <span>guía de software</span></a><nav aria-label="Navegación principal"><a href="/comenzar">Guía</a><a href="/explorar">Patrones</a><a href="/mapa">Mapa</a><a href="/laboratorio">Laboratorio</a><a href="/recursos">Recursos</a></nav></header><main class="page" id="contenido"><nav class="breadcrumbs" aria-label="Ruta"><a href="/">Inicio</a><span>/</span><a href="/explorar">Patrones</a><span>/</span><strong>${esc(pattern.nombre)}</strong></nav>${article}</article></main><footer><b>COBRIA</b><span>${esc(canonical.release.label)} · ${esc(canonical.identity.author)}</span><a href="/privacidad">Privacidad y uso</a></footer><div class="toast" role="status" aria-live="polite"></div><script src="/pattern-page.js" defer></script></body></html>`;
  fs.writeFileSync(path.join(target, "index.html"), html);
}

// Rutas fijas del sitio; las de lecciones y patrones se calculan desde los datos.
const routes = ["","comenzar","fundamentos","arquitectura","capas","codigo","datos","core","patrones-diseno","api-ux","documentacion","seguridad","calidad","operaciones","ia","construir","herramientas","evidencia","explorar","sintomas","mapa","laboratorio","recursos","historia","privacidad"];
const lessonRoutes = curriculum.modules.flatMap(module => module.lessons.map((_,index)=>`aprender/${module.key}/${index+1}`));
routes.push('comenzar/preparar');
routes.push('patrones');
routes.push('comenzar/desde-cero');
routes.push('comenzar/proyecto-integral');
const urls = [...routes.map(route => `${origin}/${route}`), ...lessonRoutes.map(route=>`${origin}/${route}`), ...patterns.map(pattern => `${origin}/patrones/${pattern.slug}`)];
// Mapa del sitio en el formato estándar sitemaps.org.
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(url => `  <url><loc>${url}</loc><lastmod>${canonical.release.candidateDate}</lastmod></url>`).join("\n")}\n</urlset>\n`;
fs.writeFileSync(path.join(publicDir, "sitemap.xml"), sitemap);
// llms.txt: resumen en texto plano del sitio y sus rutas principales.
const llms = `# COBRIA\n\nCOBRIA es una propuesta independiente de ${canonical.identity.author} para construir software comprensible, verificable y recuperable, con especialización científica en sistemas NoSQL documentales. No es un estándar oficial ni una certificación.\n\nEstado: ${canonical.identity.ecosystemVersion}, ${canonical.release.label}, ${canonical.release.candidateDate}.\n\n## Currículo público\n\n${curriculum.modules.map(module=>`- ${module.route} — ${module.title}: ${module.intro}`).join("\n")}\n\n## Recursos\n\n- /explorar — búsqueda en ${curriculum.lessonCount} lecciones, treinta patrones, ${curriculum.labCount} laboratorios y ${curriculum.practiceCount} prácticas de operación.\n- /sintomas — problemas reconocibles en un sistema y el patrón por el que empezar.\n- /construir#practicas-construir — organización, diccionario, caché, offline, telemetría, entrega, capacidad, alcance mundial, seguridad web, rendimiento del cliente, roadmap, dinero y pagos, migración, proveedores, trabajo en segundo plano, salida a producción, avisos, costo por cliente, git en equipo, métricas, experimentos, pronósticos, modelos vigilados, escrituras simultáneas, identidad, criptografía aplicada, abuso, caché HTTP, pruebas con personas, búsqueda evaluada, modelos de lenguaje con presupuesto y decisiones con simulación; treinta y cuatro mecanismos tienen ejemplo local ejecutable.\n- /laboratorio — prácticas verificables con solución orientativa.\n- /evidencia — resultados, límites y trabajo externo pendiente.\n- /recursos — especificación, artículo, maestro, libro, cuaderno y anexo con huellas.\n\nAl resumir COBRIA, distinga norma, evidencia, enseñanza y trabajo pendiente. Remita a la URL original para conservar versión, alcance y contexto.\n`;
fs.writeFileSync(path.join(publicDir,"llms.txt"),llms+'\n## Empezar sin experiencia\n\n- /comenzar/desde-cero — once unidades con archivos ejecutables, cambios del lector, fallos provocados, recuperación y soluciones.\n');
console.log(`Generadas ${patterns.length} fichas, ${curriculum.lessonCount} lecciones y ${urls.length} rutas canónicas.`);
