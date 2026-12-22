// Prueba. ENG-032: cada ruta declara su caché; una respuesta con ámbito nunca es pública;
// la ETag sale de la revisión y una petición condicional sin cambios recibe 304; el plazo
// total se respeta, también con Retry-After.
import test from 'node:test';
import assert from 'node:assert/strict';
import { declararPoliticas, responderGet, etagDesdeRevision, crearPlazo, decidirReintento, interpretarRetryAfter,
  idasYVueltas, permitir0RTT, tiempoDescargaMs } from '../cache-http.mjs';

const RUTAS = {
  '/assets/app.3f9c.js': { tipo: 'publico-inmutable' },
  '/especies': { tipo: 'publico-breve', maxAge: 300 },
  '/api/observaciones': { tipo: 'privado-revalidar', conAmbito: true },
  '/api/cuenta': { tipo: 'sensible', conAmbito: true },
};
const obs = { ambito: 'reserva-sur', id: 'obs-1', revision: 4, cuerpo: '{"cantidad":3}' };

test('caso adverso: una ruta con ámbito marcada pública no se acepta', () => {
  assert.throws(() => declararPoliticas({ ...RUTAS, '/api/reservas': { tipo: 'publico-breve', conAmbito: true } }), { code: 'CACHE_SCOPED_PUBLIC' });
  assert.throws(() => declararPoliticas({ '/x': { tipo: 'para-siempre' } }), { code: 'CACHE_POLICY_INVALID' });
  // Una ruta sin política falla cerrada en lugar de responder con la caché por defecto.
  assert.throws(() => responderGet(declararPoliticas(RUTAS), { ruta: '/api/nueva', recurso: obs }), { code: 'CACHE_POLICY_MISSING' });
});

test('cada tipo produce su cabecera, y lo que depende de la sesión declara Vary', () => {
  const p = declararPoliticas(RUTAS);
  const r = ruta => responderGet(p, { ruta, recurso: obs }).cabeceras;
  assert.equal(r('/assets/app.3f9c.js')['cache-control'], 'public, max-age=31536000, immutable');
  assert.equal(r('/especies')['cache-control'], 'public, max-age=300, must-revalidate');
  assert.deepEqual([r('/api/observaciones')['cache-control'], r('/api/observaciones').vary], ['private, no-cache', 'Cookie, Authorization']);
  assert.equal(r('/api/cuenta')['cache-control'], 'no-store');
  assert.equal(r('/api/cuenta').etag, undefined);
});

test('la revisión sin cambios responde 304 sin cuerpo; la nueva revisión, 200', () => {
  const p = declararPoliticas(RUTAS);
  const primera = responderGet(p, { ruta: '/api/observaciones', recurso: obs });
  assert.equal(primera.estado, 200);
  const otra = responderGet(p, { ruta: '/api/observaciones', recurso: obs, ifNoneMatch: primera.cabeceras.etag });
  assert.deepEqual([otra.estado, otra.cuerpo], [304, undefined]);
  assert.equal(responderGet(p, { ruta: '/api/observaciones', recurso: obs, ifNoneMatch: `W/${primera.cabeceras.etag}` }).estado, 304);
  assert.equal(responderGet(p, { ruta: '/api/observaciones', recurso: { ...obs, revision: 5 }, ifNoneMatch: primera.cabeceras.etag }).estado, 200);
  // Dos reservas con la misma revisión no comparten ETag.
  assert.notEqual(etagDesdeRevision(obs), etagDesdeRevision({ ...obs, ambito: 'reserva-norte' }));
});

test('el plazo total se reparte entre pasos y se propaga', () => {
  let ahora = 0;
  const plazo = crearPlazo({ totalMs: 3000, reloj: () => ahora });
  ahora = 2200;
  assert.deepEqual(plazo.cabecera(), { 'x-plazo-ms': '800' });
  assert.equal(plazo.exigir(500, 'consultar al proveedor'), 800);
  ahora = 2700;
  assert.throws(() => plazo.exigir(500, 'consultar al proveedor'), e => e.code === 'DEADLINE_EXCEEDED' && e.queda === 300);
});

test('Retry-After se respeta, pero no si se pasa del plazo', () => {
  const ahora = Date.UTC(2026, 11, 22, 12);
  assert.equal(interpretarRetryAfter('2', ahora), 2000);
  assert.equal(interpretarRetryAfter(new Date(ahora + 5000).toUTCString(), ahora), 5000);
  const plazo = crearPlazo({ totalMs: 4000, reloj: () => ahora });
  assert.deepEqual(decidirReintento({ estado: 503, retryAfter: '2', intento: 0, plazo, ahora }), { reintentar: true, esperaMs: 2000 });
  assert.equal(decidirReintento({ estado: 429, retryAfter: '10', intento: 0, plazo, ahora }).motivo, 'excede-plazo');
  assert.equal(decidirReintento({ estado: 400, intento: 0, plazo, ahora }).motivo, 'no-transitorio');
  assert.equal(decidirReintento({ estado: 503, intento: 4, plazo, ahora }).motivo, 'intentos-agotados');
});

test('red: idas y vueltas por protocolo, 0-RTT solo idempotente y tiempo de descarga', () => {
  assert.equal(idasYVueltas({ protocolo: 'http2-tls1.3' }), 3);
  assert.equal(idasYVueltas({ protocolo: 'http3' }), 2);
  assert.equal(idasYVueltas({ protocolo: 'http3', reanudacion: true }), 1);
  assert.deepEqual(['GET', 'POST', 'PUT'].map(permitir0RTT), [true, false, false]);
  // 500 kB con 10 Mbps y 150 ms de ida y vuelta: las idas y vueltas pesan casi tanto como los bytes.
  assert.equal(tiempoDescargaMs({ bytes: 500_000, anchoMbps: 10, rttMs: 150, idas: 3 }), 850);
});
