// Reparación verificable: el «antes» muestra el problema y el «después» lo resuelve.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as antes from './antes.mjs';
import * as despues from './despues.mjs';

test('antes: el arreglo a mano añade algo que la fuente no tiene', () => {
  antes.arreglarAMano('c');                          // la fuente es ['a', 'b']
  assert.deepEqual(antes.indice, ['a', 'c']);        // sigue faltando 'b' y sobra 'c'
});

test('después: repara lo que falta y comprueba la equivalencia', () => {
  const r = despues.reparar(['a', 'b'], ['a']);
  assert.deepEqual([r.reparados, r.equivalente, r.indice], [['b'], true, ['a', 'b']]);
});

test('después: si no hay diferencia, no inventa una reparación', () => {
  assert.throws(() => despues.reparar(['a', 'b'], ['a', 'b']), /NO_DIFFERENCE/);
});

test('después: también detecta y retira lo que sobra', () => {
  assert.deepEqual(despues.reparar(['a', 'b'], ['a', 'c']).retirados, ['c']);
});
