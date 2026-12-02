// Catálogo versionado: el «antes» muestra el problema y el «después» lo resuelve.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as antes from './antes.mjs';
import * as despues from './despues.mjs';

test('antes: no se puede saber qué significaba un código en 2019 y lo desconocido se vuelve «otro»', () => {
  assert.equal(antes.describir('AV-03'), 'ave migratoria');   // ¿la de hoy o la de 2019?
  assert.equal(antes.describir('AV-99'), 'otro');             // error de captura escondido
});

test('después: traduce un código con la versión indicada', () => {
  assert.deepEqual(despues.describir('AV-03', '2024.2'), { clave: 'AV-03', significado: 'ave residente', version: '2024.2' });
});

test('después: un estudio de 2019 conserva el significado de 2019', () => {
  assert.equal(despues.describir('AV-03', '2019.1').significado, 'ave migratoria');
});

test('después: un código desconocido se rechaza en lugar de adivinarse', () => {
  assert.throws(() => despues.describir('AV-99', '2024.2'), /CATALOG_VALUE_UNKNOWN/);
  assert.throws(() => despues.describir('AV-03', '2030.1'), /CATALOG_VERSION_UNKNOWN/);
});
