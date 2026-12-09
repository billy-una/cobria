// Aplica la revisión de cabeceras (ENG-012) al propio sitio de COBRIA, sin desplegar:
// lee las cabeceras que fija el worker del sitio y las evalúa. Es el único archivo del
// taller que lee fuera de su carpeta; si el sitio no está (por ejemplo, en el paquete de
// replicación), lo dice y termina con código 2.
// Uso: node replication/examples/escala-c10/revisar-cabeceras-sitio.mjs
import { readFile } from 'node:fs/promises';
import { evaluarCabeceras } from './cabeceras.mjs';

const ruta = new URL('../../../sitio/worker/index.ts', import.meta.url);
let fuente;
try { fuente = await readFile(ruta, 'utf8'); } catch {
  console.log(JSON.stringify({ code: 'SITE_SOURCE_MISSING', ruta: 'sitio/worker/index.ts' }));
  process.exit(2);
}
// Toma cada headers.set("Nombre", "valor") con valor literal.
const cabeceras = {};
for (const [, nombre, valor] of fuente.matchAll(/headers\.set\("([A-Za-z-]+)",\s*"([^"]*)"\)/g)) cabeceras[nombre] = valor;
const resultado = evaluarCabeceras(cabeceras);
console.log(JSON.stringify({ kind: 'revision-cabeceras-sitio', fuente: 'sitio/worker/index.ts', ...resultado }, null, 2));
process.exit(resultado.ok ? 0 : 1);
