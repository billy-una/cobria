#!/usr/bin/env node
// Valida la estructura de un roadmap Markdown según el contrato ENG-014 (fase 37).
// Uso: node replication/scripts/validar-roadmap.mjs RUTA.md [--json]
// Sale con 0 si está completo, 1 si le faltan partes y 2 si el uso es incorrecto.
// Solo lee el archivo indicado; no escribe nada.
import fs from 'node:fs/promises';
import { validarRoadmap } from '../src/roadmap.mjs';

const args = process.argv.slice(2);
const json = args.includes('--json');
const rutas = args.filter(a => a !== '--json');
if (rutas.length !== 1 || rutas[0].startsWith('-')) {
  console.error('Uso: node replication/scripts/validar-roadmap.mjs RUTA.md [--json]');
  process.exit(2);
}
let texto;
try { texto = await fs.readFile(rutas[0], 'utf8'); }
catch (error) {
  const body = { ok: false, errors: [{ code: 'ROADMAP_FILE_UNREADABLE', message: `No se pudo leer ${rutas[0]}: ${error.code ?? error.message}` }] };
  console.error(json ? JSON.stringify(body) : `${body.errors[0].code}: ${body.errors[0].message}`);
  process.exit(2);
}
const result = validarRoadmap(texto);
if (json) console.log(JSON.stringify(result, null, 2));
else if (result.ok) console.log(`Roadmap completo: ${result.findings} hallazgos y ${result.waves} olas.`);
else console.log(result.errors.map(e => `${e.code}: ${e.message}`).join('\n'));
process.exitCode = result.ok ? 0 : 1;
