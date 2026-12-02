// Vista previa local de las fichas didácticas (no se publica): output/review/fichas-didacticas/index.html
import { readFile, writeFile, readdir, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const aqui = path.dirname(fileURLToPath(import.meta.url));
const raiz = path.resolve(aqui, "../..");
const base = JSON.parse(await readFile(path.join(raiz, "sitio/public/catalogo.json"), "utf8"));
const esc = v => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const slugs = (await readdir(aqui, { withFileTypes: true })).filter(d => d.isDirectory()).map(d => d.name);
const fichas = [];
for (const p of base.items.filter(i => slugs.includes(i.slug))) {
  const dir = path.join(aqui, p.slug);
  const f = JSON.parse(await readFile(path.join(dir, "ficha.json"), "utf8"));
  const antes = await readFile(path.join(dir, "antes.mjs"), "utf8");
  const despues = await readFile(path.join(dir, "despues.mjs"), "utf8");
  const svg = await readFile(path.join(raiz, "editorial/generated/pattern-diagrams", `${p.slug}.svg`), "utf8");
  const [si, ...resto] = p.aplicacion.split(/(?<=\.)\s+/);
  fichas.push(`<article id="${p.slug}"><p class="eyebrow">${esc(p.familia)} · Patrón ${String(p.id).padStart(2, "0")}</p><h2>${esc(p.nombre)}</h2>
<h3>1. Para qué sirve</h3><p class="lead">${esc(f.paraQueSirve)}</p>
<h3>2. El problema</h3><p>${esc(f.problema)}</p><pre><code>${esc(antes)}</code></pre><p class="resultado">Resultado: ${esc(f.resultadoAntes)}</p>
<h3>3. La solución</h3><p>${esc(f.solucion)}</p><pre><code>${esc(despues)}</code></pre><figure>${svg}</figure>
<h3>4. Analogía</h3><p>${esc(p.analogia)}</p>
<h3>5. Cuándo usarlo</h3><p>${esc(p.aplicacion)}</p>
<h3>6. Cómo aplicarlo, paso a paso</h3><ol>${f.pasos.map(s => `<li>${esc(s)}</li>`).join("")}</ol>
<h3>7. Pros y contras</h3><table><tr><th>A favor</th><th>En contra</th></tr>${Array.from({ length: Math.max(f.pros.length, f.contras.length) }, (_, i) => `<tr><td>${esc(f.pros[i] ?? "")}</td><td>${esc(f.contras[i] ?? "")}</td></tr>`).join("")}</table><p><strong>Qué medir:</strong> ${esc(f.medir)}</p>
<h3>8. Cómo comprobarlo</h3><pre><code>node --test editorial/pattern-teaching/${p.slug}/prueba.test.mjs</code></pre>
<h3>9. Relacionados, y en qué se diferencian</h3><ul>${f.relacionados.map(r => `<li><strong>${esc(r.nombre)}:</strong> ${esc(r.diferencia)}</li>`).join("")}</ul>
<h3>10. Límites de este ejemplo</h3><p>${esc(f.limites)}</p></article>`);
}
const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Fichas didácticas</title><style>
body{margin:0;background:#fbfaf4;color:#1b2a22;font:16px/1.6 Inter,system-ui,sans-serif}main{max-width:820px;margin:auto;padding:24px 16px}
article{background:#fff;border:1px solid #d9e2dc;border-radius:14px;padding:24px;margin:0 0 32px}h2{margin:.2em 0 .4em;font-size:1.8em}h3{margin-top:1.6em;color:#1f4d3a}
.eyebrow{text-transform:uppercase;letter-spacing:.06em;font-size:.8em;color:#4a5a50;margin:0}.lead{font-size:1.15em}.resultado{background:#fbefe9;border-left:4px solid #a1462c;padding:8px 12px}
pre{background:#14201a;color:#e7efe9;padding:14px;border-radius:10px;overflow:auto;font-size:13.5px}figure{margin:16px 0}figure svg{width:100%;height:auto}
table{border-collapse:collapse;width:100%}td,th{border:1px solid #d9e2dc;padding:6px 10px;text-align:left;vertical-align:top}nav a{margin-right:12px}</style></head>
<body><main><h1>Fichas didácticas · vista previa</h1><p>Vista local para revisión; no se publica.</p><nav>${base.items.filter(i => slugs.includes(i.slug)).map(i => `<a href="#${i.slug}">${esc(i.nombre)}</a>`).join("")}</nav>${fichas.join("\n")}</main></body></html>`;
const destino = path.join(raiz, "output/review/fichas-didacticas");
await mkdir(destino, { recursive: true });
await writeFile(path.join(destino, "index.html"), html, "utf8");
console.log(`Vista previa: ${fichas.length} fichas en output/review/fichas-didacticas/index.html`);
