import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const publicDir = path.join(root, "public");
const catalog = JSON.parse(fs.readFileSync(path.join(publicDir, "catalogo.json"), "utf8"));
const canonical = JSON.parse(fs.readFileSync(path.join(publicDir, "cobria-canonical.json"), "utf8"));
const patterns = catalog.items ?? catalog;
const origin = "https://cobria-atlas.sectagpt.chatgpt.site";
const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));

// R6: elimina únicamente salidas conocidas del prototipo; las rutas públicas
// correspondientes se resuelven mediante redirecciones en el worker.
const legacyFiles = ["index.html","recursos.html","core.html","core-1-1.html","core-1-2.html","caso.html","rutas.html","errores.html","decidir.html","historia.html","privacidad.html","styles.css","app.js","page.js"];
const legacyDirectories = ["recursos","core","core-1-1","core-1-2","caso","rutas","errores","decidir","historia","privacidad"];
for (const name of legacyFiles) fs.rmSync(path.join(publicDir, name), {force:true});
for (const name of legacyDirectories) fs.rmSync(path.join(publicDir, name), {recursive:true, force:true});

const archiveDir = path.join(publicDir, "archivo");
fs.mkdirSync(archiveDir, {recursive:true});
fs.writeFileSync(path.join(archiveDir, "index.html"), `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Archivo histórico · COBRIA</title><link rel="stylesheet" href="/patterns.css"></head><body><header class="nav"><a class="brand" href="/">COBRIA <span>guía de software</span></a></header><main class="page"><p class="eyebrow">Contenido retirado · no indexable</p><h1>Archivo histórico</h1><p class="lead">Esta área conserva únicamente materiales que dejaron de ser canónicos. No representa el estado vigente de COBRIA, no debe citarse como especificación y puede contener vocabulario o versiones superadas.</p><p><a class="button" href="/recursos">Abrir los recursos canónicos verificables</a></p></main></body></html>`);

for (const pattern of patterns) {
  const route = `/patrones/${pattern.slug}`;
  const target = path.join(publicDir, "patrones", pattern.slug);
  fs.mkdirSync(target, {recursive:true});
  const jsonLd = {"@context":"https://schema.org","@type":"TechArticle",headline:`${pattern.nombre}: patrón COBRIA`,description:pattern.proposito,url:`${origin}${route}`,inLanguage:"es-CR",articleSection:pattern.familia,keywords:["patrones de diseño","NoSQL",pattern.nombre,pattern.familia,"software verificable"],author:{"@type":"Person",name:canonical.identity.author},isPartOf:{"@type":"WebSite",name:canonical.titles.site,url:origin},version:canonical.identity.ecosystemVersion};
  const related = (pattern.relaciones || []).map(name => `<li>${esc(name)}</li>`).join("");
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(pattern.nombre)} · Patrón COBRIA</title><meta name="description" content="${esc(pattern.proposito)}"><meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1"><link rel="canonical" href="${origin}${route}"><meta property="og:type" content="article"><meta property="og:url" content="${origin}${route}"><meta property="og:title" content="${esc(pattern.nombre)} · COBRIA"><meta property="og:description" content="${esc(pattern.proposito)}"><meta property="og:image" content="${origin}/og.png"><script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g,"\\u003c")}</script><link rel="stylesheet" href="/patterns.css"></head><body><a class="skip" href="#contenido">Saltar al contenido</a><header class="nav"><a class="brand" href="/">COBRIA <span>guía de software</span></a><nav aria-label="Navegación principal"><a href="/fundamentos">Guía</a><a href="/explorar">Patrones</a><a href="/mapa">Mapa</a><a href="/laboratorio">Laboratorio</a><a href="/recursos">Recursos</a></nav></header><main class="page" id="contenido"><nav class="breadcrumbs" aria-label="Ruta"><a href="/">Inicio</a><span>/</span><a href="/explorar">Patrones</a><span>/</span><strong>${esc(pattern.nombre)}</strong></nav><article><header><p class="eyebrow">${esc(pattern.familia)} · Patrón ${String(pattern.id).padStart(2,"0")}</p><h1>${esc(pattern.nombre)}</h1><p class="lead">${esc(pattern.proposito)}</p></header><section><h2>Problema que resuelve</h2><p>${esc(pattern.problema)}</p></section><aside><h2>Analogía</h2><p>${esc(pattern.analogia)}</p></aside><section><h2>Solución y contrato</h2><p>${esc(pattern.solucion)}</p><div class="code"><button type="button" data-copy="contrato">Copiar código</button><pre id="contrato"><code>${esc(pattern.contrato)}</code></pre></div></section><section><h2>Cuándo aplicarlo</h2><p>${esc(pattern.aplicacion)}</p></section><section><h2>Práctica guiada</h2><p>${esc(pattern.ejercicio)}</p><ol><li>Prepare un caso válido.</li><li>Provoque un fallo controlado.</li><li>Conserve la evidencia.</li></ol></section><section><h2>Métricas y relaciones</h2><p>${esc(pattern.metricas)}</p><h3>Patrones relacionados</h3><ul>${related}</ul></section><p><a class="button" href="/explorar">Volver al catálogo interactivo</a></p></article></main><footer><b>COBRIA</b><span>${esc(canonical.release.label)} · ${esc(canonical.identity.author)}</span><a href="/privacidad">Privacidad y uso</a></footer><div class="toast" role="status" aria-live="polite"></div><script src="/pattern-page.js" defer></script></body></html>`;
  const accessibleHtml = html
    .replace("<aside><h2>Analogía</h2>", "<section class=\"analogy\"><h2>Analogía</h2>")
    .replace("</p></aside><section><h2>Solución y contrato</h2>", "</p></section><section><h2>Solución y contrato</h2>");
  fs.writeFileSync(path.join(target, "index.html"), accessibleHtml);
}

const routes = ["","fundamentos","capas","patrones-diseno","datos","api-ux","seguridad","calidad","operaciones","ia","construir","herramientas","engineering","evidencia","explorar","mapa","laboratorio","recursos","core","historia","privacidad"];
const urls = [...routes.map(route => `${origin}/${route}`), ...patterns.map(pattern => `${origin}/patrones/${pattern.slug}`)];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(url => `  <url><loc>${url}</loc><lastmod>${canonical.release.candidateDate}</lastmod></url>`).join("\n")}\n</urlset>\n`;
fs.writeFileSync(path.join(publicDir, "sitemap.xml"), sitemap);
console.log(`Generadas ${patterns.length} fichas unificadas y ${urls.length} rutas canónicas.`);
