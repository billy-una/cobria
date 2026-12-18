// Prueba. ENG-018: contrato por ambiente, secreto por referencia, tiempo límite,
// reintentos acotados, cortacircuito y estados con evidencia.
import test from 'node:test';
import assert from 'node:assert/strict';
import { declararProveedor, promover, crearCliente } from '../proveedor.mjs';

const codigo = code => e => e.code === code;
const base = (cambios = {}) => ({
  dominio: 'pagos', proveedor: 'pasarela-demo', ambiente: 'staging', estado: 'sandbox',
  secreto: { referencia: 'secretos/pagos/staging/clave-api' }, timeoutMs: 50,
  reintentos: { max: 2, esperaBaseMs: 100 }, cortacircuito: { umbralFallos: 3, enfriamientoMs: 60_000 }, ...cambios,
});
const transitorio = () => { throw Object.assign(new Error('503'), { code: 'PROVIDER_UNAVAILABLE', transitorio: true }); };
const SECRETO = 'sk_demo_no_es_real_123';
const cliente = (adaptador, opciones = {}) => {
  const esperas = [];
  const c = crearCliente({ contrato: declararProveedor(base(opciones.contrato)), resolverSecreto: async () => SECRETO,
    adaptador, reloj: opciones.reloj ?? (() => 0), esperar: async ms => { esperas.push(ms); } });
  return Object.assign(c, { esperas });
};

test('el contrato acepta una referencia y rechaza un secreto directo', () => {
  assert.equal(declararProveedor(base()).secreto.referencia, 'secretos/pagos/staging/clave-api');
  assert.throws(() => declararProveedor(base({ apiKey: SECRETO })), codigo('PROVIDER_DIRECT_SECRET'));
  assert.throws(() => declararProveedor(base({ secreto: { valor: SECRETO } })), codigo('PROVIDER_DIRECT_SECRET'));
  assert.throws(() => declararProveedor(base({ secreto: { referencia: 'secretos/pagos/produccion/clave-api' } })), codigo('PROVIDER_SECRET_ENV_MISMATCH'));
  assert.throws(() => declararProveedor(base({ reintentos: { max: 50 } })), codigo('PROVIDER_RETRY_UNBOUNDED'));
  assert.throws(() => declararProveedor(base({ cortacircuito: undefined })), codigo('PROVIDER_CIRCUIT_REQUIRED'));
});

test('producción exige certificación y aprobación', () => {
  const prod = { ambiente: 'produccion', secreto: { referencia: 'secretos/pagos/produccion/clave-api' } };
  assert.throws(() => declararProveedor(base({ ...prod, estado: 'sandbox' })), codigo('PROVIDER_NOT_CERTIFIED'));
  assert.throws(() => declararProveedor(base({ ...prod, estado: 'certificado' })), codigo('PROVIDER_APPROVAL_REQUIRED'));
  assert.equal(declararProveedor(base({ ...prod, estado: 'certificado', aprobacion: { referencia: 'acta-12', fecha: '2026-12-17' } })).estado, 'certificado');
});

test('caso adverso: una prueba sintética no se presenta como certificación', () => {
  const sandbox = declararProveedor(base());
  assert.throws(() => promover(sandbox, 'certificado', { tipo: 'prueba-sintetica', referencia: 'test/pagos', fecha: '2026-12-17' }), codigo('PROVIDER_SYNTHETIC_NOT_EVIDENCE'));
  assert.throws(() => promover(sandbox, 'produccion', { tipo: 'aprobacion-de-salida', referencia: 'x', fecha: 'y' }), codigo('PROVIDER_STATE_SKIP'));
  assert.throws(() => promover(sandbox, 'certificado', { tipo: 'certificacion-del-proveedor' }), codigo('PROVIDER_EVIDENCE_REQUIRED'));
  const cert = promover(sandbox, 'certificado', { tipo: 'certificacion-del-proveedor', referencia: 'cert-2026-12', fecha: '2026-12-17' });
  assert.equal(cert.estado, 'certificado');
  assert.equal(cert.evidencias.length, 1);
});

test('reintenta lo transitorio con la misma clave y no reintenta un rechazo', async () => {
  const claves = [];
  let llamadas = 0;
  const c = cliente((op, datos, { claveIdempotente }) => { claves.push(claveIdempotente); if (++llamadas < 3) transitorio(); return { id: 'ch_1' }; });
  assert.deepEqual(await c.llamar('capturar', { monto: 4500 }, { claveIdempotente: 'p-1:captura' }), { id: 'ch_1' });
  assert.deepEqual(claves, ['p-1:captura', 'p-1:captura', 'p-1:captura']);
  assert.deepEqual(c.esperas, [100, 200]);
  const r = cliente(() => { throw Object.assign(new Error('tarjeta rechazada'), { code: 'CARD_DECLINED' }); });
  await assert.rejects(r.llamar('capturar', {}, { claveIdempotente: 'p-2' }), codigo('CARD_DECLINED'));
  assert.equal(r.registro()[0].intentos, 1);
  await assert.rejects(r.llamar('capturar', {}), codigo('PROVIDER_IDEMPOTENCY_KEY_REQUIRED'));
});

test('el tiempo límite corta una llamada colgada', async () => {
  const c = cliente(() => new Promise(() => {}), { contrato: { reintentos: { max: 0 } } });
  await assert.rejects(c.llamar('consultar', {}, { claveIdempotente: 'q-1' }), codigo('PROVIDER_TIMEOUT'));
});

test('el cortacircuito abre, no llama mientras enfría y se recupera', async () => {
  let ahora = 0, llamadas = 0, sano = false;
  const c = cliente(() => { llamadas++; if (!sano) transitorio(); return 'ok'; }, { reloj: () => ahora, contrato: { reintentos: { max: 0 } } });
  for (let i = 0; i < 3; i++) await assert.rejects(c.llamar('capturar', {}, { claveIdempotente: `k-${i}` }), codigo('PROVIDER_UNAVAILABLE'));
  assert.equal(c.circuito().estado, 'abierto');
  await assert.rejects(c.llamar('capturar', {}, { claveIdempotente: 'k-3' }), codigo('PROVIDER_CIRCUIT_OPEN'));
  assert.equal(llamadas, 3);
  ahora = 60_000;
  await assert.rejects(c.llamar('capturar', {}, { claveIdempotente: 'k-4' }), codigo('PROVIDER_UNAVAILABLE'));
  assert.equal(c.circuito().estado, 'abierto');
  ahora = 120_000; sano = true;
  assert.equal(await c.llamar('capturar', {}, { claveIdempotente: 'k-5' }), 'ok');
  assert.equal(c.circuito().estado, 'cerrado');
});

test('el registro no guarda el secreto ni los datos enviados', async () => {
  const c = cliente((op, datos, { secreto }) => ({ ok: secreto === SECRETO }));
  assert.deepEqual(await c.llamar('capturar', { tarjeta: 'dato-de-tarjeta-simulado' }, { claveIdempotente: 'p-9' }), { ok: true });
  const texto = JSON.stringify(c.registro());
  assert.doesNotMatch(texto, /sk_demo|dato-de-tarjeta/);
});
