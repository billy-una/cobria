// Prueba. ENG-030: un aviso se verifica con HMAC sobre el cuerpo crudo, en tiempo constante
// y dentro de una ventana, antes de interpretarlo; la rotación acepta dos secretos; los pagos
// no aceptan un aviso sin verificar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { crearVerificador, firmarAviso } from '../webhook.mjs';
import { crearPagos } from '../pagos.mjs';
import { crearMonto } from '../dinero.mjs';

const T = 1_766_400_000, reloj = () => T * 1000;
const crudo = '{"eventoId":"e-1",  "pagoId":"p-1","tipo":"autorizado","monto":{"unidades":4500,"moneda":"USD"}}';
const firmar = (cuerpo, { secreto = 's-viejo', kid = 'k-1', t = T } = {}) => firmarAviso({ cuerpo, secreto, kid, t });

test('verifica sobre el cuerpo crudo: con otros espacios la firma no corresponde', () => {
  const v = crearVerificador({ secretos: { 'k-1': 's-viejo' }, reloj });
  assert.equal(v.verificar(Buffer.from(crudo), firmar(crudo)).eventoId, 'e-1');
  // Volver a serializar el JSON cambia los bytes: la firma del original ya no sirve.
  const reserializado = JSON.stringify(JSON.parse(crudo));
  assert.throws(() => v.verificar(Buffer.from(reserializado), firmar(crudo)), { code: 'WEBHOOK_SIGNATURE_INVALID' });
});

test('caso adverso: una firma alterada se rechaza antes de leer el JSON', () => {
  const v = crearVerificador({ secretos: { 'k-1': 's-viejo' }, reloj });
  // El cuerpo ni siquiera es JSON: si se interpretara antes, el error sería WEBHOOK_BODY_INVALID.
  assert.throws(() => v.verificar(Buffer.from('{ esto no es json'), firmar(crudo)), { code: 'WEBHOOK_SIGNATURE_INVALID' });
  const cabecera = firmar(crudo).replace(/v1=(.)/, (_, c) => `v1=${c === 'a' ? 'b' : 'a'}`);
  assert.throws(() => v.verificar(Buffer.from(crudo), cabecera), { code: 'WEBHOOK_SIGNATURE_INVALID' });
  assert.throws(() => v.verificar(Buffer.from(crudo), 'v1=abc'), { code: 'WEBHOOK_HEADER_INVALID' });
  // Un cuerpo inválido con firma válida sí llega a interpretarse, y falla allí.
  assert.throws(() => v.verificar(Buffer.from('[1,2]'), firmar('[1,2]')), { code: 'WEBHOOK_BODY_INVALID' });
});

test('un aviso viejo o adelantado queda fuera de la ventana', () => {
  const v = crearVerificador({ secretos: { 'k-1': 's-viejo' }, reloj });
  assert.throws(() => v.verificar(Buffer.from(crudo), firmar(crudo, { t: T - 301 })), { code: 'WEBHOOK_TIMESTAMP_OUT_OF_WINDOW' });
  assert.throws(() => v.verificar(Buffer.from(crudo), firmar(crudo, { t: T + 301 })), { code: 'WEBHOOK_TIMESTAMP_OUT_OF_WINDOW' });
});

test('rotación: dos secretos válidos a la vez y después solo el nuevo', () => {
  const v = crearVerificador({ secretos: { 'k-1': 's-viejo' }, reloj });
  v.agregar('k-2', 's-nuevo');
  assert.ok(v.verificar(Buffer.from(crudo), firmar(crudo)));
  assert.ok(v.verificar(Buffer.from(crudo), firmar(crudo, { secreto: 's-nuevo', kid: 'k-2' })));
  v.retirar('k-1');
  assert.throws(() => v.verificar(Buffer.from(crudo), firmar(crudo)), { code: 'WEBHOOK_KEY_UNKNOWN' });
  // Firmar con el secreto viejo pero declarar el kid nuevo tampoco sirve.
  assert.throws(() => v.verificar(Buffer.from(crudo), firmar(crudo, { kid: 'k-2' })), { code: 'WEBHOOK_SIGNATURE_INVALID' });
  assert.throws(() => v.retirar('k-2'), { code: 'WEBHOOK_SECRET_REQUIRED' });
});

test('los pagos no aceptan un aviso sin verificar ni se crean sin verificador', () => {
  assert.throws(() => crearPagos(), { code: 'PAYMENT_VERIFIER_REQUIRED' });
  const pagos = crearPagos({ verificador: crearVerificador({ secretos: { 'k-1': 's-viejo' }, reloj }) });
  pagos.crearIntencion({ id: 'p-1', referencia: 'VIS-1', monto: crearMonto(4500, 'USD') });
  assert.throws(() => pagos.registrarEvento({ eventoId: 'e-1', pagoId: 'p-1', tipo: 'autorizado', monto: crearMonto(4500, 'USD') }), { code: 'PAYMENT_EVENT_UNVERIFIED' });
  assert.equal(pagos.estado('p-1').estado, 'intencion');
  assert.equal(pagos.recibirAviso(Buffer.from(crudo), firmar(crudo)).estado, 'autorizado');
});
