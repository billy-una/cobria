// Prueba. Fase 37, contrato ENG-014: el validador acepta un roadmap completo y rechaza,
// con un código estable, cada parte que falta. También valida el plan de la propia fase.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { validarRoadmap } from '../src/roadmap.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const SCRIPT = path.join(ROOT, 'replication/scripts/validar-roadmap.mjs');

// Roadmap ficticio de una reserva natural: completo y mínimo.
const COMPLETO = `# Roadmap de la aplicación de guardaparques

## 1. Diagnóstico

Medido el 1 de marzo: la pantalla de patrullas tarda 4 s en un celular de gama baja.

### Hallazgos

| Id | Prioridad | Hallazgo | Evidencia |
|---|---|---|---|
| H1 | P0 | Un guardaparque ve patrullas de otra reserva | Prueba negativa fallida |
| H2 | P2 | El mapa descarga 2 MB al abrir | Medición del navegador |

## 2. Decisiones del dueño del producto

| Id | Decisión | Elegida |
|---|---|---|
| D1 | ¿Mapa sin conexión? | Sí, solo la reserva propia |

## 3. Olas

| Ola | Prioridad | Contenido | Puerta | Reversión |
|---|---|---|---|---|
| 0 | P0 | Corregir H1 | Prueba negativa en verde | Volver a la versión anterior |
| 1 | P2 | Reducir el mapa (H2) | Menos de 500 KB medidos | Restaurar el mapa completo |

## 4. Definición de terminado

- Cada hallazgo tiene su prueba.

## 5. Calendario

Ola 0 en marzo; ola 1 en abril.

## 6. Riesgos

| Riesgo | Mitigación |
|---|---|
| El mapa reducido pierde detalle | Probarlo con dos guardaparques |
`;

const codigos = texto => validarRoadmap(texto).errors.map(e => e.code);

test('acepta un roadmap completo y cuenta hallazgos y olas', () => {
  assert.deepEqual(validarRoadmap(COMPLETO), { ok: true, errors: [], findings: 2, waves: 2 });
});

test('rechaza un roadmap vacío', () => {
  assert.deepEqual(codigos('   '), ['ROADMAP_EMPTY']);
});

for (const [seccion, codigo] of [
  ['## 1. Diagnóstico', 'ROADMAP_DIAGNOSIS_MISSING'],
  ['## 2. Decisiones del dueño del producto', 'ROADMAP_DECISIONS_MISSING'],
  ['## 4. Definición de terminado', 'ROADMAP_DONE_MISSING'],
  ['## 5. Calendario', 'ROADMAP_CALENDAR_MISSING'],
  ['## 6. Riesgos', 'ROADMAP_RISKS_MISSING'],
]) {
  test(`exige la sección «${seccion.slice(6)}»`, () => {
    assert.ok(codigos(COMPLETO.replace(seccion, '## Otra cosa')).includes(codigo));
  });
}

test('la prioridad de un hallazgo debe ser P0, P1 o P2', () => {
  assert.deepEqual(codigos(COMPLETO.replace('| H2 | P2 |', '| H2 | alta |')), ['ROADMAP_FINDING_PRIORITY_INVALID']);
});

test('un hallazgo sin evidencia se rechaza', () => {
  assert.deepEqual(codigos(COMPLETO.replace('| Medición del navegador |', '| — |')), ['ROADMAP_FINDING_EVIDENCE_MISSING']);
});

test('un hallazgo que ninguna ola atiende se rechaza', () => {
  assert.deepEqual(codigos(COMPLETO.replace('Reducir el mapa (H2)', 'Reducir el mapa')), ['ROADMAP_FINDING_UNPLANNED']);
});

test('la tabla de hallazgos necesita columna de evidencia', () => {
  assert.deepEqual(codigos(COMPLETO.replace('| Hallazgo | Evidencia |', '| Hallazgo | Nota |')), ['ROADMAP_FINDINGS_COLUMNS']);
});

test('cada ola necesita puerta y reversión', () => {
  assert.deepEqual(codigos(COMPLETO.replace('| Prueba negativa en verde |', '| |')), ['ROADMAP_WAVE_GATE_MISSING']);
  assert.deepEqual(codigos(COMPLETO.replace('| Restaurar el mapa completo |', '| — |')), ['ROADMAP_WAVE_ROLLBACK_MISSING']);
  assert.deepEqual(codigos(COMPLETO.replace('| Puerta | Reversión |', '| Puerta | Nota |')), ['ROADMAP_WAVES_COLUMNS']);
});

test('cada riesgo necesita su mitigación', () => {
  assert.deepEqual(codigos(COMPLETO.replace('| Probarlo con dos guardaparques |', '| |')), ['ROADMAP_RISK_MITIGATION_MISSING']);
});

test('los encabezados dentro de un bloque de código no cuentan como secciones', () => {
  const sinCalendario = COMPLETO.replace('## 5. Calendario\n\nOla 0 en marzo; ola 1 en abril.', '```md\n## Calendario\n```');
  assert.ok(codigos(sinCalendario).includes('ROADMAP_CALENDAR_MISSING'));
});

test('el script devuelve 0, 1 o 2 y admite --json', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cobria-roadmap-'));
  const bueno = path.join(dir, 'bueno.md'), malo = path.join(dir, 'malo.md');
  fs.writeFileSync(bueno, COMPLETO);
  fs.writeFileSync(malo, COMPLETO.replace('## 5. Calendario', '## Otra cosa'));
  const correr = (...args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });
  assert.equal(correr(bueno).status, 0);
  const json = correr(malo, '--json');
  assert.equal(json.status, 1);
  assert.deepEqual(JSON.parse(json.stdout).errors.map(e => e.code), ['ROADMAP_CALENDAR_MISSING']);
  assert.equal(correr().status, 2);
  assert.equal(correr(path.join(dir, 'no-existe.md')).status, 2);
});

test('el plan de la fase 37 cumple su propio contrato', () => {
  const plan = fs.readFileSync(path.join(ROOT, 'editorial/ampliacion-ingenieria/PLAN.md'), 'utf8');
  assert.deepEqual(validarRoadmap(plan).errors, []);
});
