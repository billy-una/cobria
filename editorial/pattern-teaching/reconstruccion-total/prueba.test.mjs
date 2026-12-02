// Reconstrucción total: el «antes» muestra el problema y el «después» lo resuelve.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as antes from './antes.mjs';
import * as despues from './despues.mjs';

test('antes: un dato inválido deja roto el mapa que ya estaba publicado', () => {
  antes.reconstruir([{ cantidad: 2 }, { cantidad: -4 }], 'v3');
  assert.deepEqual(antes.mapa, { version: 'v3', total: -2 });   // el público ve un total imposible
});

test('después: calcula una candidata sin tocar la versión activa', () => {
  assert.deepEqual(despues.construirCandidata([{ cantidad: 2 }, { cantidad: 3 }], 'v3'),
    { estado: 'candidata-calculada', version: 'v3', total: 5, fuentes: 2, equivalenciaVerificada: false });
});

test('después: rechaza fuentes inválidas', () => {
  assert.throws(() => despues.construirCandidata([{ cantidad: 2 }, { cantidad: -4 }], 'v3'), /REBUILD_INVALID/);
});

test('después: solo una candidata verificada queda lista para publicarse', () => {
  const candidata = despues.construirCandidata([{ cantidad: 2 }, { cantidad: 3 }], 'v3');
  assert.equal(despues.verificar(candidata, 5).equivalenciaVerificada, true);
  assert.throws(() => despues.verificar(candidata, 6), /REBUILD_MISMATCH/);
});
