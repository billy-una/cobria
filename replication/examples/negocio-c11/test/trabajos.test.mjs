// Prueba. ENG-019: leases que vencen, trabajos repetidos que escriben una vez, reservas
// temporales sin sobreventa, pasadas acotadas y «hoy» según la zona horaria.
import test from 'node:test';
import assert from 'node:assert/strict';
import { crearCola, crearCupos, ejecutarPasada, hoyEn, inicioDelDia, nochesEntre } from '../trabajos.mjs';

const codigo = code => e => e.code === code;
const relojDe = (inicio = 0) => { let t = inicio; const r = () => t; r.avanzar = ms => { t += ms; }; return r; };

test('un trabajo entregado dos veces escribe una sola vez', () => {
  const reloj = relojDe(), cola = crearCola({ reloj });
  assert.equal(cola.encolar({ id: 'foto-7', tipo: 'miniatura' }).repetido, false);
  assert.equal(cola.encolar({ id: 'foto-7', tipo: 'miniatura' }).repetido, true);
  const t = cola.reclamar('w-1');
  assert.equal(cola.reclamar('w-2'), null);
  cola.completar(t.id, t.token, 'ok');
  assert.equal(cola.completar(t.id, t.token, 'ok').repetido, true);
  assert.equal(cola.resultados().length, 1);
});

test('caso adverso: el trabajador que perdió el lease no puede escribir', () => {
  const reloj = relojDe(), cola = crearCola({ reloj, duracionLeaseMs: 30_000 });
  cola.encolar({ id: 'foto-8', tipo: 'miniatura' });
  const lento = cola.reclamar('w-1');
  reloj.avanzar(31_000);
  const rapido = cola.reclamar('w-2');
  assert.equal(rapido.id, 'foto-8');
  assert.throws(() => cola.completar(lento.id, lento.token, 'tarde'), codigo('LEASE_LOST'));
  assert.throws(() => cola.renovar(lento.id, lento.token), codigo('LEASE_LOST'));
  cola.completar(rapido.id, rapido.token, 'a tiempo');
  assert.deepEqual(cola.resultados(), [{ id: 'foto-8', resultado: 'a tiempo' }]);
});

test('los fallos esperan cada vez más y terminan en muertos; el monitor lo avisa', () => {
  const reloj = relojDe(), cola = crearCola({ reloj, maxIntentos: 3, esperaBaseMs: 1_000 });
  cola.encolar({ id: 'correo-1', tipo: 'correo' });
  let t = cola.reclamar('w');
  assert.equal(cola.fallar(t.id, t.token, 'sin red').disponibleEn, 1_000);
  assert.equal(cola.reclamar('w'), null);
  reloj.avanzar(1_000); t = cola.reclamar('w');
  assert.equal(cola.fallar(t.id, t.token, 'sin red').disponibleEn, 3_000);
  reloj.avanzar(2_000); t = cola.reclamar('w');
  assert.equal(cola.fallar(t.id, t.token, 'sin red').estado, 'muerto');
  cola.encolar({ id: 'correo-2', tipo: 'correo' });
  reloj.avanzar(120_000);
  assert.deepEqual(cola.atraso({ maxEsperaMs: 60_000 }).alertas.map(a => a.code), ['QUEUE_BACKLOG', 'QUEUE_DEAD_LETTER']);
});

test('las retenciones vencen y nunca se vende más cupo del que hay', () => {
  const reloj = relojDe(), cupos = crearCupos({ reloj, salidas: { 'colibries-06h': 10 } });
  cupos.retener({ id: 'r-1', salidaId: 'colibries-06h', personas: 6, minutos: 10 });
  assert.equal(cupos.retener({ id: 'r-1', salidaId: 'colibries-06h', personas: 6, minutos: 10 }).repetido, true);
  assert.throws(() => cupos.retener({ id: 'r-2', salidaId: 'colibries-06h', personas: 5, minutos: 10 }), codigo('HOLD_NO_CAPACITY'));
  reloj.avanzar(11 * 60_000);
  assert.equal(cupos.disponibles('colibries-06h'), 10);
  assert.throws(() => cupos.confirmar('r-1'), codigo('HOLD_EXPIRED'));
  cupos.retener({ id: 'r-2', salidaId: 'colibries-06h', personas: 5, minutos: 10 });
  cupos.confirmar('r-2');
  assert.equal(cupos.disponibles('colibries-06h'), 5);
});

test('la pasada libera por páginas, sin duplicar eventos, y un error no parece «sin trabajo»', () => {
  const reloj = relojDe(), cupos = crearCupos({ reloj, salidas: { s: 100 } });
  for (let i = 1; i <= 5; i++) cupos.retener({ id: `r-${i}`, salidaId: 's', personas: 1, minutos: i });
  reloj.avanzar(4 * 60_000);
  assert.deepEqual(cupos.liberarVencidas({ limite: 3 }), { liberadas: ['r-1', 'r-2', 'r-3'], leidas: 3, quedan: 1 });
  assert.deepEqual(cupos.liberarVencidas({ limite: 3 }), { liberadas: ['r-4'], leidas: 1, quedan: 0 });
  assert.deepEqual(cupos.liberarVencidas({ limite: 3 }), { liberadas: [], leidas: 0, quedan: 0 });
  assert.equal(cupos.eventos().length, 4);
  const fallida = ejecutarPasada('liberar', () => { throw Object.assign(new Error('403'), { code: 'PERMISSION_DENIED' }); });
  assert.deepEqual(fallida, { pasada: 'liberar', ok: false, code: 'JOB_PASS_FAILED', causa: 'PERMISSION_DENIED' });
});

test('«hoy» es la fecha del negocio, no la del servidor', () => {
  const instante = Date.UTC(2026, 11, 9, 3, 30); // 9 de diciembre, 03:30 UTC
  assert.equal(hoyEn('America/Costa_Rica', instante), '2026-12-08');
  assert.equal(hoyEn('Europe/Madrid', instante), '2026-12-09');
  assert.throws(() => hoyEn(undefined, instante), codigo('TIME_ZONE_REQUIRED'));
  assert.throws(() => hoyEn('Costa Rica', instante), codigo('TIME_ZONE_INVALID'));
  assert.equal(new Date(inicioDelDia('2026-12-08', 'America/Costa_Rica')).toISOString(), '2026-12-08T06:00:00.000Z');
});

test('caso adverso: un día con cambio de horario no dura 24 horas', () => {
  const horas = (fecha, siguiente, z) => (inicioDelDia(siguiente, z) - inicioDelDia(fecha, z)) / 3_600_000;
  assert.equal(horas('2026-03-29', '2026-03-30', 'Europe/Madrid'), 23);
  assert.equal(horas('2026-10-25', '2026-10-26', 'Europe/Madrid'), 25);
  assert.equal(nochesEntre('2026-03-28', '2026-03-30'), 2);
  assert.throws(() => nochesEntre('2026-02-30', '2026-03-02'), codigo('DATE_INVALID'));
  assert.throws(() => nochesEntre('2026-03-02', '2026-03-02'), codigo('DATE_RANGE_INVALID'));
});
