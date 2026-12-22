// Prueba. ENG-031, peticiones salientes e inyección: guardián contra direcciones internas,
// redirecciones revalidadas, redirección abierta, cabecera Host, escape por contexto y
// registro de riesgos con dueño y apetito.
import test from 'node:test';
import assert from 'node:assert/strict';
import { esDireccionInterna, crearGuardian, destinoDeRegreso, origenParaEnlaces, escaparPara } from '../url-saliente.mjs';
import { revisarGobierno } from '../riesgos.mjs';

const dns = { 'avisos.cliente.example': ['203.0.113.10'], 'interno.cliente.example': ['10.0.0.5'], 'doble.example': ['203.0.113.11', '127.0.0.1'] };
const guardian = crearGuardian({ resolver: async h => dns[h] ?? [] });

test('las direcciones internas se reconocen en todas sus formas', () => {
  for (const ip of ['127.0.0.1', '10.1.2.3', '172.20.0.1', '192.168.1.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '::1', 'fd00::1', 'fe80::1', '::ffff:127.0.0.1', '::ffff:7f00:1'])
    assert.equal(esDireccionInterna(ip), true, ip);
  for (const ip of ['203.0.113.10', '8.8.8.8', '2001:db8::1']) assert.equal(esDireccionInterna(ip), false, ip);
});

test('caso adverso: una URL configurada por el cliente no alcanza la red interna', async () => {
  const ok = await guardian.validar('https://avisos.cliente.example/hook');
  assert.equal(ok.conectarA, '203.0.113.10');
  for (const [url, code] of [
    ['http://avisos.cliente.example/', 'URL_SCHEME_FORBIDDEN'], ['file:///etc/passwd', 'URL_SCHEME_FORBIDDEN'],
    ['https://169.254.169.254/latest/meta-data/', 'URL_INTERNAL_ADDRESS'], ['https://2130706433/', 'URL_INTERNAL_ADDRESS'],
    ['https://[::1]/', 'URL_INTERNAL_ADDRESS'], ['https://interno.cliente.example/', 'URL_INTERNAL_ADDRESS'],
    ['https://doble.example/', 'URL_INTERNAL_ADDRESS'], ['https://avisos.cliente.example:8080/', 'URL_PORT_FORBIDDEN'],
    ['https://u:p@avisos.cliente.example/', 'URL_CREDENTIALS_FORBIDDEN'], ['no es url', 'URL_INVALID'], ['https://nadie.example/', 'URL_UNRESOLVED'],
  ]) await assert.rejects(guardian.validar(url), { code }, url);
});

test('cada redirección se valida otra vez', async () => {
  const pedidos = [];
  await assert.rejects(guardian.seguir('https://avisos.cliente.example/a', async d => { pedidos.push(d.url); return { location: 'https://169.254.169.254/' }; }), { code: 'URL_INTERNAL_ADDRESS' });
  assert.deepEqual(pedidos, ['https://avisos.cliente.example/a']);
  await assert.rejects(guardian.seguir('https://avisos.cliente.example/a', async () => ({ location: '/otra' })), { code: 'URL_TOO_MANY_REDIRECTS' });
});

test('redirección abierta, cabecera Host y escape por contexto', () => {
  assert.equal(destinoDeRegreso('/reservas?id=7'), '/reservas?id=7');
  for (const malo of ['//malo.example', '/\\malo.example', 'https://malo.example', 'javascript:alert(1)', '/\r\nSet-Cookie: a=b', undefined]) assert.equal(destinoDeRegreso(malo), '/', String(malo));
  assert.equal(origenParaEnlaces('reserva.example', ['reserva.example'], 'https://reserva.example'), 'https://reserva.example');
  assert.throws(() => origenParaEnlaces('malo.example', ['reserva.example'], 'https://reserva.example'), { code: 'HOST_NOT_ALLOWED' });
  const ataque = `"><script>alert(1)</script>`;
  assert.equal(escaparPara('atributo', ataque), '&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;');
  assert.equal(escaparPara('parametro-url', 'a&b=c'), 'a%26b%3Dc');
  assert.ok(!escaparPara('json-en-script', '</script>').includes('</'));
  assert.throws(() => escaparPara('href', 'javascript:alert(1)'), { code: 'ESCAPE_CONTEXT_UNKNOWN' });
});

test('el registro de riesgos exige dueño y apetito, y ordena las brechas del perfil', () => {
  const base = { id: 'R1', descripcion: 'Robo de la clave del proveedor de pagos', dueno: 'finanzas', apetito: 'bajo', probabilidad: 2, impacto: 5, tratamiento: 'aceptar', revisadoEn: '2026-12-01' };
  assert.throws(() => revisarGobierno({ riesgos: [{ ...base, dueno: '' }], perfil: {}, proveedoresCriticos: [], canalDivulgacion: 'SECURITY.md' }, { hoy: '2026-12-22' }), { code: 'RISK_INCOMPLETE' });
  const r = revisarGobierno({
    riesgos: [base, { ...base, id: 'R2', apetito: 'alto', revisadoEn: '2026-01-10' }],
    perfil: { gobernar: { actual: 1, objetivo: 3 }, proteger: { actual: 2, objetivo: 3 }, detectar: { actual: 2, objetivo: 2 } },
    proveedoresCriticos: [{ nombre: 'pagos', planDeSalida: 'manual 43' }, { nombre: 'mensajeria' }],
    canalDivulgacion: null,
  }, { hoy: '2026-12-22' });
  assert.deepEqual(r.hallazgos.map(h => h.problema), ['aceptado-sobre-el-apetito-sin-firma', 'sin-revisar', 'sin-plan-de-salida', 'sin-canal-de-divulgacion']);
  assert.deepEqual(r.brechas.map(b => b.funcion), ['gobernar', 'proteger']);
});
