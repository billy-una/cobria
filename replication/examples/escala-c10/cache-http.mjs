// Caché HTTP y plazos (contrato ENG-032). Cada recurso declara quién puede guardar su
// respuesta y por cuánto tiempo. El error caro es dejar que una CDN guarde una respuesta con
// ámbito: el siguiente visitante recibe los datos de otra reserva. Una respuesta que no
// cambió no se vuelve a enviar: la ETag sale de la revisión y una petición condicional
// recibe 304. Además, una petición tiene un plazo total que se reparte entre los pasos y se
// respeta `Retry-After` sin pasarse de ese plazo.
import { createHash } from 'node:crypto';

const error = (code, message, extra = {}) => Object.assign(new Error(message), { code, ...extra });

// Cada tipo produce una cabecera Cache-Control fija; no se escriben a mano en cada ruta.
const TIPOS = Object.freeze({
  'publico-inmutable': ({ maxAge = 31_536_000 }) => `public, max-age=${maxAge}, immutable`,
  'publico-breve': ({ maxAge = 60 }) => `public, max-age=${maxAge}, must-revalidate`,
  'privado-revalidar': () => 'private, no-cache',
  sensible: () => 'no-store',
});

/** Declara la política de cada ruta. Una ruta con ámbito (datos de una reserva o una
 *  persona) nunca puede ser pública. */
export function declararPoliticas(rutas) {
  const politicas = new Map();
  for (const [ruta, p] of Object.entries(rutas ?? {})) {
    if (!TIPOS[p?.tipo]) throw error('CACHE_POLICY_INVALID', `Tipo de caché desconocido en ${ruta}: ${p?.tipo}`, { ruta });
    if (p.conAmbito && p.tipo.startsWith('publico')) throw error('CACHE_SCOPED_PUBLIC', `${ruta} tiene ámbito y no puede guardarse en una caché compartida`, { ruta });
    politicas.set(ruta, Object.freeze({ ...p, ruta }));
  }
  return {
    /** La política de una ruta. Una ruta sin política no responde: falla cerrada. */
    de(ruta) {
      const p = politicas.get(ruta);
      if (!p) throw error('CACHE_POLICY_MISSING', `La ruta ${ruta} no declara su política de caché`, { ruta });
      return p;
    },
    rutas: () => [...politicas.keys()],
  };
}

export function cabecerasDeCache(politica) {
  const c = { 'cache-control': TIPOS[politica.tipo](politica) };
  // Una respuesta que depende de la sesión lo declara, para que nadie la reutilice entre personas.
  if (politica.conAmbito) c.vary = 'Cookie, Authorization';
  return c;
}

/** ETag fuerte derivada del ámbito, el id y la revisión: cambia solo si cambia el dato, y
 *  dos reservas con la misma revisión no comparten ETag. */
export function etagDesdeRevision({ ambito, id, revision }) {
  if (!ambito || !id || !Number.isSafeInteger(revision)) throw error('CACHE_ETAG_CONTEXT', 'La ETag necesita ámbito, id y revisión');
  return `"r${revision}-${createHash('sha256').update(`${ambito}\u0000${id}\u0000${revision}`).digest('base64url').slice(0, 16)}"`;
}

const coincideEtag = (ifNoneMatch, etag) => String(ifNoneMatch ?? '').split(',').map(e => e.trim().replace(/^W\//, ''))
  .some(e => e === '*' || e === etag);

/** Responde un GET: 304 sin cuerpo si la ETag que trae el cliente sigue vigente; 200 con
 *  cuerpo, ETag y Cache-Control en otro caso. */
export function responderGet(politicas, { ruta, recurso, ifNoneMatch }) {
  const politica = politicas.de(ruta);
  const cabeceras = cabecerasDeCache(politica);
  if (politica.tipo === 'sensible') return { estado: 200, cabeceras, cuerpo: recurso.cuerpo };
  const etag = etagDesdeRevision(recurso);
  cabeceras.etag = etag;
  if (coincideEtag(ifNoneMatch, etag)) return { estado: 304, cabeceras };
  return { estado: 200, cabeceras, cuerpo: recurso.cuerpo };
}

/** Plazo total de una petición. Cada paso recibe lo que queda, no un tiempo propio: si el
 *  cliente se rinde a los 3 s, el proveedor no debería seguir trabajando a los 10. */
export function crearPlazo({ totalMs, reloj = Date.now }) {
  const vence = reloj() + totalMs;
  return {
    restante: () => Math.max(0, vence - reloj()),
    /** Cabecera para el siguiente servicio: el plazo viaja con la petición. */
    cabecera: () => ({ 'x-plazo-ms': String(Math.max(0, vence - reloj())) }),
    exigir(minimoMs, paso) {
      const queda = vence - reloj();
      if (queda < minimoMs) throw error('DEADLINE_EXCEEDED', `No queda tiempo para ${paso}: ${Math.max(0, queda)} ms de ${minimoMs} necesarios`, { paso, queda: Math.max(0, queda) });
      return queda;
    },
  };
}

/** Retry-After en segundos o como fecha HTTP. Devuelve milisegundos de espera. */
export function interpretarRetryAfter(valor, ahora) {
  if (valor === undefined || valor === null || valor === '') return null;
  if (/^\d+$/.test(String(valor))) return Number(valor) * 1000;
  const fecha = Date.parse(valor);
  if (Number.isNaN(fecha)) throw error('RETRY_AFTER_INVALID', `Retry-After no válido: ${valor}`);
  return Math.max(0, fecha - ahora);
}

/** ¿Se reintenta? Solo errores transitorios (429, 503, 502, 504), con la espera mayor entre
 *  la propia y la que pide el servidor, y solo si cabe en el plazo. */
export function decidirReintento({ estado, retryAfter, intento, plazo, ahora, baseMs = 200, maxIntentos = 4 }) {
  if (![429, 502, 503, 504].includes(estado)) return { reintentar: false, motivo: 'no-transitorio' };
  if (intento >= maxIntentos) return { reintentar: false, motivo: 'intentos-agotados' };
  const propia = baseMs * 2 ** intento;
  const pedida = interpretarRetryAfter(retryAfter, ahora) ?? 0;
  const esperaMs = Math.max(propia, pedida);
  if (esperaMs >= plazo.restante()) return { reintentar: false, motivo: 'excede-plazo', esperaMs };
  return { reintentar: true, esperaMs };
}

/** Idas y vueltas antes del primer byte de la respuesta, en una conexión nueva. */
export function idasYVueltas({ protocolo, reanudacion = false }) {
  const tabla = { 'http1.1-tls1.3': 3, 'http2-tls1.3': 3, http3: reanudacion ? 1 : 2 };
  if (!(protocolo in tabla)) throw error('NET_PROTOCOL_UNKNOWN', `Protocolo desconocido: ${protocolo}`);
  // TCP (1) + TLS 1.3 (1) + petición (1); QUIC une transporte y cifrado (1) + petición (1);
  // con 0-RTT la petición viaja con el primer paquete.
  return tabla[protocolo];
}

/** 0-RTT se puede repetir por un atacante: solo para métodos que no cambian nada. */
export const permitir0RTT = metodo => ['GET', 'HEAD', 'OPTIONS'].includes(metodo);

/** Tiempo aproximado de una descarga: idas y vueltas más bytes entre ancho de banda. */
export function tiempoDescargaMs({ bytes, anchoMbps, rttMs, idas }) {
  return idas * rttMs + (bytes * 8) / (anchoMbps * 1000);
}
