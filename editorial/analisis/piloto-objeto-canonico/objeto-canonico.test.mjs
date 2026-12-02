// Pruebas del piloto: el «antes» muestra el problema y el «después» lo resuelve.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as antes from './antes.mjs';
import * as despues from './despues.mjs';

test('antes: dos pantallas terminan con conteos distintos del mismo hecho', () => {
  antes.registrarDesdeCampo('obs-001', 3);
  antes.corregirDesdeResumen('obs-001', 4);
  const { campo, resumen } = antes.leer('obs-001');
  assert.notEqual(campo, resumen);           // ¿cuál manda? nadie lo sabe
});

test('después: una sola copia con revisión que sube en cada cambio', () => {
  despues.guardar({ id: 'obs-010', ambito: 'reserva-sur', cantidad: 3, revisionEsperada: 0 });
  const corregido = despues.guardar({ id: 'obs-010', ambito: 'reserva-sur', cantidad: 4, revisionEsperada: 1 });
  assert.equal(corregido.revision, 2);
  assert.equal(despues.leer('reserva-sur', 'obs-010').cantidad, 4);
});

test('después: rechaza un cambio basado en una revisión vieja', () => {
  despues.guardar({ id: 'obs-020', ambito: 'reserva-sur', cantidad: 3, revisionEsperada: 0 });
  assert.throws(
    () => despues.guardar({ id: 'obs-020', ambito: 'reserva-sur', cantidad: 5, revisionEsperada: 0 }),
    /REVISION_OBSOLETA/
  );
});

test('después: rechaza cantidad cero y registro sin identidad', () => {
  assert.throws(() => despues.guardar({ id: 'obs-030', ambito: 'reserva-sur', cantidad: 0, revisionEsperada: 0 }), /CANTIDAD_INVALIDA/);
  assert.throws(() => despues.guardar({ id: '', ambito: 'reserva-sur', cantidad: 3, revisionEsperada: 0 }), /IDENTIDAD_REQUERIDA/);
});

test('después: la misma id en otra reserva es otro registro', () => {
  despues.guardar({ id: 'obs-040', ambito: 'reserva-sur', cantidad: 3, revisionEsperada: 0 });
  assert.equal(despues.leer('reserva-norte', 'obs-040'), undefined);
});
