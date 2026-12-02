// Validación en frontera: el «antes» muestra el problema y el «después» lo resuelve.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as antes from './antes.mjs';
import * as despues from './despues.mjs';

test('antes: un dato imposible entra y cada lector lo trata distinto', () => {
  antes.recibir({ latitud: 8.79, longitud: -82.96, especie: 'TUCAN-PICO-IRIS' });
  antes.recibir({ latitud: 100, longitud: -82.96, especie: 'tucan' });
  assert.deepEqual(antes.especiesParaMapa(), ['tucan-pico-iris']);
  assert.deepEqual(antes.especiesParaInforme(), ['TUCAN-PICO-IRIS', 'tucan']);   // dos respuestas distintas
});

test('después: acepta y normaliza un avistamiento válido', () => {
  assert.deepEqual(despues.recibir({ latitud: 8.79, longitud: -82.96, especie: ' TUCAN-PICO-IRIS ' }),
    { latitud: 8.79, longitud: -82.96, especie: 'tucan-pico-iris', validada: true });
});

test('después: rechaza coordenadas imposibles sin guardar nada', () => {
  const previo = despues.cantidadGuardada();
  assert.throws(() => despues.recibir({ latitud: 100, longitud: -82.96, especie: 'tucan' }), /COORDINATES_INVALID/);
  assert.equal(despues.cantidadGuardada(), previo);
});

test('después: informa todos los motivos del rechazo', () => {
  assert.throws(() => despues.recibir({ latitud: Number.NaN, longitud: -82.96, especie: '' }),
    error => { assert.deepEqual(error.errores, ['COORDINATES_INVALID', 'SPECIES_REQUIRED']); return true; });
});
