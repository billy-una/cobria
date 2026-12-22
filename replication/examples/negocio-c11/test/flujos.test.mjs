// Prueba. ENG-031, lógica de negocio: saltar, repetir y concurrencia en cada transición,
// precio del servidor y cupón de un uso bajo carreras.
import test from 'node:test';
import assert from 'node:assert/strict';
import { declararFlujo, revisarCobertura, crearMaquina, cotizar, crearCupones } from '../flujos.mjs';

const reserva = declararFlujo({ nombre: 'reserva', inicial: 'carrito', transiciones: [
  { accion: 'cotizar', de: 'carrito', a: 'cotizada' },
  { accion: 'pagar', de: 'cotizada', a: 'pagada' },
  { accion: 'confirmar', de: 'pagada', a: 'confirmada' },
] });

test('una transición sin sus casos negativos se señala', () => {
  const faltan = revisarCobertura(reserva, { cotizar: ['saltar', 'repetir', 'concurrencia'], pagar: ['saltar', 'repetir', 'concurrencia'], confirmar: ['saltar'] });
  assert.deepEqual(faltan, [{ accion: 'confirmar', faltan: ['repetir', 'concurrencia'] }]);
  // Las pruebas de este archivo cubren las tres transiciones.
  assert.deepEqual(revisarCobertura(reserva, Object.fromEntries(['cotizar', 'pagar', 'confirmar'].map(a => [a, ['saltar', 'repetir', 'concurrencia']]))), []);
});

test('saltar y repetir pasos: confirmar sin pagar falla y pagar dos veces no cobra dos veces', async () => {
  const m = crearMaquina(reserva); m.crear('r1');
  await assert.rejects(m.aplicar('r1', 'confirmar', { clave: 'k0' }), { code: 'FLOW_STEP_SKIPPED' });
  await assert.rejects(m.aplicar('r1', 'pagar', { clave: 'k0' }), { code: 'FLOW_STEP_SKIPPED' });
  await m.aplicar('r1', 'cotizar', { clave: 'k1' });
  let cobros = 0;
  const pagar = clave => m.aplicar('r1', 'pagar', { clave, efecto: () => { cobros++; return {}; } });
  await pagar('k2');
  assert.equal((await pagar('k2')).repetida, true);
  await assert.rejects(pagar('k3'), { code: 'FLOW_STEP_REPEATED' });
  assert.equal(cobros, 1);
  await assert.rejects(m.aplicar('r1', 'cotizar', { clave: 'k4' }), { code: 'FLOW_STEP_SKIPPED' });
});

test('concurrencia: dos confirmaciones simultáneas, una gana', async () => {
  for (const accion of ['cotizar', 'pagar', 'confirmar']) {
    const m = crearMaquina(reserva); m.crear('r');
    for (const previa of ['cotizar', 'pagar', 'confirmar'].slice(0, ['cotizar', 'pagar', 'confirmar'].indexOf(accion))) await m.aplicar('r', previa, { clave: previa });
    const r = await Promise.allSettled([m.aplicar('r', accion, { clave: 'a' }), m.aplicar('r', accion, { clave: 'b' })]);
    assert.deepEqual(r.map(x => x.status).sort(), ['fulfilled', 'rejected']);
    assert.equal(r.find(x => x.status === 'rejected').reason.code, 'STALE_REVISION');
    assert.equal(m.leer('r').historia.length, ['cotizar', 'pagar', 'confirmar'].indexOf(accion) + 1);
  }
});

test('el precio lo pone el servidor: lo que manda el cliente se ignora', () => {
  const catalogo = { 'visita-guiada': { precio: 1_500_000, maximo: 12 } };
  const c = cotizar(catalogo, [{ producto: 'visita-guiada', cantidad: 2, precio: 1, total: 2 }]);
  assert.equal(c.total, 3_000_000);
  assert.deepEqual(c.ignorados, ['visita-guiada.precio', 'visita-guiada.total']);
  for (const cantidad of [-1, 0, 1.5, 13]) assert.throws(() => cotizar(catalogo, [{ producto: 'visita-guiada', cantidad }]), { code: 'FLOW_QUANTITY_INVALID' });
});

test('caso adverso: el mismo cupón en diez pestañas a la vez se canjea una vez', async () => {
  const cupones = crearCupones({ BIENVENIDA: { descuento: 10, usosMaximos: 100 }, ULTIMO: { descuento: 50, usosMaximos: 1 } });
  const diez = await Promise.allSettled(Array.from({ length: 10 }, () => cupones.canjear('BIENVENIDA', 'ana')));
  assert.equal(diez.filter(r => r.status === 'fulfilled').length, 1);
  assert.ok(diez.filter(r => r.status === 'rejected').every(r => r.reason.code === 'COUPON_ALREADY_USED'));
  const varios = await Promise.allSettled(['ana', 'beto', 'carla'].map(p => cupones.canjear('ULTIMO', p)));
  assert.equal(varios.filter(r => r.status === 'fulfilled').length, 1);
  assert.equal(cupones.usados('ULTIMO'), 1);
});
