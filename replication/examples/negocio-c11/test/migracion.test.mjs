// Prueba. ENG-017: plan determinista, simulacro, lotes reanudables, conciliación,
// activación por inquilino, datos maestros y reversión por compensación.
import test from 'node:test';
import assert from 'node:assert/strict';
import { crearTienda, planificar, crearMigrador, revisarDatosMaestros } from '../migracion.mjs';

const codigo = code => e => e.code === code;
const legado = () => ({
  'reserva-sur': { productos: {
    'guia-aves': { nombre: 'Guía de aves', existencias: 12 },
    'camiseta-colibri': { nombre: 'Camiseta colibrí', existencias: 30 },
    'taza': { nombre: 'Taza', existencias: 0 },
    'mapa': { nombre: 'Mapa de senderos', existencias: 45 },
    'binoculares': { nombre: 'Binoculares', existencias: 4 },
  } },
  'reserva-norte': { productos: { 'guia-aves': { nombre: 'Guía de aves', existencias: 7 } } },
});
const REQUERIDOS = ['razonSocial', 'moneda', 'zonaHoraria', 'telefono'];
const maestrosOk = revisarDatosMaestros({ razonSocial: 'Reserva Sur', moneda: 'CRC', zonaHoraria: 'America/Costa_Rica', telefono: '2222-3333' }, REQUERIDOS);
const preparar = () => {
  const tienda = crearTienda(legado());
  const plan = planificar({ runId: 'run-1', inquilino: 'reserva-sur', asOf: '2026-12-08', origen: tienda.exportar('reserva-sur'), tamanoLote: 2 });
  return { tienda, plan, migrador: crearMigrador(tienda) };
};
const todo = (migrador, plan) => { for (let lote = 0; lote < plan.lotes.length; lote++) migrador.aplicarLote(plan, { lote, confirmacion: migrador.confirmacionDe(plan) }); };

test('el plan es determinista y deja fuera lo vacío', () => {
  const { tienda, plan } = preparar();
  const otro = planificar({ runId: 'run-1', inquilino: 'reserva-sur', asOf: '2026-12-08', origen: tienda.exportar('reserva-sur'), tamanoLote: 2 });
  assert.equal(plan.huellaPlan, otro.huellaPlan);
  assert.deepEqual(plan.lotes.map(l => l.map(o => o.productoId)), [['binoculares', 'camiseta-colibri'], ['guia-aves', 'mapa']]);
  assert.deepEqual(plan.hallazgos, [{ code: 'MIGRATION_SOURCE_EMPTY', productoId: 'taza', bloqueante: false }]);
  assert.equal(plan.bloqueado, false);
});

test('caso adverso: un origen inválido bloquea el plan y el simulacro', () => {
  const datos = legado();
  datos['reserva-sur'].productos.mapa.existencias = -3;
  const tienda = crearTienda(datos), migrador = crearMigrador(tienda);
  const plan = planificar({ runId: 'run-2', inquilino: 'reserva-sur', asOf: '2026-12-08', origen: tienda.exportar('reserva-sur') });
  assert.equal(plan.bloqueado, true);
  assert.equal(plan.hallazgos[0].code, 'MIGRATION_SOURCE_INVALID');
  assert.throws(() => migrador.simulacro(plan), codigo('MIGRATION_PLAN_BLOCKED'));
});

test('el simulacro no escribe y el lote exige confirmación y orden', () => {
  const { tienda, plan, migrador } = preparar();
  assert.deepEqual(migrador.simulacro(plan), { lotes: 2, operaciones: 4, nuevas: 4, unidades: 91, escribio: false });
  assert.equal(tienda.escrituras().length, 0);
  assert.throws(() => migrador.aplicarLote(plan, { lote: 0, confirmacion: 'si' }), codigo('MIGRATION_CONFIRMATION_REQUIRED'));
  assert.throws(() => migrador.aplicarLote(plan, { lote: 1, confirmacion: migrador.confirmacionDe(plan) }), codigo('MIGRATION_BATCH_OUT_OF_ORDER'));
});

test('un lote interrumpido se repite sin duplicar', () => {
  const { tienda, plan, migrador } = preparar();
  const confirmacion = migrador.confirmacionDe(plan);
  migrador.aplicarLote(plan, { lote: 0, confirmacion });
  assert.throws(() => migrador.aplicarLote(plan, { lote: 1, confirmacion, interrumpirDespuesDe: 1 }), codigo('MIGRATION_INTERRUPTED'));
  assert.equal(tienda.escrituras().length, 3);
  assert.deepEqual(migrador.aplicarLote(plan, { lote: 1, confirmacion }), { lote: 1, escritas: 1, repetidas: 1, siguiente: 2, quedan: 0 });
  assert.equal(tienda.escrituras().length, 4);
  // Un plan distinto con el mismo runId no puede continuar el run.
  const cambiado = planificar({ runId: 'run-1', inquilino: 'reserva-sur', asOf: '2026-12-09', origen: tienda.exportar('reserva-sur'), tamanoLote: 2 });
  assert.throws(() => migrador.conciliar(cambiado), codigo('MIGRATION_PLAN_CHANGED'));
});

test('se activa una reserva a la vez, solo conciliada y con datos maestros reales', () => {
  const { tienda, plan, migrador } = preparar();
  migrador.aplicarLote(plan, { lote: 0, confirmacion: migrador.confirmacionDe(plan) });
  assert.throws(() => migrador.activar(plan, { datosMaestros: maestrosOk }), codigo('MIGRATION_NOT_RECONCILED'));
  migrador.aplicarLote(plan, { lote: 1, confirmacion: migrador.confirmacionDe(plan) });
  const inventados = revisarDatosMaestros({ razonSocial: 'Reserva Sur', moneda: 'CRC', zonaHoraria: '', telefono: '00000000' }, REQUERIDOS);
  assert.deepEqual(inventados, { ok: false, faltantes: ['zonaHoraria'], inventados: ['telefono'] });
  assert.throws(() => migrador.activar(plan, { datosMaestros: inventados }), codigo('MASTER_DATA_INCOMPLETE'));
  migrador.activar(plan, { datosMaestros: maestrosOk });
  assert.equal(tienda.existencias('reserva-sur', 'mapa'), 45);
  assert.equal(tienda.activada('reserva-norte'), false);
  assert.equal(tienda.existencias('reserva-norte', 'guia-aves'), 7);
  assert.deepEqual(tienda.legado(), legado());
});

test('caso adverso: la reversión compensa sin borrar y se puede repetir', () => {
  const { tienda, plan, migrador } = preparar();
  todo(migrador, plan);
  migrador.activar(plan, { datosMaestros: maestrosOk });
  assert.equal(migrador.compensar(plan, { motivo: 'Conteo físico distinto' }).escritas, 4);
  assert.equal(migrador.compensar(plan, { motivo: 'Conteo físico distinto' }).escritas, 0);
  assert.equal(tienda.activada('reserva-sur'), false);
  assert.equal(tienda.existencias('reserva-sur', 'mapa'), 45);
  assert.equal(tienda.movimientos('reserva-sur').length, 8);
  assert.equal(tienda.movimientos('reserva-sur').reduce((t, m) => t + m.cantidad, 0), 0);
  assert.throws(() => migrador.aplicarLote(plan, { lote: 0, confirmacion: migrador.confirmacionDe(plan) }), codigo('MIGRATION_COMPENSATED'));
  assert.throws(() => migrador.compensar(plan, {}), codigo('MIGRATION_REASON_REQUIRED'));
});
