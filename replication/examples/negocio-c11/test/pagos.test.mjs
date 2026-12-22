// Prueba. ENG-016: máquina de estados, avisos repetidos o fuera de orden, reembolsos
// acotados y conciliación contra el corte del proveedor.
import test from 'node:test';
import assert from 'node:assert/strict';
import { crearMonto, crearLibro } from '../dinero.mjs';
import { crearPagos } from '../pagos.mjs';
import { crearVerificador, firmarAviso } from '../webhook.mjs';

// El proveedor simulado firma cada aviso; los pagos solo lo aceptan verificado (ENG-030).
const SECRETO = 'secreto-de-prueba-del-taller', AHORA = 1_766_400_000_000;
const verificador = () => crearVerificador({ secretos: { 'k-1': SECRETO }, reloj: () => AHORA });
const avisar = (pagos, evento) => {
  const cuerpo = JSON.stringify(evento);
  return pagos.recibirAviso(Buffer.from(cuerpo), firmarAviso({ cuerpo, secreto: SECRETO, kid: 'k-1', t: Math.floor(AHORA / 1000) }));
};

const usd = u => crearMonto(u, 'USD');
const codigo = code => e => e.code === code;
const nuevo = () => {
  const libro = crearLibro(), pagos = crearPagos({ libro, verificador: verificador() });
  pagos.crearIntencion({ id: 'p-1', referencia: 'VIS-0042', monto: usd(4500) });
  return { libro, pagos };
};

test('intención, autorización, captura y reembolso parcial', () => {
  const { libro, pagos } = nuevo();
  assert.equal(avisar(pagos, { eventoId: 'e-1', pagoId: 'p-1', tipo: 'autorizado', monto: usd(4500) }).estado, 'autorizado');
  assert.equal(avisar(pagos, { eventoId: 'e-2', pagoId: 'p-1', tipo: 'capturado', monto: usd(4500) }).estado, 'capturado');
  assert.equal(avisar(pagos, { eventoId: 'e-3', pagoId: 'p-1', tipo: 'reembolsado', monto: usd(1500) }).estado, 'reembolsado-parcial');
  assert.equal(libro.saldo('cobros-con-tarjeta').USD.unidades, 3000);
  assert.equal(avisar(pagos, { eventoId: 'e-4', pagoId: 'p-1', tipo: 'reembolsado', monto: usd(3000) }).estado, 'reembolsado');
  assert.equal(libro.saldo('cobros-con-tarjeta').USD.unidades, 0);
});

test('un aviso repetido no se aplica dos veces', () => {
  const { libro, pagos } = nuevo();
  avisar(pagos, { eventoId: 'e-1', pagoId: 'p-1', tipo: 'autorizado', monto: usd(4500) });
  avisar(pagos, { eventoId: 'e-2', pagoId: 'p-1', tipo: 'capturado', monto: usd(4500) });
  const r = avisar(pagos, { eventoId: 'e-2', pagoId: 'p-1', tipo: 'capturado', monto: usd(4500) });
  assert.deepEqual(r, { aplicado: false, code: 'PAYMENT_EVENT_DUPLICATE', estado: 'capturado' });
  assert.equal(libro.movimientos().length, 1);
  assert.throws(() => avisar(pagos, { eventoId: 'e-2', pagoId: 'p-1', tipo: 'capturado', monto: usd(10) }), codigo('PAYMENT_EVENT_CONFLICT'));
  assert.throws(() => pagos.crearIntencion({ id: 'p-1', referencia: 'VIS-0042', monto: usd(1) }), codigo('PAYMENT_INTENT_CONFLICT'));
});

test('un aviso que llega antes de tiempo espera; uno viejo no hace retroceder', () => {
  const { pagos } = nuevo();
  const temprano = avisar(pagos, { eventoId: 'e-2', pagoId: 'p-1', tipo: 'capturado', monto: usd(4500) });
  assert.deepEqual(temprano, { aplicado: false, code: 'PAYMENT_EVENT_EARLY', estado: 'intencion' });
  assert.deepEqual(pagos.pendientes(), ['e-2']);
  // Al llegar la autorización, la captura pendiente se aplica sola.
  assert.equal(avisar(pagos, { eventoId: 'e-1', pagoId: 'p-1', tipo: 'autorizado', monto: usd(4500) }).estado, 'capturado');
  assert.deepEqual(pagos.pendientes(), []);
  const viejo = avisar(pagos, { eventoId: 'e-1b', pagoId: 'p-1', tipo: 'autorizado', monto: usd(4500) });
  assert.equal(viejo.code, 'PAYMENT_EVENT_STALE');
  assert.equal(pagos.estado('p-1').estado, 'capturado');
});

test('caso adverso: reembolsar más de lo capturado o cancelar lo capturado abre un incidente', () => {
  const { libro, pagos } = nuevo();
  avisar(pagos, { eventoId: 'e-1', pagoId: 'p-1', tipo: 'autorizado', monto: usd(4500) });
  avisar(pagos, { eventoId: 'e-2', pagoId: 'p-1', tipo: 'capturado', monto: usd(4000) });
  avisar(pagos, { eventoId: 'e-3', pagoId: 'p-1', tipo: 'reembolsado', monto: usd(3000) });
  const exceso = avisar(pagos, { eventoId: 'e-4', pagoId: 'p-1', tipo: 'reembolsado', monto: usd(1500) });
  assert.equal(exceso.code, 'PAYMENT_REFUND_EXCEEDS_CAPTURE');
  assert.equal(pagos.estado('p-1').reembolsado.unidades, 3000);
  assert.equal(avisar(pagos, { eventoId: 'e-5', pagoId: 'p-1', tipo: 'cancelado' }).code, 'PAYMENT_CANCEL_AFTER_CAPTURE');
  assert.deepEqual(pagos.incidentes().map(i => i.code), ['PAYMENT_REFUND_EXCEEDS_CAPTURE', 'PAYMENT_CANCEL_AFTER_CAPTURE']);
  assert.equal(libro.saldo('cobros-con-tarjeta').USD.unidades, 1000);
  assert.throws(() => avisar(pagos, { eventoId: 'e-9', pagoId: 'p-x', tipo: 'cancelado' }), codigo('PAYMENT_UNKNOWN'));
});

test('la conciliación abre un caso por cada diferencia con el corte del proveedor', () => {
  const pagos = crearPagos({ verificador: verificador() });
  for (const [id, ref, u] of [['p-1', 'VIS-1', 4500], ['p-2', 'VIS-2', 2000], ['p-3', 'VIS-3', 1200]]) {
    pagos.crearIntencion({ id, referencia: ref, monto: usd(u) });
    avisar(pagos, { eventoId: `${id}-a`, pagoId: id, tipo: 'autorizado', monto: usd(u) });
    avisar(pagos, { eventoId: `${id}-c`, pagoId: id, tipo: 'capturado', monto: usd(u) });
  }
  avisar(pagos, { eventoId: 'p-1-r', pagoId: 'p-1', tipo: 'reembolsado', monto: usd(500) });
  const limpio = pagos.conciliar([
    { referencia: 'VIS-1', tipo: 'captura', monto: usd(4500) }, { referencia: 'VIS-1', tipo: 'reembolso', monto: usd(500) },
    { referencia: 'VIS-2', tipo: 'captura', monto: usd(2000) }, { referencia: 'VIS-3', tipo: 'captura', monto: usd(1200) }]);
  assert.deepEqual(limpio, { conciliados: 4, casos: [], ok: true });
  const r = pagos.conciliar([
    { referencia: 'VIS-1', tipo: 'captura', monto: usd(4500) },
    { referencia: 'VIS-2', tipo: 'captura', monto: usd(1900) },
    { referencia: 'VIS-9', tipo: 'captura', monto: usd(700) }]);
  assert.equal(r.ok, false);
  assert.deepEqual(r.casos.map(c => `${c.code}:${c.referencia}:${c.tipo}`).sort(), [
    'RECON_AMOUNT_MISMATCH:VIS-2:captura', 'RECON_MISSING_IN_PROVIDER:VIS-1:reembolso',
    'RECON_MISSING_IN_PROVIDER:VIS-3:captura', 'RECON_MISSING_IN_SYSTEM:VIS-9:captura']);
});
