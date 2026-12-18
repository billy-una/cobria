// Prueba. Libro mayor de partida doble: asientos que cuadran, rechazos antes de guardar,
// idempotencia por id, reversión con motivo, alteración directa detectada y conciliación
// de la liquidación del proveedor de pagos.
import test from 'node:test';
import assert from 'node:assert/strict';
import { crearMonto } from '../dinero.mjs';
import { crearLibroMayor, asientosDePago, PLAN_TIENDA } from '../contabilidad.mjs';

const codigo = code => e => e.code === code;
const crc = u => crearMonto(u, 'CRC');
const nuevo = (almacen = []) => ({ almacen, libro: crearLibroMayor({ plan: PLAN_TIENDA, ambito: 'reserva-sur', almacen }) });
const venta = (id, unidades, moneda = 'CRC') => ({ id, fecha: '2026-12-08', concepto: 'Venta de mapa de senderos',
  lineas: [{ cuenta: 'banco', debe: unidades, moneda }, { cuenta: 'ventas', haber: unidades, moneda }] });

test('venta de 10000 céntimos con comisión de 300: cuadra y cobros por liquidar queda en 0', () => {
  const { libro } = nuevo();
  libro.asentar(asientosDePago.captura({ id: 'cap:VIS-0042', fecha: '2026-12-08', referencia: 'VIS-0042', monto: crc(10000) }));
  assert.equal(libro.saldo('cobros-por-liquidar', 'CRC').unidades, 10000);
  libro.asentar(asientosDePago.liquidacion({ id: 'liq:VIS-0042', fecha: '2026-12-10', referencia: 'VIS-0042', neto: crc(9700), comision: crc(300) }));
  assert.equal(libro.saldo('cobros-por-liquidar', 'CRC').unidades, 0);
  assert.equal(libro.saldo('banco', 'CRC').unidades, 9700);
  assert.equal(libro.saldo('comisiones', 'CRC').unidades, 300);
  assert.equal(libro.saldo('ventas', 'CRC').unidades, 10000);
  const balance = libro.balanceDeComprobacion('CRC');
  assert.equal(balance.cuadra, true);
  assert.equal(balance.totalDebe, 20000);
  assert.deepEqual(asientosDePago.conciliarCorte(libro, { moneda: 'CRC', corte: '2026-12-10' }), { ok: true, casos: [] });
  assert.deepEqual(libro.verificarIntegridad().errores, []);
});

test('caso adverso: 100 contra 99 se rechaza y no se guarda', () => {
  const { libro, almacen } = nuevo();
  assert.throws(() => libro.asentar({ id: 'a-1', fecha: '2026-12-08', concepto: 'Descuadre',
    lineas: [{ cuenta: 'banco', debe: 100, moneda: 'CRC' }, { cuenta: 'ventas', haber: 99, moneda: 'CRC' }] }), codigo('LEDGER_UNBALANCED'));
  assert.equal(almacen.length, 0);
});

test('caso adverso: USD y CRC en un mismo asiento se rechaza', () => {
  const { libro } = nuevo();
  assert.throws(() => libro.asentar({ id: 'a-2', fecha: '2026-12-08', concepto: 'Mezcla',
    lineas: [{ cuenta: 'banco', debe: 100, moneda: 'USD' }, { cuenta: 'ventas', haber: 100, moneda: 'CRC' }] }), codigo('LEDGER_CURRENCY_MIXED'));
});

test('caso adverso: líneas inválidas, cuenta inexistente y plan con tipo desconocido', () => {
  const { libro } = nuevo();
  assert.throws(() => libro.asentar({ ...venta('a-3', 100), lineas: [{ cuenta: 'banco', debe: 100, moneda: 'CRC' }] }), codigo('LEDGER_LINES_INSUFFICIENT'));
  assert.throws(() => libro.asentar(venta('a-4', -5)), codigo('LEDGER_LINE_INVALID'));
  assert.throws(() => libro.asentar(venta('a-5', 1.5)), codigo('MONEY_NOT_INTEGER'));
  assert.throws(() => libro.asentar({ ...venta('a-6', 100), lineas: [{ cuenta: 'caja-chica', debe: 100, moneda: 'CRC' },
    { cuenta: 'ventas', haber: 100, moneda: 'CRC' }] }), codigo('LEDGER_UNKNOWN_ACCOUNT'));
  assert.throws(() => crearLibroMayor({ plan: [{ id: 'x', nombre: 'X', tipo: 'contingente' }] }), codigo('LEDGER_ACCOUNT_TYPE_UNKNOWN'));
});

test('idempotencia por id: el mismo asiento no se duplica; otro contenido con el mismo id falla', () => {
  const { libro, almacen } = nuevo();
  assert.equal(libro.asentar(venta('v-1', 500)).repetido, false);
  assert.equal(libro.asentar(venta('v-1', 500)).repetido, true);
  assert.equal(almacen.length, 1);
  assert.throws(() => libro.asentar(venta('v-1', 600)), codigo('LEDGER_ID_CONFLICT'));
  assert.equal(libro.saldo('banco', 'CRC').unidades, 500);
});

test('revertir anexa el espejo con motivo; el original sigue a la vista', () => {
  const { libro } = nuevo();
  libro.asentar(venta('v-2', 800));
  assert.throws(() => libro.revertir('v-2', { fecha: '2026-12-09' }), codigo('LEDGER_REVERSAL_REASON_REQUIRED'));
  assert.throws(() => libro.revertir('v-9', { fecha: '2026-12-09', motivo: 'x' }), codigo('LEDGER_UNKNOWN_ENTRY'));
  const { asiento } = libro.revertir('v-2', { fecha: '2026-12-09', motivo: 'Venta cobrada dos veces' });
  assert.equal(asiento.revierte, 'v-2');
  assert.deepEqual(asiento.lineas.map(l => [l.cuenta, l.debe ?? -l.haber]), [['banco', -800], ['ventas', 800]]);
  assert.equal(libro.revertir('v-2', { fecha: '2026-12-09', motivo: 'Venta cobrada dos veces' }).repetido, true);
  assert.throws(() => libro.revertir('v-2', { fecha: '2026-12-11', motivo: 'Otra vez' }), codigo('LEDGER_ALREADY_REVERSED'));
  assert.equal(libro.saldo('banco', 'CRC').unidades, 0);
  assert.equal(libro.asientos().length, 2);
  assert.ok(Object.isFrozen(libro.asientos()[0]));
});

test('caso adverso: una alteración directa del almacén se detecta con el id', () => {
  const { libro, almacen } = nuevo();
  libro.asentar(venta('v-3', 1000));
  libro.asentar(venta('v-4', 2000));
  // Un administrador cambia a mano el haber del segundo asiento en la tabla.
  const v4 = almacen[1];
  almacen[1] = { ...v4, lineas: [v4.lineas[0], { ...v4.lineas[1], haber: 1500 }] };
  const r = libro.verificarIntegridad();
  assert.equal(r.ok, false);
  assert.deepEqual(r.errores, [{ id: 'v-4', code: 'LEDGER_OUT_OF_BALANCE' }]);
  assert.equal(libro.balanceDeComprobacion('CRC').cuadra, false);
});

test('caso adverso: liquidación parcial deja diferencia y abre un caso', () => {
  const { libro } = nuevo();
  libro.asentar(asientosDePago.captura({ id: 'cap:VIS-0050', fecha: '2026-12-08', referencia: 'VIS-0050', monto: crc(10000) }));
  libro.asentar(asientosDePago.liquidacion({ id: 'liq:VIS-0050', fecha: '2026-12-10', referencia: 'VIS-0050', neto: crc(6700), comision: crc(300) }));
  const r = asientosDePago.conciliarCorte(libro, { moneda: 'CRC', corte: '2026-12-10' });
  assert.equal(r.ok, false);
  assert.equal(r.casos[0].code, 'RECON_SETTLEMENT_DIFFERENCE');
  assert.equal(r.casos[0].diferencia.unidades, 3000);
  assert.equal(libro.verificarIntegridad().ok, true);
});
