// Frontera lectura—escritura: el «antes» muestra el problema y el «después» lo resuelve.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as antes from './antes.mjs';
import * as despues from './despues.mjs';

test('antes: editar el resumen lo separa de las muestras', () => {
  antes.editarResumen({ calidad: 'buena' });
  assert.notEqual(antes.resumen.calidad, antes.muestras[0].calidad);
});

test('después: el resumen se puede leer y declara que no es autoridad', () => {
  assert.deepEqual(despues.usarResumen({ operacion: 'leer', resumen: { calidad: 'buena' } }), { resumen: { calidad: 'buena' }, autoridadEscritura: false });
});

test('después: escribir en el resumen se rechaza', () => {
  assert.throws(() => despues.usarResumen({ operacion: 'escribir', resumen: { calidad: 'buena' } }), /DERIVED_WRITE_FORBIDDEN/);
});

test('después: la copia compensa con muchas lecturas y no con muchas escrituras', () => {
  assert.equal(despues.compensa({ Q: 5000, W: 20, ahorroLectura: 3, costoEscritura: 40 }), true);
  assert.equal(despues.compensa({ Q: 50, W: 400, ahorroLectura: 3, costoEscritura: 40 }), false);
  assert.throws(() => despues.compensa({ Q: -1, W: 1, ahorroLectura: 1, costoEscritura: 1 }), /MEASUREMENTS_INVALID/);
});
