// Característica versionada: el «antes» muestra el problema y el «después» lo resuelve.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as antes from './antes.mjs';
import * as despues from './despues.mjs';

test('antes: el mismo clima da índices distintos y nada dice por qué', () => {
  const hoy = antes.indiceSequedad(31, 4);
  assert.notEqual(hoy, antes.historico[0].indice);   // 61 frente a 65: ¿cambió el riesgo o la fórmula?
});

test('después: calcula con la fórmula indicada y la devuelve junto al valor', () => {
  assert.deepEqual(despues.calcular({ humedad: 31, lluvia7d: 4, formula: 'is-2' }), { valor: 61, formula: 'is-2' });
});

test('después: rechaza una versión de fórmula que no existe', () => {
  assert.throws(() => despues.calcular({ humedad: 31, lluvia7d: 4, formula: 'is-3' }), /FEATURE_VERSION_UNKNOWN/);
});

test('después: los valores de versiones distintas no se comparan', () => {
  const viejo = despues.calcular({ humedad: 31, lluvia7d: 4, formula: 'is-1' });
  const nuevo = despues.calcular({ humedad: 31, lluvia7d: 4, formula: 'is-2' });
  assert.deepEqual([viejo.valor, nuevo.valor, despues.comparables(viejo, nuevo)], [65, 61, false]);
});
