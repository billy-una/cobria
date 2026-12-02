// Auditoría narrativa reconstruible: el «antes» muestra el problema y el «después» lo resuelve.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as antes from './antes.mjs';
import * as despues from './despues.mjs';

const eventos = [
  { ocurridoEn: '2026-08-23T19:00:00Z', revision: 2, responsable: 'guardaparque', accion: 'aprobó cierre' },
  { ocurridoEn: '2026-08-23T18:00:00Z', revision: 1, responsable: 'sensor', accion: 'detectó lluvia' }
];

test('antes: las líneas sueltas cuentan la historia al revés y sin responsables', () => {
  antes.anotar('aprobó cierre');
  antes.anotar('detectó lluvia');
  assert.deepEqual(antes.historia(), ['aprobó cierre', 'detectó lluvia']);   // ¿por qué se cerró? ¿quién?
});

test('después: ordena por cuándo ocurrió cada hecho', () => {
  const r = despues.narrar(eventos);
  assert.deepEqual(r.historia, ['2026-08-23T18:00:00Z: detectó lluvia', '2026-08-23T19:00:00Z: aprobó cierre']);
  assert.equal(r.completa, true);
});

test('después: rechaza un evento sin responsable', () => {
  assert.throws(() => despues.narrar([{ ocurridoEn: '2026-08-23T18:00:00Z', revision: 1, accion: 'detectó lluvia' }]), /AUDIT_EVENT_INCOMPLETE: falta responsable/);
});

test('después: cada línea conserva revisión y responsable, y no es autoridad', () => {
  const r = despues.narrar(eventos);
  assert.deepEqual(r.detalle.map(e => [e.revision, e.responsable]), [[1, 'sensor'], [2, 'guardaparque']]);
  assert.equal(r.autoridad, false);
  assert.equal(eventos[0].accion, 'aprobó cierre');   // no reordena la lista original
});
