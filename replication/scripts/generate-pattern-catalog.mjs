// Catálogo enriquecido de los 30 patrones: une el catálogo del sitio, los ejemplos
// prácticos del libro, la taxonomía y las fichas didácticas (antes/después, pasos,
// términos, diagrama). Escribe editorial/generated/pattern-catalog.json y la copia
// sitio/public/pattern-catalog.json.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { decisiones } from "../../editorial/pattern-decisions.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const source = JSON.parse(await readFile(path.join(root, "sitio/public/catalogo.json"), "utf8"));
const examples = JSON.parse(await readFile(path.join(root, "libro-cobria/practical-examples.json"), "utf8"));
const taxonomy = JSON.parse(await readFile(path.join(root, "specification/pattern-taxonomy.json"), "utf8"));
const byId = new Map(examples.map((item) => [item.id, item]));

// Palabras técnicas que usa cada ficha, con su explicación sencilla (editorial/pattern-teaching/terminos.json).
const terminosFuente = JSON.parse(await readFile(path.join(root, "editorial/pattern-teaching/terminos.json"), "utf8")).terminos;
const contieneForma = (texto, forma) => new RegExp(`(?<![\\p{L}\\p{N}])${forma.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "iu").test(texto);
const terminosDe = ficha => {
  const texto = [ficha.paraQueSirve, ficha.problema, ficha.resultadoAntes, ficha.solucion, ...ficha.pasos, ...ficha.pros, ...ficha.contras, ficha.medir, ficha.limites].join(" ");
  return terminosFuente.filter(t => t.formas.some(forma => contieneForma(texto, forma))).map(t => ({ termino: t.termino, significado: t.significado }));
};

// Ficha didáctica (editorial/pattern-teaching): antes/después, pasos, pros y contras, diagrama.
async function didactica(slug) {
  const dir = path.join(root, "editorial/pattern-teaching", slug);
  const ficha = JSON.parse(await readFile(path.join(dir, "ficha.json"), "utf8"));
  return {
    paraQueSirve: ficha.paraQueSirve,
    enPalabrasSimples: ficha.enPalabrasSimples,
    terminos: terminosDe(ficha),
    problema: ficha.problema,
    codigoAntes: (await readFile(path.join(dir, "antes.mjs"), "utf8")).trimEnd(),
    resultadoAntes: ficha.resultadoAntes,
    solucion: ficha.solucion,
    codigoDespues: (await readFile(path.join(dir, "despues.mjs"), "utf8")).trimEnd(),
    diagrama: `/patrones/diagramas/${slug}.svg`,
    diagramaDescripcion: ficha.diagrama.descripcion,
    pasos: ficha.pasos,
    pros: ficha.pros,
    contras: ficha.contras,
    medir: ficha.medir,
    comandoPrueba: `node --test editorial/pattern-teaching/${slug}/prueba.test.mjs`,
    relacionados: ficha.relacionados,
    limites: ficha.limites,
    sintomas: sintomasDe(slug)
  };
}
const sintomasFuente = JSON.parse(await readFile(path.join(root, "editorial/pattern-teaching/sintomas.json"), "utf8"));
const sintomasDe = slug => sintomasFuente.sintomas.filter(x => x.patrones.some(p => p.slug === slug)).map(x => ({ slug: x.slug, sintoma: x.sintoma }));
const didacticas = new Map(await Promise.all(source.items.map(async (item) => [item.slug, await didactica(item.slug)])));

const sourcesByFamily = {
  "Modelado documental": ["Evans (2003)", "Fowler (2002)", "Kleppmann (2017)"],
  "Seguridad por ámbito": ["OWASP: principios de autorización", "Kleppmann (2017)"],
  "Catálogos y vocabularios": ["Fowler (2002)", "Evans (2003)"],
  "Proyecciones de lectura": ["Fowler (2002)", "Kleppmann (2017)"],
  "Reconstrucción": ["Kleppmann (2017)", "Fowler (2002)"],
  "Eventos y consistencia": ["Kleppmann (2017)", "Fowler (2002)"],
  "Gobernanza del ciclo de vida": ["Kleppmann (2017)", "Sadalage y Fowler (2012)"],
  "Analítica reproducible": ["Kleppmann (2017)", "composición COBRIA"],
  "IA con procedencia": ["Kleppmann (2017)", "composición COBRIA"]
};

function firstSentence(text) {
  return text.split(/(?<=[.!?])\s+/)[0];
}

const names = new Set(source.items.map((item) => item.nombre));
const items = source.items.map((item) => {
  const example = byId.get(item.id);
  const decision = decisiones.find(entry => entry.id === item.id);
  if (!decision || !example?.pruebaPositiva || !example?.pruebaNegativa) throw new Error(`Patrón ${item.id} incompleto`);
  const relations = item.relaciones.filter((name) => names.has(name)).map((name) => ({ type: "complementa", target: name }));
  return {
    id: item.id,
    slug: item.slug,
    nombre: item.nombre,
    familia: item.familia,
    tipo: item.tipo,
    tipoDescripcion: source.tipos.find(t => t.nombre === item.tipo).descripcion,
    tipoOriginal: item.tipoOriginal,
    estado: "documentado",
    decision,
    autoridad: `Ejemplo pedagógico; no es una declaración de conformidad con Core 1.0. ${example.resultado}`,
    resumen: item.proposito,
    problema: item.problema,
    contexto: item.aplicacion,
    fuerzas: ["simplicidad frente a control", "rendimiento frente a costo total", "autonomía frente a autoridad y trazabilidad"],
    cuandoUsar: firstSentence(item.aplicacion),
    cuandoEvitar: example?.cuandoNoUsar ?? `Evítelo cuando el problema descrito no existe o una alternativa más simple satisface el contrato de ${item.nombre}.`,
    estructura: example?.participantes?.join(" → ") ?? item.contrato,
    participantes: example?.participantes ?? [],
    secuencia: item.contrato,
    ejemplo: {
      escena: example?.escena ?? item.analogia,
      problema: example?.problema ?? item.problema,
      problemaIngenuo: didacticas.get(item.slug).problema,
      solucion: example?.solucion ?? item.solucion,
      contrato: example?.contrato ?? item.contrato,
      resultado: example?.resultado ?? item.solucion,
      costo: example?.costo ?? item.metricas,
      pruebaPositiva: example?.pruebaPositiva ?? null,
      pruebaNegativa: example?.pruebaNegativa ?? null
    },
    codigo: example?.code ?? {},
    lenguajesVerificados: example?.languagesVerified ?? [],
    casoNegativo: example?.pruebaNegativa ?? `La solución se introduce sin contrato ni prueba y termina ocultando el problema que ${item.nombre} debía controlar.`,
    antipatrones: [`${item.nombre} ceremonial`, "aplicación sin medición ni caso negativo"],
    consecuencias: item.metricas,
    pruebas: [`comprobar: ${item.contrato}`, `resolver y verificar: ${item.ejercicio}`],
    seguridad: "Conservar actor, capacidad, ámbito y finalidad cuando el flujo accede o transforma información sensible.",
    operacion: item.metricas,
    migracionRetiro: `Introducir detrás de un contrato, comparar el comportamiento y retirar cuando deje de justificar su costo. ${item.aplicacion}`,
    relaciones: relations,
    ejercicio: { consigna: item.ejercicio, resultadoEsperado: "Decisión justificada, caso negativo y evidencia observable." },
    didactica: didacticas.get(item.slug),
    procedencia: { clasificacion: item.evidencia, fuentes: sourcesByFamily[item.familia] ?? ["composición COBRIA"], sourceSlug: item.slug }
  };
});

const catalog = {
  schemaVersion: taxonomy.schemaVersion,
  catalogVersion: taxonomy.catalogVersion,
  status: "documentado",
  source: taxonomy.source,
  itemCount: items.length,
  families: taxonomy.families,
  tipos: source.tipos,
  sintomas: sintomasFuente.sintomas,
  items
};

for (const relative of ["editorial/generated/pattern-catalog.json", "sitio/public/pattern-catalog.json"]) {
  const output = path.join(root, relative);
  await mkdir(path.dirname(output), { recursive: true });
  await writeFile(output, `${JSON.stringify(catalog, null, 2)}\n`, "utf8");
}
console.log(`Catálogo enriquecido generado: ${items.length} patrones, ${taxonomy.families.length} familias.`);
