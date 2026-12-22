// Prueba. ENG-028: con dos instancias y un almacén compartido, leer y después escribir
// sobrevende; la operación condicional no. Un cambio sin conexión se reenvía con su revisión
// base y su clave idempotente, y la reconexión detecta el conflicto.
import test from 'node:test';
import assert from 'node:assert/strict';
import { crearAlmacenCompartido, retenerLeyendoYEscribiendo, retenerCupo, crearServidorDocumentos } from '../concurrencia.mjs';

async function salidaConCupo(libres) {
  const almacen = crearAlmacenCompartido();
  await almacen.escribir('salida:colibries-06h', { libres, revision: 1 });
  return almacen;
}

test('caso adverso: leer y después escribir sobrevende con dos instancias', async () => {
  const almacen = await salidaConCupo(1);
  const r = await Promise.allSettled([
    retenerLeyendoYEscribiendo(almacen, { salidaId: 'colibries-06h', personas: 1 }),
    retenerLeyendoYEscribiendo(almacen, { salidaId: 'colibries-06h', personas: 1 }),
  ]);
  // Las dos «instancias» vieron un cupo libre: se vendieron dos plazas de una.
  assert.deepEqual(r.map(x => x.status), ['fulfilled', 'fulfilled']);
});

test('la operación condicional no sobrevende', async () => {
  const almacen = await salidaConCupo(1);
  const r = await Promise.allSettled([
    retenerCupo(almacen, { id: 'h-1', salidaId: 'colibries-06h', personas: 1 }),
    retenerCupo(almacen, { id: 'h-2', salidaId: 'colibries-06h', personas: 1 }),
  ]);
  assert.deepEqual(r.map(x => x.status).sort(), ['fulfilled', 'rejected']);
  assert.equal(r.find(x => x.status === 'rejected').reason.code, 'HOLD_NO_CAPACITY');
  assert.equal((await almacen.leer('salida:colibries-06h')).libres, 0);
});

test('diez retenciones simultáneas sobre cinco cupos dejan exactamente cinco', async () => {
  const almacen = await salidaConCupo(5);
  const r = await Promise.allSettled(Array.from({ length: 10 }, (_, i) => retenerCupo(almacen, { id: `h-${i}`, salidaId: 'colibries-06h', personas: 1 })));
  assert.equal(r.filter(x => x.status === 'fulfilled').length, 5);
  assert.equal((await almacen.leer('salida:colibries-06h')).libres, 0);
});

test('la misma retención repetida a la vez no descuenta dos veces', async () => {
  const almacen = await salidaConCupo(3);
  const pedido = { id: 'h-7', salidaId: 'colibries-06h', personas: 2 };
  const r = await Promise.all([retenerCupo(almacen, pedido), retenerCupo(almacen, pedido)]);
  assert.deepEqual(r.map(x => x.repetido).sort(), [false, true]);
  assert.equal((await almacen.leer('salida:colibries-06h')).libres, 1);
  await assert.rejects(retenerCupo(almacen, { ...pedido, personas: 1 }), e => e.code === 'HOLD_ID_CONFLICT');
});

test('la reconexión detecta el conflicto y un reenvío no es conflicto', async () => {
  const almacen = crearAlmacenCompartido();
  const servidor = crearServidorDocumentos(almacen);
  await servidor.aplicar({ id: 'obs-1', revisionBase: 0, cambios: { cantidad: 3 }, claveIdempotencia: 'k-0' });
  // Otra persona cambia el registro mientras la guía estaba sin conexión.
  await servidor.aplicar({ id: 'obs-1', revisionBase: 1, cambios: { cantidad: 4 }, claveIdempotencia: 'k-otra' });
  await assert.rejects(servidor.aplicar({ id: 'obs-1', revisionBase: 1, cambios: { cantidad: 9 }, claveIdempotencia: 'k-guia' }),
    e => e.code === 'STALE_REVISION' && e.actual === 2);
  // El reenvío de un cambio ya aplicado, incluso simultáneo, devuelve el mismo resultado.
  const [a, b] = await Promise.all([1, 2].map(() => servidor.aplicar({ id: 'obs-1', revisionBase: 2, cambios: { cantidad: 5 }, claveIdempotencia: 'k-red' })));
  assert.deepEqual([a.revision, b.revision], [3, 3]);
  assert.deepEqual([a.repetido, b.repetido].sort(), [false, true]);
  await assert.rejects(servidor.aplicar({ id: 'obs-1', revisionBase: 3, cambios: {} }), e => e.code === 'IDEMPOTENCY_KEY_REQUIRED');
});
