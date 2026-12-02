// Retiro de proyección: el «antes» muestra el problema y el «después» lo resuelve.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as antes from './antes.mjs';
import * as despues from './despues.mjs';

test('antes: se borra un mapa que todavía tenía un consumidor', () => {
  const consumidoresAntes = antes.derivados.get('mapa-2019').consumidores;
  antes.borrar('mapa-2019');
  assert.deepEqual([consumidoresAntes, antes.derivados.has('mapa-2019')], [1, false]);
});

test('después: sin consumidores y con fuente, se propone el retiro', () => {
  assert.deepEqual(despues.proponerRetiro({ consumidores: 0, fuenteDisponible: true }), { estado: 'retiro-propuesto', persistido: false });
});

test('después: con un consumidor, no se retira', () => {
  assert.throws(() => despues.proponerRetiro({ consumidores: 1, fuenteDisponible: true }), /PROJECTION_IN_USE/);
});

test('después: el retiro avanza por fases y no se salta pasos', () => {
  assert.equal(despues.siguienteFase('retiro-propuesto'), 'escritores-detenidos');
  assert.equal(despues.siguienteFase('ventana-observada'), 'retirada');
  assert.throws(() => despues.siguienteFase('retirada'), /PHASE_INVALID/);
});
