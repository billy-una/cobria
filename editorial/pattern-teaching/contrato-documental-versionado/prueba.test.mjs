// Contrato documental versionado: el «antes» muestra el problema y el «después» lo resuelve.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as antes from './antes.mjs';
import * as despues from './despues.mjs';

test('antes: un documento del formato anterior pierde la especie sin avisar', () => {
  assert.deepEqual(antes.leerObservacion({ codigoEspecie: 'AV-12' }), { especie: undefined });
});

test('después: migra un documento v1 al contrato actual', () => {
  assert.deepEqual(despues.leer({ versionEsquema: 1, codigoEspecie: 'AV-12' }), { versionEsquema: 2, especieCodigo: 'AV-12' });
});

test('después: rechaza una versión que este lector no conoce', () => {
  assert.throws(() => despues.leer({ versionEsquema: 3, especieCodigo: 'AV-12' }), /SCHEMA_VERSION_UNSUPPORTED/);
});

test('después: rechaza un documento que no declara versión', () => {
  assert.throws(() => despues.leer({ codigoEspecie: 'AV-12' }), /SCHEMA_VERSION_REQUIRED/);
});

test('después: migrar dos veces da lo mismo que migrar una', () => {
  const una = despues.leer({ versionEsquema: 1, codigoEspecie: 'AV-12' });
  assert.deepEqual(despues.leer(una), una);
});
