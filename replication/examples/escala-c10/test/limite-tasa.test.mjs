// Prueba. ENG-010: el límite compartido vale para todas las instancias, separa personas
// que comparten IP y exige actor y ámbito.
import test from 'node:test';
import assert from 'node:assert/strict';
import { crearAlmacenMemoria, crearLimitador } from '../limite-tasa.mjs';

const reloj = () => 1_000;
const pedir = (limitador, n, quien) => Promise.all(Array.from({ length: n }, () => limitador.comprobar(quien)));

test('dos instancias que comparten almacén aplican un solo límite', async () => {
  const almacen = crearAlmacenMemoria();
  const a = crearLimitador({ almacen, maximo: 5, ventanaMs: 60_000, reloj });
  const b = crearLimitador({ almacen, maximo: 5, ventanaMs: 60_000, reloj });
  const quien = { actorId: 'g-1', ambito: 'reserva-sur' };
  const r = [...await pedir(a, 3, quien), ...await pedir(b, 3, quien)];
  assert.equal(r.filter(x => x.permitido).length, 5);
  assert.equal(r.at(-1).reintentarEnMs, 59_000);
});

test('caso adverso: con un almacén por instancia el límite se multiplica', async () => {
  const a = crearLimitador({ almacen: crearAlmacenMemoria(), maximo: 5, ventanaMs: 60_000, reloj });
  const b = crearLimitador({ almacen: crearAlmacenMemoria(), maximo: 5, ventanaMs: 60_000, reloj });
  const quien = { actorId: 'g-1', ambito: 'reserva-sur' };
  const r = [...await pedir(a, 5, quien), ...await pedir(b, 5, quien)];
  assert.equal(r.filter(x => x.permitido).length, 10);
});

test('dos guardaparques de la misma oficina no se bloquean entre sí', async () => {
  const l = crearLimitador({ almacen: crearAlmacenMemoria(), maximo: 2, ventanaMs: 60_000, reloj });
  await pedir(l, 2, { actorId: 'g-1', ambito: 'reserva-sur' });
  assert.equal((await l.comprobar({ actorId: 'g-1', ambito: 'reserva-sur' })).permitido, false);
  assert.equal((await l.comprobar({ actorId: 'g-2', ambito: 'reserva-sur' })).permitido, true);
});

test('la ventana siguiente vuelve a permitir', async () => {
  let ahora = 0;
  const l = crearLimitador({ almacen: crearAlmacenMemoria(), maximo: 1, ventanaMs: 1_000, reloj: () => ahora });
  const quien = { actorId: 'g-1', ambito: 'r' };
  assert.equal((await l.comprobar(quien)).permitido, true);
  assert.equal((await l.comprobar(quien)).permitido, false);
  ahora = 1_000;
  assert.equal((await l.comprobar(quien)).permitido, true);
});

test('sin actor o ámbito, o sin almacén, se rechaza', async () => {
  const l = crearLimitador({ almacen: crearAlmacenMemoria(), maximo: 1, ventanaMs: 1_000 });
  await assert.rejects(l.comprobar({ ambito: 'r' }), { code: 'RATE_IDENTITY_REQUIRED' });
  await assert.rejects(l.comprobar({ actorId: 'g' }), { code: 'RATE_IDENTITY_REQUIRED' });
  assert.throws(() => crearLimitador({ maximo: 1, ventanaMs: 1 }), { code: 'RATE_STORE_REQUIRED' });
  assert.throws(() => crearLimitador({ almacen: crearAlmacenMemoria(), maximo: 0, ventanaMs: 1 }), { code: 'RATE_CONFIG_INVALID' });
});
