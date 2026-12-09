// Prueba. ENG-015: montos enteros en unidad mínima, un único redondeo, formato aparte y
// libro que solo se anexa.
import test from 'node:test';
import assert from 'node:assert/strict';
import { crearMonto, desdeTexto, sumar, multiplicar, convertir, repartir, formatear, redondear, crearLibro } from '../dinero.mjs';

const crc = u => crearMonto(u, 'CRC');
const codigo = code => e => e.code === code;

test('un monto es un entero en la unidad mínima con su moneda', () => {
  assert.deepEqual(desdeTexto('1250.5', 'CRC'), { unidades: 125050, moneda: 'CRC' });
  assert.deepEqual(desdeTexto('1500', 'JPY'), { unidades: 1500, moneda: 'JPY' });
  assert.equal(sumar(desdeTexto('0.10', 'USD'), desdeTexto('0.20', 'USD')).unidades, 30);
  assert.throws(() => crearMonto(12.5, 'CRC'), codigo('MONEY_NOT_INTEGER'));
  assert.throws(() => crearMonto(100, 'XYZ'), codigo('MONEY_CURRENCY_UNKNOWN'));
});

test('caso adverso: la captura no redondea ni adivina el formato', () => {
  assert.throws(() => desdeTexto('10.255', 'USD'), codigo('MONEY_PRECISION_EXCEEDED'));
  assert.throws(() => desdeTexto('1.250,50', 'CRC'), codigo('MONEY_TEXT_INVALID'));
  assert.throws(() => desdeTexto('5.5', 'JPY'), codigo('MONEY_PRECISION_EXCEEDED'));
  assert.throws(() => sumar(crc(100), crearMonto(100, 'USD')), codigo('MONEY_CURRENCY_MISMATCH'));
});

test('el redondeo es uno solo, mitad al par', () => {
  assert.equal(redondear(5025n, 10n), 502n);
  assert.equal(redondear(5075n, 10n), 508n);
  assert.equal(redondear(-5025n, 10n), -502n);
  assert.equal(redondear(5026n, 10n), 503n);
  assert.equal(multiplicar(crc(1005), '0.5').unidades, 502);
  assert.throws(() => multiplicar(crc(1005), 0.5), codigo('MONEY_FACTOR_INVALID'));
});

test('repartir no pierde ni inventa céntimos', () => {
  const partes = repartir(crc(10000), [1, 1, 1]);
  assert.deepEqual(partes.map(p => p.unidades), [3334, 3333, 3333]);
  assert.equal(sumar(...partes).unidades, 10000);
  assert.deepEqual(repartir(crc(1001), [2, 1, 1]).map(p => p.unidades), [501, 250, 250]);
  assert.throws(() => repartir(crc(100), [0, 0]), codigo('MONEY_WEIGHTS_INVALID'));
});

test('convertir exige la procedencia del tipo de cambio y redondea una vez', () => {
  const r = convertir(crearMonto(2500, 'USD'), { a: 'CRC', tasa: '512.35', fuente: 'tasa didáctica del taller', fecha: '2026-12-08' });
  assert.deepEqual(r.monto, { unidades: 1280875, moneda: 'CRC' });
  assert.equal(r.tasa.fuente, 'tasa didáctica del taller');
  assert.equal(convertir(crearMonto(1000, 'USD'), { a: 'JPY', tasa: '150.55', fuente: 'x', fecha: 'y' }).monto.unidades, 1506);
  assert.throws(() => convertir(crc(100), { a: 'USD', tasa: '0.002' }), codigo('MONEY_RATE_SOURCE_REQUIRED'));
});

test('el formato visible no cambia el valor guardado', () => {
  const monto = desdeTexto('1250.50', 'CRC');
  const texto = formatear(monto);
  assert.match(texto.replace(/\s/g, ''), /^₡1250,50$/);
  assert.equal(monto.unidades, 125050);
  assert.equal(formatear(crearMonto(-123456789, 'USD'), 'en-US'), '-$1,234,567.89');
});

test('el libro solo se anexa: una corrección es un movimiento nuevo', () => {
  const libro = crearLibro();
  libro.anexar({ id: 'v-1', cuenta: 'caja-tienda', monto: crc(450000), concepto: 'Venta de guía de aves' });
  assert.equal(libro.anexar({ id: 'v-1', cuenta: 'caja-tienda', monto: crc(450000), concepto: 'Venta de guía de aves' }).repetido, true);
  assert.throws(() => libro.anexar({ id: 'v-1', cuenta: 'caja-tienda', monto: crc(1), concepto: 'otro' }), codigo('LEDGER_ID_CONFLICT'));
  libro.revertir('v-1', { id: 'v-1-rev', concepto: 'Venta registrada dos veces' });
  assert.equal(libro.revertir('v-1', { id: 'v-1-rev', concepto: 'Venta registrada dos veces' }).repetido, true);
  assert.throws(() => libro.revertir('v-1', { id: 'otra', concepto: 'x' }), codigo('LEDGER_ALREADY_REVERSED'));
  assert.equal(libro.movimientos().length, 2);
  assert.equal(libro.saldo('caja-tienda').CRC.unidades, 0);
  assert.throws(() => { libro.movimientos()[0].monto = crc(1); }, TypeError);
});
