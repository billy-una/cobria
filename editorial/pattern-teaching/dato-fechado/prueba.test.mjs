// Dato fechado: el «antes» muestra el problema y el «después» lo resuelve.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as antes from './antes.mjs';
import * as despues from './despues.mjs';

test('antes: la corrección tardía borra lo que se sabía y confunde las fechas', () => {
  antes.registrar('rio-claro', 180, '2026-08-24T06:16:00Z');   // llegó a las 06:16
  antes.registrar('rio-claro', 210, '2026-08-24T07:00:00Z');   // corrección de la MISMA medición
  const lectura = antes.leer('rio-claro');
  assert.equal(lectura.nivelCm, 210);                           // el 180 ya no existe
  assert.equal(lectura.fecha, '2026-08-24T07:00:00Z');          // parece una medición de las 07:00
});

test('después: conserva la procedencia y las dos fechas', () => {
  const l = despues.registrar({ estacion: 'rio-azul', nivelCm: 180, observadoEn: '2026-08-24T06:15:00Z', conocidoEn: '2026-08-24T06:16:00Z', procedencia: 'sensor-17' });
  assert.deepEqual([l.procedencia, l.observadoEn, l.conocidoEn], ['sensor-17', '2026-08-24T06:15:00Z', '2026-08-24T06:16:00Z']);
});

test('después: rechaza saber algo antes de que ocurriera', () => {
  assert.throws(() => despues.registrar({ estacion: 'rio-azul', nivelCm: 180, observadoEn: '2026-08-24T06:17:00Z', conocidoEn: '2026-08-24T06:16:00Z', procedencia: 'sensor-17' }), /TIME_ORDER_INVALID/);
});

test('después: responde qué se sabía antes y después de la corrección', () => {
  const base = { estacion: 'rio-verde', observadoEn: '2026-08-24T06:15:00Z', procedencia: 'sensor-17' };
  despues.registrar({ ...base, nivelCm: 180, conocidoEn: '2026-08-24T06:16:00Z' });
  despues.registrar({ ...base, nivelCm: 210, conocidoEn: '2026-08-24T07:00:00Z' });
  assert.equal(despues.segunLoSabido('rio-verde', base.observadoEn, '2026-08-24T06:30:00Z').nivelCm, 180);
  assert.equal(despues.segunLoSabido('rio-verde', base.observadoEn, '2026-08-24T07:30:00Z').nivelCm, 210);
  assert.equal(despues.segunLoSabido('rio-verde', base.observadoEn, '2026-08-24T06:00:00Z'), undefined);
});
