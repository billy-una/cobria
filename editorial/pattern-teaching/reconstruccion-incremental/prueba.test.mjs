// Reconstrucción incremental: el «antes» muestra el problema y el «después» lo resuelve.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as antes from './antes.mjs';
import * as despues from './despues.mjs';

const cambios = [{ id: 'paso-991', revision: 2 }, { id: 'paso-992', revision: 3 }];

test('antes: repetir la pasada cuenta dos veces a los mismos visitantes', () => {
  antes.aplicar(cambios);
  antes.aplicar(cambios);                       // reintento después de un corte de luz
  assert.equal(antes.conteo.visitantes, 4);     // fueron 2
});

test('después: procesa solo las revisiones posteriores al cursor', () => {
  assert.deepEqual(despues.aplicarDesde(1, cambios), { procesadas: ['paso-991', 'paso-992'], cursor: 3 });
});

test('después: sin revisiones nuevas no hace nada y lo dice', () => {
  assert.throws(() => despues.aplicarDesde(3, cambios.slice(0, 1)), /NO_NEW_REVISIONS/);
});

test('después: dos pasadas seguidas coinciden con contar todo desde cero', () => {
  const primera = despues.aplicarDesde(0, cambios.slice(0, 1));
  const segunda = despues.aplicarDesde(primera.cursor, cambios);
  assert.equal(despues.coincideConTotal([...primera.procesadas, ...segunda.procesadas], cambios), true);
});
