// Abstención con evidencia: el «antes» muestra el problema y el «después» lo resuelve.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as antes from './antes.mjs';
import * as despues from './despues.mjs';

const candidatos = ['tangara', 'mielero'];

test('antes: con una foto borrosa responde igual, con aparente seguridad', () => {
  assert.equal(antes.identificar({ confianza: 0.41, candidatos }).especie, 'tangara');
});

test('después: responde cuando la confianza alcanza el mínimo', () => {
  assert.deepEqual(despues.identificar({ confianza: 0.91, minimo: 0.78, candidatos }), { estado: 'respuesta', especie: 'tangara', confianza: 0.91 });
});

test('después: se abstiene con causa cuando no alcanza', () => {
  assert.deepEqual(despues.identificar({ confianza: 0.41, minimo: 0.78, candidatos }), { estado: 'abstencion', causa: 'EVIDENCIA_INSUFICIENTE' });
});

test('después: un umbral inválido es un error de configuración, no una respuesta', () => {
  assert.throws(() => despues.identificar({ confianza: 0.91, minimo: 0, candidatos }), /THRESHOLD_INVALID/);
});
