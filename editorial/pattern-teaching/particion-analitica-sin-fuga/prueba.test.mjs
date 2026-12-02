// Partición analítica sin fuga: el «antes» muestra el problema y el «después» lo resuelve.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as antes from './antes.mjs';
import * as despues from './despues.mjs';

const filas = [
  { entidadId: 'arbol-a', mes: 1 }, { entidadId: 'arbol-a', mes: 2 },
  { entidadId: 'arbol-b', mes: 1 }, { entidadId: 'arbol-b', mes: 2 }
];

test('antes: el mismo árbol aparece en entrenamiento y en evaluación', () => {
  const { entrenamiento, evaluacion } = antes.partir(filas);
  assert.ok(evaluacion.some(f => entrenamiento.some(e => e.entidadId === f.entidadId)));
});

test('después: cada árbol queda de un solo lado', () => {
  const p = despues.partirPorEntidad(filas, new Set(['arbol-b']));
  assert.deepEqual([p.entrenamiento.length, p.evaluacion.length, p.fuga], [2, 2, false]);
});

test('después: la auditoría detecta una fuga por entidad', () => {
  assert.throws(() => despues.auditar({ entrenamiento: [{ entidadId: 'arbol-a' }], evaluacion: [{ entidadId: 'arbol-a' }] }), /ANALYTICS_ENTITY_LEAKAGE/);
});

test('después: una partición limpia pasa la auditoría', () => {
  assert.equal(despues.auditar({ entrenamiento: [{ entidadId: 'arbol-a' }], evaluacion: [{ entidadId: 'arbol-b' }] }).fuga, false);
});
