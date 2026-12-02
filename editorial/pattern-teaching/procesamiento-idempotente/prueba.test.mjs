// Procesamiento idempotente: el «antes» muestra el problema y el «después» lo resuelve.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as antes from './antes.mjs';
import * as despues from './despues.mjs';

test('antes: el reenvío del sensor duplica la lectura', () => {
  antes.recibir('sensor-17:8842', { humedad: 86 });
  antes.recibir('sensor-17:8842', { humedad: 86 });
  assert.equal(antes.lecturas.length, 2);
});

test('después: la primera entrega se aplica', () => {
  assert.deepEqual(despues.recibir('sensor-17:8842', { humedad: 86 }), { aplicado: true, repetido: false });
});

test('después: el reenvío idéntico no repite el efecto', () => {
  despues.recibir('sensor-17:9000', { humedad: 70 });
  assert.deepEqual(despues.recibir('sensor-17:9000', { humedad: 70 }), { aplicado: false, repetido: true });
  assert.equal(despues.lecturas.filter(l => l.eventoId === 'sensor-17:9000').length, 1);
});

test('después: el mismo id con otro contenido es un conflicto', () => {
  despues.recibir('sensor-17:9100', { humedad: 40 });
  assert.throws(() => despues.recibir('sensor-17:9100', { humedad: 86 }), /IDEMPOTENCY_CONFLICT/);
});
