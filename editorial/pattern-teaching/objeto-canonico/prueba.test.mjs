// Objeto canónico: el «antes» muestra el problema y el «después» lo resuelve.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as antes from './antes.mjs';
import * as despues from './despues.mjs';

test('antes: dos pantallas terminan con especies distintas para el mismo árbol', () => {
  antes.editarEnCampo('roble-42', 'roble');
  antes.editarEnOficina('roble-42', 'encino');
  const { campo, oficina } = antes.leer('roble-42');
  assert.notEqual(campo, oficina);              // ¿cuál manda? nadie lo sabe
});

test('después: el primer guardado crea el expediente canónico en revisión 1', () => {
  const creado = despues.guardar({ id: 'roble-42', ambito: 'reserva-sur', especie: 'roble', revisionEsperada: 0 });
  assert.deepEqual([creado.autoridad, creado.id, creado.revision], ['canonica', 'roble-42', 1]);
  assert.equal(despues.leer('reserva-sur', 'roble-42').especie, 'roble');
});

test('después: rechaza un cambio basado en una revisión vieja', () => {
  despues.guardar({ id: 'roble-50', ambito: 'reserva-sur', especie: 'roble', revisionEsperada: 0 });
  despues.guardar({ id: 'roble-50', ambito: 'reserva-sur', especie: 'encino', revisionEsperada: 1 });
  assert.throws(() => despues.guardar({ id: 'roble-50', ambito: 'reserva-sur', especie: 'roble', revisionEsperada: 1 }), /STALE_REVISION/);
});

test('después: rechaza un expediente sin identidad', () => {
  assert.throws(() => despues.guardar({ id: '', ambito: 'reserva-sur', especie: 'roble', revisionEsperada: 0 }), /ID_REQUIRED/);
});

test('después: la misma id en otra reserva es otro expediente', () => {
  despues.guardar({ id: 'roble-60', ambito: 'reserva-sur', especie: 'roble', revisionEsperada: 0 });
  assert.equal(despues.leer('reserva-norte', 'roble-60'), undefined);
});
