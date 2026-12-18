// Prueba. Conflicto de edición: cambios que no chocan se unen en una propuesta que exige
// confirmación con la revisión actual; un choque no se resuelve solo; el ámbito ajeno no
// revela nada; la tabla es accesible y escapa lo que escribió la persona.
import test from 'node:test';
import assert from 'node:assert/strict';
import { compararVersiones, reaplicar, problemaDeConflicto, tablaConflictoHtml } from '../conflicto.mjs';

const codigo = code => e => e.code === code;
const campos = ['especie', 'cantidad', 'observadaEn'];
const base = { id: 'obs-c5', ambito: 'reserva-sur', especie: 'colibri', cantidad: 3, observadaEn: '2026-10-18T12:00:00Z', revision: 4 };
const actual = { ...base, cantidad: 5, revision: 5, actualizadoPor: 'guia-demo', actualizadoEn: '2026-10-18T12:30:00Z' };
const principal = { actorId: 'lector-demo', ambitos: ['reserva-sur'] };

test('otra persona cambió cantidad y yo especie: la propuesta une ambos y pide confirmar', () => {
  const mia = { ...base, especie: 'tucan' };
  assert.deepEqual(compararVersiones({ base, mia, actual, campos }), { especie: 'solo-mio', cantidad: 'solo-otro', observadaEn: 'igual' });
  const r = reaplicar({ base, mia, actual, campos });
  assert.deepEqual(r.choques, []);
  assert.equal(r.propuesta.especie, 'tucan');
  assert.equal(r.propuesta.cantidad, 5);
  assert.equal(r.revisionEsperada, 5);
  assert.equal(r.requiereConfirmacion, true);
  assert.equal(base.especie, 'colibri', 'no muta las entradas');
  const p = problemaDeConflicto({ base, mia, actual, campos, principal });
  assert.equal(p.status, 409); assert.equal(p.code, 'STALE_REVISION');
  assert.deepEqual(p.errors, []);
});

test('ambos cambiamos a un mismo valor: no es choque', () => {
  const mia = { ...base, cantidad: 5 };
  assert.equal(compararVersiones({ base, mia, actual, campos }).cantidad, 'igual');
});

test('ambos cambiamos cantidad distinto: choque sin propuesta y error por campo', () => {
  const mia = { ...base, cantidad: 7 };
  const r = reaplicar({ base, mia, actual, campos });
  assert.equal(r.propuesta, null);
  assert.deepEqual(r.choques, ['cantidad']);
  assert.equal(r.requiereConfirmacion, true);
  const p = problemaDeConflicto({ base, mia, actual, campos, principal });
  assert.equal(p.code, 'STALE_REVISION');
  assert.equal(p.errors.length, 1);
  assert.equal(p.errors[0].field, 'cantidad'); assert.equal(p.errors[0].code, 'EDIT_CONFLICT');
  assert.equal(p.cambiadoPor, 'guia-demo'); assert.equal(p.cambiadoEn, '2026-10-18T12:30:00Z');
  assert.equal(p.revisionActual, 5);
});

test('ámbito ajeno: SCOPE_FORBIDDEN sin revelar datos', () => {
  const mia = { ...base, cantidad: 7 };
  let capturado;
  try { problemaDeConflicto({ base, mia, actual, campos, principal: { ...principal, ambitos: ['reserva-norte'] } }); }
  catch (e) { capturado = e; }
  assert.equal(capturado?.code, 'SCOPE_FORBIDDEN');
  const visto = JSON.stringify({ ...capturado, message: capturado.message });
  for (const secreto of ['guia-demo', '12:30', 'cantidad', '"5"', 'colibri']) assert.ok(!visto.includes(secreto), secreto);
  assert.throws(() => problemaDeConflicto({ base, mia, actual, campos }), codigo('SCOPE_FORBIDDEN'));
});

test('rechaza comparar registros, ámbitos o campos protegidos', () => {
  const mia = { ...base };
  assert.throws(() => compararVersiones({ base, mia: { ...mia, id: 'otra' }, actual, campos }), codigo('CONFLICT_RECORD_MISMATCH'));
  assert.throws(() => compararVersiones({ base, mia, actual: { ...actual, ambito: 'reserva-norte' }, campos }), codigo('CONFLICT_SCOPE_MISMATCH'));
  assert.throws(() => compararVersiones({ base, mia, actual, campos: ['cantidad', 'revision'] }), codigo('CONFLICT_FIELD_PROTECTED'));
  assert.throws(() => compararVersiones({ base, mia, actual, campos: [] }), codigo('CONFLICT_FIELDS_REQUIRED'));
  assert.throws(() => compararVersiones({ base, mia, actual: { ...actual, revision: 3 }, campos }), codigo('CONFLICT_REVISION_INVALID'));
  assert.throws(() => reaplicar({ base, actual, campos }), codigo('CONFLICT_VERSIONS_REQUIRED'));
});

test('la tabla tiene caption, encabezados con scope, marca el choque con texto y escapa', () => {
  const mia = { ...base, especie: '<script>alert(1)</script>', cantidad: 7 };
  const html = tablaConflictoHtml({ base, mia, actual, campos, etiquetas: { especie: 'Especie', cantidad: 'Cantidad' } });
  assert.match(html, /<caption>[^<]+<\/caption>/);
  for (const col of ['Campo', 'Al cargar', 'Su valor', 'Valor actual']) assert.ok(html.includes(`<th scope="col">${col}</th>`), col);
  assert.ok(html.includes('<th scope="row">Cantidad</th>'));
  assert.ok(html.includes('<th scope="row">observadaEn</th>'));
  assert.ok(!html.includes('<script>'));
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  const filaCantidad = html.split('<tr').find(f => f.includes('Cantidad</th>'));
  assert.match(filaCantidad, /Choque/);
  assert.equal(html.match(/Choque/g).length, 1);
});
