// Presupuesto de derivados: el «antes» muestra el problema y el «después» lo resuelve.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as antes from './antes.mjs';
import * as despues from './despues.mjs';

test('antes: todo pedido se aprueba y los tableros se acumulan', () => {
  ['aves', 'agua', 'aves-2', 'visitas'].forEach(antes.solicitarTablero);
  assert.equal(antes.tableros.length, 4);
});

test('después: un tablero que cuesta más de lo que aporta se rechaza', () => {
  assert.deepEqual(despues.evaluarPropuesta({ beneficioMensual: 18, costoMensual: 31, consumidores: 1 }), { decision: 'rechazar', margen: -13 });
});

test('después: un tablero sin consumidores no se evalúa', () => {
  assert.throws(() => despues.evaluarPropuesta({ beneficioMensual: 18, costoMensual: 31, consumidores: 0 }), /OWNER_OR_CONSUMER_REQUIRED/);
});

test('después: aunque deje margen, debe caber en el presupuesto total', () => {
  assert.equal(despues.evaluarPropuesta({ beneficioMensual: 50, costoMensual: 20, consumidores: 3 }).decision, 'aprobar');
  assert.equal(despues.cabeEnPresupuesto([40, 30], 20, 100), true);
  assert.equal(despues.cabeEnPresupuesto([40, 30, 25], 20, 100), false);
});
