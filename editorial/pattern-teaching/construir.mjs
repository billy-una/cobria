// Valida las fichas didácticas y genera sus diagramas.
// Uso: node editorial/pattern-teaching/construir.mjs [--comprobar] [--parcial]
//   --comprobar  falla si un diagrama generado no coincide con el archivo en disco.
//   --parcial    admite que aún no existan las 30 fichas (solo durante la migración por lotes).
import { readFile, writeFile, readdir, mkdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { renderDiagrama } from "./diagrama.mjs";

const aqui = path.dirname(fileURLToPath(import.meta.url));
const raiz = path.resolve(aqui, "../..");
const comprobar = process.argv.includes("--comprobar");
const parcial = process.argv.includes("--parcial");
const base = JSON.parse(await readFile(path.join(raiz, "sitio/public/catalogo.json"), "utf8"));
const ejemplos = JSON.parse(await readFile(path.join(raiz, "libro-cobria/practical-examples.json"), "utf8"));
const porSlug = new Map(base.items.map(i => [i.slug, i]));
// Palabras técnicas con su explicación sencilla; la frase «en palabras simples» no puede usarlas.
const terminos = JSON.parse(await readFile(path.join(aqui, "terminos.json"), "utf8")).terminos;
const contieneForma = (texto, forma) => new RegExp(`(?<![\\p{L}\\p{N}])${forma.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "iu").test(texto);
// Roles permitidos para las cajas del diagrama (cada uno tiene su estilo en diagrama.mjs).
const ROLES = new Set(["entrada", "control", "autoridad", "derivado", "rechazo"]);
const errores = [];
// Un término incompleto se informa junto con los demás errores (después de declarar `errores`).
for (const t of terminos) if (!t.termino || !t.formas?.length || !t.significado || t.significado.length < 20) errores.push(`terminos.json: ${t.termino ?? "?"} incompleto`);
const fallo = (slug, msg) => errores.push(`${slug}: ${msg}`);
const existe = async p => stat(p).then(() => true, () => false);

// Una carpeta por patrón: debe corresponder al catálogo y, fuera del modo parcial, estar completa.
const slugs = (await readdir(aqui, { withFileTypes: true })).filter(d => d.isDirectory()).map(d => d.name).sort();
for (const slug of slugs) if (!porSlug.has(slug)) fallo(slug, "la carpeta no corresponde a ningún patrón del catálogo");
if (!parcial) for (const slug of porSlug.keys()) if (!slugs.includes(slug)) fallo(slug, "falta la ficha didáctica");

const salidas = [];
// Validación de cada ficha: textos mínimos, frase sin jerga, pasos, pros y contras,
// relacionados iguales a los del catálogo, código antes/después de hasta 26 líneas y
// sin imports, código de error esperado, pruebas «antes:» y «después:» y diagrama coherente.
for (const slug of slugs.filter(s => porSlug.has(s))) {
  const dir = path.join(aqui, slug), patron = porSlug.get(slug);
  const ejemplo = ejemplos.find(e => e.id === patron.id);
  const ficha = JSON.parse(await readFile(path.join(dir, "ficha.json"), "utf8"));
  if (ficha.slug !== slug) fallo(slug, "ficha.slug no coincide con la carpeta");
  if (typeof ficha.enPalabrasSimples !== "string" || ficha.enPalabrasSimples.length < 30) fallo(slug, "falta la frase en palabras simples");
  for (const t of terminos) for (const forma of t.formas) if (contieneForma(ficha.enPalabrasSimples ?? "", forma)) fallo(slug, `la frase en palabras simples usa «${forma}»; explíquela sin esa palabra`);
  for (const campo of ["paraQueSirve", "problema", "resultadoAntes", "solucion", "limites"]) {
    if (typeof ficha[campo] !== "string" || ficha[campo].trim().length < 20) fallo(slug, `${campo} vacío o demasiado corto`);
  }
  if (!Array.isArray(ficha.pasos) || ficha.pasos.length < 4 || ficha.pasos.length > 7) fallo(slug, "pasos debe tener entre 4 y 7 elementos");
  for (const lista of ["pros", "contras"]) if (!Array.isArray(ficha[lista]) || ficha[lista].length < 2) fallo(slug, `${lista} necesita al menos 2 elementos`);
  if (typeof ficha.medir !== "string" || !ficha.medir.trim()) fallo(slug, "falta medir");
  const nombresRel = (ficha.relacionados ?? []).map(r => r.nombre).sort();
  if (JSON.stringify(nombresRel) !== JSON.stringify([...patron.relaciones].sort())) fallo(slug, `relacionados debe cubrir exactamente: ${patron.relaciones.join(", ")}`);
  for (const r of ficha.relacionados ?? []) if (!r.diferencia || r.diferencia.length < 20) fallo(slug, `falta la diferencia con ${r.nombre}`);

  for (const archivo of ["antes.mjs", "despues.mjs"]) {
    const ruta = path.join(dir, archivo);
    if (!(await existe(ruta))) { fallo(slug, `falta ${archivo}`); continue; }
    const codigo = await readFile(ruta, "utf8");
    const lineas = codigo.trimEnd().split("\n").length;
    if (lineas > 26) fallo(slug, `${archivo} tiene ${lineas} líneas; el máximo didáctico es 26`);
    if (/^\s*import\s/m.test(codigo)) fallo(slug, `${archivo} no debe importar nada: el fragmento se lee completo`);
  }
  const despues = await readFile(path.join(dir, "despues.mjs"), "utf8").catch(() => "");
  const neg = ejemplo.pruebaNegativa;
  const codigoEsperado = neg.codigoError ?? neg.esperado?.causa;
  if (codigoEsperado && !despues.includes(codigoEsperado)) fallo(slug, `despues.mjs no produce el código del catálogo ${codigoEsperado}`);
  const prueba = await readFile(path.join(dir, "prueba.test.mjs"), "utf8").catch(() => "");
  if (!/test\(['"`]antes:/.test(prueba)) fallo(slug, "prueba.test.mjs necesita una prueba «antes:» que muestre el problema");
  if ((prueba.match(/test\(['"`]después:/g) ?? []).length < 3) fallo(slug, "prueba.test.mjs necesita al menos tres pruebas «después:»");

  const d = ficha.diagrama;
  const ids = new Set((d?.nodos ?? []).map(n => n.id));
  if (!d || !d.descripcion || ids.size < 3) fallo(slug, "el diagrama necesita descripción y al menos 3 nodos");
  for (const n of d?.nodos ?? []) if (!ROLES.has(n.rol)) fallo(slug, `rol desconocido ${n.rol}`);
  for (const f of d?.flechas ?? []) if (!ids.has(f.de) || !ids.has(f.a)) fallo(slug, `flecha con nodo inexistente ${f.de}→${f.a}`);
  if (errores.some(e => e.startsWith(`${slug}:`))) continue;
  salidas.push({ slug, svg: renderDiagrama(d, patron.nombre, slug) });
}

// Síntomas: cada uno lleva a patrones existentes y, entre todos, alcanzan los 30.
const sintomas = JSON.parse(await readFile(path.join(aqui, "sintomas.json"), "utf8")).sintomas;
const vistos = new Set(), alcanzados = new Set();
for (const x of sintomas) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(x.slug) || vistos.has(x.slug)) fallo(`síntoma ${x.slug}`, "slug inválido o repetido");
  vistos.add(x.slug);
  for (const campo of ["sintoma", "comoSeVe", "pregunta"]) if (typeof x[campo] !== "string" || x[campo].trim().length < 15) fallo(`síntoma ${x.slug}`, `${campo} vacío o corto`);
  if (!Array.isArray(x.patrones) || x.patrones.length === 0) fallo(`síntoma ${x.slug}`, "sin patrones");
  for (const p of x.patrones ?? []) {
    if (!porSlug.has(p.slug)) fallo(`síntoma ${x.slug}`, `patrón desconocido ${p.slug}`);
    if (!p.porque || p.porque.length < 15) fallo(`síntoma ${x.slug}`, `falta el porqué de ${p.slug}`);
    alcanzados.add(p.slug);
  }
}
if (!parcial) for (const slug of porSlug.keys()) if (!alcanzados.has(slug)) fallo(slug, "ningún síntoma lleva a este patrón");

if (errores.length) { console.error(`Fichas didácticas con errores:\n- ${errores.join("\n- ")}`); process.exit(1); }
// Escribe (o con --comprobar, compara) cada SVG en el libro y en el sitio.
for (const destino of ["editorial/generated/pattern-diagrams", "sitio/public/patrones/diagramas"]) {
  await mkdir(path.join(raiz, destino), { recursive: true });
  for (const { slug, svg } of salidas) {
    const ruta = path.join(raiz, destino, `${slug}.svg`);
    if (comprobar) {
      const actual = await readFile(ruta, "utf8").catch(() => null);
      if (actual !== svg) { console.error(`Diagrama desactualizado: ${destino}/${slug}.svg. Ejecute make generar-fichas-didacticas.`); process.exit(1); }
    } else await writeFile(ruta, svg, "utf8");
  }
}
console.log(`Fichas didácticas válidas: ${salidas.length}; síntomas: ${sintomas.length}${parcial ? " (modo parcial)" : ""}; diagramas ${comprobar ? "comprobados" : "generados"}.`);
