// Cola de salida transaccional: el «antes» muestra el problema y el «después» lo resuelve.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as antes from './antes.mjs';
import * as despues from './despues.mjs';

const caido = () => { throw new Error('servicio de alertas caído'); };

test('antes: si el envío falla, la medición queda guardada y la alerta se pierde', () => {
  assert.throws(() => antes.registrar({ id: 'sensor-8' }, caido));
  assert.equal(antes.mediciones.length, 1);      // y no hay ningún registro de la alerta pendiente
});

test('después: medición y alerta pendiente quedan guardadas juntas', () => {
  despues.registrar({ id: 'sensor-8' }, 'alerta-8', { mismaTransaccion: true });
  assert.deepEqual(despues.salida.at(-1), { eventoId: 'alerta-8', documentoId: 'sensor-8', estado: 'pendiente' });
});

test('después: un envío fallido se reintenta hasta entregarse', () => {
  despues.publicarPendientes(caido);
  assert.equal(despues.salida.at(-1).estado, 'pendiente');
  const enviados = [];
  despues.publicarPendientes(m => enviados.push(m.eventoId));
  assert.deepEqual([enviados, despues.salida.at(-1).estado], [['alerta-8'], 'entregado']);
});

test('después: rechaza escribir sin la garantía de transacción única', () => {
  assert.throws(() => despues.registrar({ id: 'sensor-9' }, 'alerta-9', { mismaTransaccion: false }), /OUTBOX_NOT_ATOMIC/);
});
