// Conjunto de datos reproducible: el «antes» muestra el problema y el «después» lo resuelve.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as antes from './antes.mjs';
import * as despues from './despues.mjs';

const filas = Array.from({ length: 200 }, (_, i) => `obs-${i}`);

test('antes: el resultado no guarda nada que permita repetir la muestra', () => {
  assert.deepEqual(Object.keys(antes.prepararEstudio(filas)), ['filas']);   // ni corte, ni semilla, ni fuentes
});

test('después: registra fuentes ordenadas, corte, semilla y transformación', () => {
  const c = despues.definirConjunto({ fuentes: ['obs-b', 'obs-a'], corte: '2026-07-31T23:59:59Z', semilla: 420, transformacion: 'aves-v5' });
  assert.deepEqual([c.autoridadEscritura, c.manifiesto.fuentes, c.manifiesto.semilla], [false, ['obs-a', 'obs-b'], 420]);
});

test('después: rechaza un corte imposible', () => {
  assert.throws(() => despues.definirConjunto({ fuentes: ['obs-a'], corte: 'fecha-imposible', semilla: 420, transformacion: 'aves-v5' }), /CUT_INVALID/);
});

test('después: con la misma semilla, la muestra es idéntica', () => {
  assert.deepEqual(despues.muestrear(filas, 420, 0.5), despues.muestrear(filas, 420, 0.5));
  assert.notDeepEqual(despues.muestrear(filas, 420, 0.5), despues.muestrear(filas, 421, 0.5));
});
