import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { buildAudit, renderAudit } from '../../editorial/audit-c0.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const review = JSON.parse(fs.readFileSync(new URL('../../editorial/c0/review.json', import.meta.url)));
const probes = JSON.parse(fs.readFileSync(new URL('../../editorial/c0/probes.json', import.meta.url)));
const cache = new Map();
function read(filename) {
  if (!cache.has(filename)) {
    try { cache.set(filename, execFileSync('git', ['show', `${review.baselineCommit}:${filename}`], {cwd:root, encoding:'utf8', maxBuffer:16*1024**2, stdio:['ignore','pipe','pipe']})); }
    catch { cache.set(filename, null); }
  }
  return cache.get(filename);
}
const baseline = buildAudit(review, read, probes);

test('C0 registra las 17 áreas sin convertir presencia en completitud', () => {
  assert.equal(baseline.totals.areas, 17);
  assert.equal(baseline.totals.lessons, 85);
  assert.equal(baseline.totals.labs, 30);
  assert.equal(baseline.totals.areasClosed, 0);
  assert.equal(baseline.totals.humanReaderValidationsEstablished, 0);
  assert.ok(baseline.areas.every(area => area.closure === 'parcial'));
});

test('las dos fuentes ausentes siguen visibles y no se reemplazan por suposiciones', () => {
  assert.deepEqual(baseline.sourceInventory.filter(x=>!x.existsAtBaseline).map(x=>x.path).sort(), [
    'specification/phase-3/data-dictionary.json', 'specification/phase-6/code-conventions.json']);
  assert.ok(baseline.areas.flatMap(area=>area.lessons).every(lesson=>!lesson.executionContractPerLesson && !lesson.testBindingPerLesson));
});

test('la ausencia de un anclaje del libro cambia la cobertura', () => {
  const audit = buildAudit(review, name => name === 'libro-cobria/index.html'
    ? read(name).replace('id="leccion-01-1"', 'id="eliminado"') : read(name), probes);
  assert.equal(audit.areas[0].coverage.libro, 'anclajes_incompletos');
});

test('una ruta web ausente no queda marcada como presente', () => {
  const audit = buildAudit(review, name => name === 'sitio/public/sitemap.xml'
    ? read(name).replace('/aprender/inicio/1</loc>', '/eliminado</loc>') : read(name), probes);
  assert.equal(audit.areas[0].coverage.web, 'fuente_o_rutas_incompletas');
});

test('C0 no acepta promover una lectura no realizada ni cerrar un área por conteo', () => {
  const changed = structuredClone(review);
  changed.areas[0].readerValidation = 'validado';
  assert.throws(()=>buildAudit(changed, read, probes), /No se puede inferir/);
  changed.areas[0].readerValidation = review.areas[0].readerValidation;
  changed.areas[0].closure = 'completo';
  assert.throws(()=>buildAudit(changed, read, probes), /No se puede inferir/);
});

test('los hallazgos y sondas deben corresponder a fuentes y commit reales', () => {
  const changed = structuredClone(review);
  changed.findings[0].evidence[0].needle = 'evidencia inventada que no existe';
  assert.throws(()=>buildAudit(changed, read, probes), /Evidencia no encontrada/);
  assert.throws(()=>buildAudit(review, read, {...probes, baselineCommit:'0'.repeat(40)}), /línea base/);
});

test('la sonda crítica registra cuatro archivos temporales sin mutar las fuentes', () => {
  const probe = probes.probes.find(item=>item.id === 'simular-genera');
  assert.equal(probe.createdCount, 4);
  assert.equal(probe.actualFilesPresent, true);
  assert.equal(probes.scope.projectSourceMutated, false);
  assert.equal(probes.scope.scientificResultsMutated, false);
  assert.equal(baseline.totals.critical, 1);
});

test('la representación humana y JSON se derivan de la misma línea base', () => {
  const saved = JSON.parse(fs.readFileSync(new URL('../../editorial/c0/coverage.json', import.meta.url)));
  assert.deepEqual(saved, baseline);
  assert.equal(fs.readFileSync(new URL('../../editorial/c0/AUDITORIA-C0.md', import.meta.url),'utf8'), renderAudit(baseline));
});
