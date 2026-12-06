// Genera ENCARGO.md, el encargo para la persona ilustradora (tarea T9 del plan de cierre),
// a partir de las fichas didácticas y del catálogo. Uso: node editorial/ilustraciones/generar-encargo.mjs [--comprobar]
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const aqui = path.dirname(fileURLToPath(import.meta.url));
const raiz = path.resolve(aqui, "../..");
const catalogo = JSON.parse(await readFile(path.join(raiz, "sitio/public/catalogo.json"), "utf8"));
const piloto = ["objeto-canonico", "procesamiento-idempotente"];

const fichas = [];
for (const p of catalogo.items) {
  const f = JSON.parse(await readFile(path.join(raiz, "editorial/pattern-teaching", p.slug, "ficha.json"), "utf8"));
  const n = String(p.id).padStart(2, "0");
  fichas.push(`### ${n}. ${p.nombre}${piloto.includes(p.slug) ? " (piloto)" : ""}

Familia: ${p.familia} · Tipo: ${p.tipo}

- **La idea en una frase:** ${f.enPalabrasSimples}
- **Escena 1, el problema:** ${f.problema}
- **Lo que debe notarse que sale mal:** ${f.resultadoAntes}
- **Escena 2, la solución:** ${f.solucion}
- **Imagen de apoyo (analogía):** ${p.analogia}
- **Archivos:** \`${n}-${p.slug}-problema.svg\` y \`${n}-${p.slug}-solucion.svg\`
`);
}

const texto = `# Encargo de ilustraciones para los 30 patrones de COBRIA

**Estado:** encargo preparado el 6 de diciembre de 2026 a partir de \`ecosistema-1.0.0-rc9\`; sin
persona ilustradora asignada, sin contrato y sin ilustraciones recibidas. Este archivo se genera
con \`node editorial/ilustraciones/generar-encargo.mjs\`; no se edita a mano.

Por decisión de Billy (5 de diciembre de 2026, tarea T9), estas ilustraciones las hace una persona
ilustradora, no Claude.

## Para qué sirven

Cada patrón de COBRIA explica un problema de datos y su solución con código «antes y después», un
diagrama de cajas y una frase en palabras simples. Falta lo que hace fácil entender una idea antes
de leer: **un dibujo del problema y otro de la solución**. El público son personas que empiezan,
sin experiencia en bases de datos.

## Qué se pide

- **60 ilustraciones:** dos por patrón, una del problema y otra de la solución.
- **Empezar por un piloto de dos patrones** (marcados abajo). Billy decide con el piloto si se
  siguen con los 28 restantes.
- Cada par debe contar una historia que se entienda sin leer el texto: en la primera algo sale mal;
  en la segunda, con la solución, ya no.

## Estilo

- Mantener el lenguaje visual del libro, «el bosque documental»: las raíces son los documentos
  oficiales, el tronco los contratos, las ramas los servicios, los nidos las copias para leer, los
  senderos las reservas u organizaciones y los colibríes los cambios que viajan.
- Fauna y paisaje de Coto Brus (colibríes, ranas, tucanes, mariposas, perezosos, dantas), sin
  pretender exactitud científica.
- Que se lea bien en pequeño: en el libro ocupa entre la mitad y dos tercios del ancho de una página
  carta; en la web, desde 320 píxeles de ancho.
- Sin texto dentro del dibujo, salvo etiquetas cortas en español si son imprescindibles.
- No depender solo del color para distinguir problema y solución: usar también forma, posición o
  símbolos (por ejemplo, una marca de error y una de correcto).
- Sin personas reconocibles, marcas, logotipos ni personajes de terceros. No imitar el estilo ni
  los personajes de otros sitios de enseñanza de patrones.

## Entrega

- SVG si es posible; si no, PNG de al menos 2400 píxeles de ancho. Proporción 3:2.
- Nombres de archivo como se indica en cada patrón.
- Por cada ilustración, un texto alternativo de una o dos frases que describa lo que se ve.
- Declaración de autoría y licencia compatible con CC BY 4.0, que es la de las ilustraciones
  actuales del libro.

## Lo que decide Billy antes de encargar

1. Quién ilustra y en qué condiciones (contrato, plazo, pago).
2. Si se aceptan herramientas generativas en el proceso de la persona ilustradora. Las
   ilustraciones actuales del libro se generaron con una herramienta y así consta en
   \`PROVENANCE.md\`; las nuevas deben declarar su origen de la misma forma.
3. Quién revisa y aprueba cada entrega.

Al recibirlas: se añaden a la web y al libro, se actualiza \`PROVENANCE.md\` con autoría y licencia,
y se inspeccionan las páginas que cambien.

## Los 30 patrones

${fichas.join("\n")}`;

const destino = path.join(aqui, "ENCARGO.md");
if (process.argv.includes("--comprobar")) {
  const actual = await readFile(destino, "utf8").catch(() => null);
  if (actual !== texto) { console.error("ENCARGO.md está desactualizado: ejecute node editorial/ilustraciones/generar-encargo.mjs"); process.exit(1); }
  console.log("Encargo de ilustraciones al día.");
} else {
  await writeFile(destino, texto, "utf8");
  console.log(`Encargo generado: ${catalogo.items.length} patrones, ${catalogo.items.length * 2} ilustraciones.`);
}
