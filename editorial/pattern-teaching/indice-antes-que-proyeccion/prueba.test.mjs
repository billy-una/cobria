// Índice antes que proyección: el «antes» muestra el problema y el «después» lo resuelve.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as antes from './antes.mjs';
import * as despues from './despues.mjs';

test('antes: cada consulta lenta suma una copia sin comparar con un índice', () => {
  antes.acelerarBusqueda('viveros-por-canton');
  antes.acelerarBusqueda('viveros-por-especie');
  assert.equal(antes.derivados.length, 2);
});

test('después: si el índice ahorra casi lo mismo, gana el índice', () => {
  assert.deepEqual(despues.decidir({ ahorroIndice: 80, ahorroProyeccion: 90, costoProyeccion: 15 }), { decision: 'indice', gananciaNeta: 75 });
});

test('después: la proyección gana solo si su ahorro neto supera al índice', () => {
  assert.equal(despues.decidir({ ahorroIndice: 20, ahorroProyeccion: 90, costoProyeccion: 15 }).decision, 'proyeccion');
});

test('después: rechaza mediciones inválidas y respuestas distintas', () => {
  assert.throws(() => despues.decidir({ ahorroIndice: -1, ahorroProyeccion: 90, costoProyeccion: 15 }), /MEASUREMENTS_INVALID/);
  assert.throws(() => despues.decidir({ ahorroIndice: 20, ahorroProyeccion: 90, costoProyeccion: 15, mismasRespuestas: false }), /ANSWERS_NOT_EQUIVALENT/);
});
