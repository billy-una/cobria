// Identidad documental estable: el «antes» muestra el problema y el «después» lo resuelve.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as antes from './antes.mjs';
import * as despues from './despues.mjs';

test('antes: mover la cámara le cambia la identidad y deja huérfanas sus fotos', () => {
  const id = antes.instalar('sendero-sur', 'TX-2');
  const fotos = [{ foto: 'f-001', camara: id }];
  const nuevoId = antes.mover(id, 'sendero-norte');
  assert.notEqual(nuevoId, id);
  assert.equal(antes.buscar(fotos[0].camara), undefined);   // la foto ya no encuentra su cámara
});

test('después: la cámara conserva su identidad al moverse', () => {
  const id = despues.instalar('reserva-sur', 'sendero-sur');
  assert.deepEqual(despues.mover('reserva-sur', id, 'sendero-norte'), { camaraId: id, ubicacion: 'sendero-norte', identidadCambio: false });
  assert.deepEqual(despues.buscar('reserva-sur', id).historial, ['sendero-sur', 'sendero-norte']);
});

test('después: mover al mismo lugar no es un cambio y se rechaza', () => {
  const id = despues.instalar('reserva-sur', 'sendero-norte');
  assert.throws(() => despues.mover('reserva-sur', id, 'sendero-norte'), /NO_IDENTITY_CHANGE/);
});

test('después: la identidad pertenece a su ámbito', () => {
  const id = despues.instalar('reserva-sur', 'sendero-sur');
  assert.throws(() => despues.mover('reserva-norte', id, 'mirador'), /CAMERA_UNKNOWN/);
});
