// Pruebas del contrato ENG-012: cabeceras, SRI, CORS, subidas en cuarentena, política
// por ambiente y un caso negativo de aislamiento por endpoint.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { evaluarCabeceras, parsearCsp, generarNonce, politicaEstricta, calcularIntegridad, verificarSri, crearCors } from '../cabeceras.mjs';
import { crearCuarentena, analizadorDemostrativo, detectarTipo } from '../subidas.mjs';
import { probarAislamiento } from '../aislamiento.mjs';
import { crearServicioPatrullas, casosPatrullas, ENDPOINTS } from '../servicio-patrullas.mjs';
import { evaluarPolitica, evaluarAuditoria } from '../politica-seguridad.mjs';

const codigos = r => r.hallazgos.map(h => h.code);
const completas = nonce => ({
  'Content-Security-Policy': politicaEstricta({ nonce }),
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
});

test('una política con nonce pasa la revisión de cabeceras', () => {
  const r = evaluarCabeceras(new Headers(completas(generarNonce())));
  assert.deepEqual(r, { ok: true, hallazgos: [] });
});

test("'unsafe-inline' se detecta también cuando llega por default-src", () => {
  const r = evaluarCabeceras({ 'content-security-policy': "default-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'" });
  assert.ok(codigos(r).includes('HEADERS_CSP_UNSAFE_INLINE'));
  assert.equal(r.hallazgos.filter(h => h.code === 'HEADERS_CSP_UNSAFE_INLINE').length, 2); // script y style
  assert.ok(codigos(r).includes('HEADERS_HSTS_WEAK'));
});

test('faltar la CSP, nosniff o Referrer-Policy deja hallazgos con código', () => {
  const r = evaluarCabeceras({});
  assert.deepEqual(codigos(r), ['HEADERS_CSP_MISSING', 'HEADERS_HSTS_WEAK', 'HEADERS_NOSNIFF_MISSING', 'HEADERS_REFERRER_MISSING']);
  assert.deepEqual(parsearCsp("img-src a; img-src b").get('img-src'), ['a']);
  assert.throws(() => politicaEstricta({ nonce: 'corto' }), { code: 'HEADERS_NONCE_INVALID' });
});

test('SRI exige integrity válido solo en recursos de otro origen', () => {
  const integridad = calcularIntegridad(Buffer.from('console.log(1)'));
  assert.match(integridad, /^sha384-/);
  const r = verificarSri([
    { src: '/app.js' },
    { src: 'https://cdn.example.org/a.js', integrity: integridad },
    { src: 'https://cdn.example.org/b.js' },
    { src: 'https://cdn.example.org/c.js', integrity: 'md5-abc' },
  ], 'https://reservas.example.org');
  assert.deepEqual(codigos(r), ['SRI_MISSING', 'SRI_INVALID']);
});

test('CORS responde solo a orígenes del ambiente y rechaza comodín y localhost en producción', () => {
  const origenes = { desarrollo: ['http://localhost:5173'], produccion: ['https://reservas.example.org'] };
  const cors = crearCors({ ambiente: 'produccion', origenes });
  assert.equal(cors.cabeceras('https://reservas.example.org')['Access-Control-Allow-Origin'], 'https://reservas.example.org');
  assert.equal(cors.cabeceras('https://atacante.example.net'), null);
  assert.equal(cors.cabeceras('http://localhost:5173'), null);
  assert.throws(() => crearCors({ ambiente: 'produccion', origenes: { produccion: ['*'] } }), { code: 'CORS_WILDCARD_FORBIDDEN' });
  assert.throws(() => crearCors({ ambiente: 'produccion', origenes: { produccion: ['http://localhost:3000'] } }), { code: 'CORS_LOCAL_ORIGIN_IN_PRODUCTION' });
  assert.throws(() => crearCors({ ambiente: 'qa', origenes }), { code: 'CORS_ENVIRONMENT_UNKNOWN' });
});

const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
const pdf = texto => Buffer.from(`%PDF-1.7\n${texto}\n%%EOF`, 'latin1');
const cuarentena = () => crearCuarentena({ tamanoMaximo: 1024, tiposPermitidos: ['image/png', 'application/pdf'], analizar: analizadorDemostrativo });
const quien = { actorId: 'guardaparque-1', ambito: 'reserva-sur' };

test('una subida no se descarga hasta que el análisis la libera', async () => {
  const c = cuarentena();
  const { id, estado } = await c.recibir({ ...quien, nombre: '../../foto.png', bytes: PNG });
  assert.equal(estado, 'cuarentena');
  await assert.rejects(c.descargar(id, quien), { code: 'UPLOAD_NOT_RELEASED' });
  assert.equal((await c.liberar(id)).estado, 'disponible');
  const archivo = await c.descargar(id, quien);
  assert.equal(archivo.cabeceras['Content-Type'], 'image/png');
  assert.match(archivo.cabeceras['Content-Disposition'], /^attachment; filename="\.\._\.\._foto\.png"$/);
  // Otra reserva no ve el archivo, ni siquiera sabe que existe.
  await assert.rejects(c.descargar(id, { actorId: 'x', ambito: 'reserva-norte' }), { code: 'UPLOAD_NOT_FOUND' });
});

test('el tipo sale del contenido y el analizador rechaza un PDF con acciones', async () => {
  const c = cuarentena();
  assert.equal(detectarTipo(PNG), 'image/png');
  await assert.rejects(c.recibir({ ...quien, nombre: 'a.png', bytes: Buffer.from('<script>') }), { code: 'UPLOAD_TYPE_NOT_ALLOWED' });
  await assert.rejects(c.recibir({ ...quien, nombre: 'a.pdf', tipoDeclarado: 'image/png', bytes: pdf('') }), { code: 'UPLOAD_TYPE_MISMATCH' });
  await assert.rejects(c.recibir({ ...quien, bytes: Buffer.alloc(2000, 0x89) }), { code: 'UPLOAD_TOO_LARGE' });
  await assert.rejects(c.recibir({ ambito: 'reserva-sur', bytes: PNG }), { code: 'UPLOAD_IDENTITY_REQUIRED' });
  const { id } = await c.recibir({ ...quien, nombre: 'informe.pdf', bytes: pdf('/OpenAction << /S /JavaScript >>') });
  assert.deepEqual(await c.liberar(id), { id, estado: 'rechazado', motivo: 'PDF con acciones automáticas' });
  await assert.rejects(c.descargar(id, quien), { code: 'UPLOAD_NOT_RELEASED' });
});

const aislar = servicio => probarAislamiento({
  endpoints: casosPatrullas,
  llamar: servicio.llamar,
  crear: servicio.crear,
  rutaPropia: id => `/patrullas/${id}`,
  inquilinos: ['reserva-sur', 'reserva-norte'],
  declarados: servicio.endpoints,
});

test('cada endpoint del servicio correcto rechaza al otro inquilino', async () => {
  const r = await aislar(crearServicioPatrullas());
  assert.equal(r.ok, true);
  assert.deepEqual(r.casos.map(c => c.endpoint), ENDPOINTS);
  assert.deepEqual(r.casos.map(c => c.estado), [404, 200, 404, 404]);
});

test('olvidar el ámbito en un endpoint se detecta como fuga', async () => {
  for (const endpoint of ENDPOINTS) {
    const r = await aislar(crearServicioPatrullas({ olvidarAmbitoEn: [endpoint] }));
    assert.equal(r.ok, false, endpoint);
    assert.equal(r.code, 'ISOLATION_LEAK');
    assert.deepEqual(r.fallas, [endpoint]);
  }
});

test('un endpoint sin caso negativo cuenta como falla de cobertura', async () => {
  const servicio = crearServicioPatrullas();
  const r = await probarAislamiento({
    endpoints: casosPatrullas.slice(0, 2), llamar: servicio.llamar, crear: servicio.crear,
    rutaPropia: id => `/patrullas/${id}`, inquilinos: ['reserva-sur', 'reserva-norte'], declarados: servicio.endpoints,
  });
  assert.equal(r.code, 'ISOLATION_ENDPOINT_UNTESTED');
  assert.deepEqual(r.sinProbar, ['actualizar', 'borrar']);
  await assert.rejects(probarAislamiento({ endpoints: [], inquilinos: ['a', 'a'] }), { code: 'ISOLATION_TENANTS_INVALID' });
});

test('la política del taller marca la rotación vencida y deja la intrusión pendiente', async () => {
  const declaracion = JSON.parse(await readFile(new URL('../seguridad.json', import.meta.url), 'utf8'));
  const r = evaluarPolitica(declaracion);
  assert.equal(r.porAmbiente.produccion.ok, true);
  assert.deepEqual(r.porAmbiente.desarrollo.hallazgos.map(h => h.code), ['POLICY_SECRET_ROTATION_OVERDUE']);
  assert.deepEqual(r.pendientesExternos, [{ ambiente: 'produccion', pendiente: 'prueba de intrusión externa' }]);
  const mala = evaluarPolitica({ fechaRevision: '2026-12-08', ambientes: { produccion: {
    secretos: [{ nombre: 'X', valor: 'no', rotadoEl: 'ayer', diasMaximos: 30 }], atestacion: { aplica: true },
  } } });
  assert.deepEqual(mala.porAmbiente.produccion.hallazgos.map(h => h.code), [
    'POLICY_MFA_REQUIRED', 'POLICY_SECRET_VALUE_FORBIDDEN', 'POLICY_SECRET_DATE_INVALID', 'POLICY_DEPENDENCY_GATE_MISSING', 'POLICY_ATTESTATION_INACTIVE',
  ]);
  assert.throws(() => evaluarPolitica({}), { code: 'POLICY_DATE_INVALID' });
});

test('la puerta de dependencias bloquea desde el umbral', () => {
  const informe = { metadata: { vulnerabilities: { info: 0, low: 2, moderate: 1, high: 0, critical: 0 } } };
  assert.deepEqual(evaluarAuditoria(informe, 'high'), { ok: true, umbral: 'high', bloqueantes: 0 });
  assert.deepEqual(evaluarAuditoria(informe, 'moderate'), { ok: false, umbral: 'moderate', bloqueantes: 1, code: 'DEPENDENCY_GATE_FAILED' });
  assert.throws(() => evaluarAuditoria({}), { code: 'DEPENDENCY_REPORT_INVALID' });
});
