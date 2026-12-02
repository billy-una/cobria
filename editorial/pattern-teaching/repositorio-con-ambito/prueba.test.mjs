// Repositorio con ámbito: el «antes» muestra el problema y el «después» lo resuelve.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as antes from './antes.mjs';
import * as despues from './despues.mjs';

test('antes: una persona de Las Tablas lee una observación sensible de otra reserva', () => {
  assert.equal(antes.buscar('obs-184').ambito, 'corcovado');   // nadie preguntó de dónde es quien lee
});

test('después: permite leer un documento del mismo ámbito', () => {
  despues.guardar('las-tablas', { id: 'obs-184', ambito: 'las-tablas', especie: 'tucan' });
  assert.equal(despues.buscar('las-tablas', 'obs-184').especie, 'tucan');
  assert.deepEqual(despues.comprobarAcceso('las-tablas', { id: 'obs-184', ambito: 'las-tablas' }), { acceso: 'permitido' });
});

test('después: niega un documento de otro ámbito', () => {
  assert.throws(() => despues.comprobarAcceso('las-tablas', { id: 'obs-184', ambito: 'corcovado' }), /SCOPE_DENIED/);
  despues.guardar('corcovado', { id: 'obs-900', ambito: 'corcovado', especie: 'jaguar' });
  assert.throws(() => despues.buscar('las-tablas', 'obs-900'), /NOT_FOUND/);   // no revela que existe
});

test('después: sin ámbito no hay consulta', () => {
  assert.throws(() => despues.buscar('', 'obs-184'), /SCOPE_REQUIRED/);
});
