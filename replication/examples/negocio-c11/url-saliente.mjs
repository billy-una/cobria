// Peticiones salientes y redirecciones (contrato ENG-031). Cuando el cliente configura una
// URL a la que el sistema llamará (un aviso a su servidor, una imagen remota), un atacante
// escribe http://169.254.169.254/ o el nombre de una máquina interna y el servidor la
// consulta por él. El guardián exige https y puerto permitido, resuelve el nombre, rechaza
// toda dirección interna y devuelve la IP con la que se debe conectar, para que el nombre
// no se resuelva distinto entre comprobar y usar. Las redirecciones se vuelven a validar.
import { isIP } from 'node:net';

const error = (code, message, extra = {}) => Object.assign(new Error(message), { code, ...extra });

const IPV4_INTERNAS = [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16],
  ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 4], ['240.0.0.0', 4],
];
const aEntero = ip => ip.split('.').reduce((n, o) => n * 256 + Number(o), 0);

/** ¿Es una dirección que no debe consultarse desde fuera? IPv4, IPv6 y IPv4 dentro de IPv6. */
export function esDireccionInterna(ip) {
  const v = isIP(ip);
  if (v === 4) return IPV4_INTERNAS.some(([red, bits]) => (aEntero(ip) >>> (32 - bits)) === (aEntero(red) >>> (32 - bits)));
  if (v === 6) {
    const x = ip.toLowerCase();
    const mapeada = x.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapeada) return esDireccionInterna(mapeada[1]);
    const hex = x.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
    if (hex) { const n = parseInt(hex[1], 16) * 65536 + parseInt(hex[2], 16); return esDireccionInterna([n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.')); }
    return x === '::' || x === '::1' || /^f[cd]/.test(x) || /^fe[89ab]/.test(x) || /^ff/.test(x);
  }
  return true;
}

export function crearGuardian({ resolver, puertos = [443], maxRedirecciones = 3 }) {
  async function validar(texto) {
    let url;
    try { url = new URL(texto); } catch { throw error('URL_INVALID', 'No es una URL'); }
    if (url.protocol !== 'https:') throw error('URL_SCHEME_FORBIDDEN', 'Solo se llama por https', { esquema: url.protocol });
    if (url.username || url.password) throw error('URL_CREDENTIALS_FORBIDDEN', 'La URL no lleva usuario ni contraseña');
    const puerto = Number(url.port || 443);
    if (!puertos.includes(puerto)) throw error('URL_PORT_FORBIDDEN', `Puerto ${puerto} no permitido`);
    const host = url.hostname.replace(/^\[|\]$/g, '');
    const ips = isIP(host) ? [host] : await resolver(host);
    if (!ips.length) throw error('URL_UNRESOLVED', `${host} no resuelve`);
    const internas = ips.filter(esDireccionInterna);
    if (internas.length) throw error('URL_INTERNAL_ADDRESS', `${host} apunta a una dirección interna`, { internas });
    return { url: url.href, host, conectarA: ips[0], puerto };
  }
  return {
    validar,
    /** Sigue redirecciones validando cada destino; `pedir` recibe el destino ya validado. */
    async seguir(texto, pedir) {
      let destino = await validar(texto);
      for (let i = 0; ; i++) {
        const r = await pedir(destino);
        if (!r.location) return { ...r, destino };
        if (i + 1 > maxRedirecciones) throw error('URL_TOO_MANY_REDIRECTS', 'Demasiadas redirecciones');
        destino = await validar(new URL(r.location, destino.url).href);
      }
    },
  };
}

/** Redirección abierta: «volver a» solo acepta una ruta propia (/algo), nunca //otro,
 *  /\otro ni un esquema. Lo demás vuelve al inicio. */
export function destinoDeRegreso(valor, inicio = '/') {
  if (typeof valor !== 'string' || !/^\/(?![/\\])/.test(valor) || /[\u0000-\u001f]/.test(valor)) return inicio;
  const u = new URL(valor, 'https://propio.invalid');
  return u.origin === 'https://propio.invalid' ? u.pathname + u.search + u.hash : inicio;
}

/** Cabecera Host: los enlaces absolutos (por ejemplo, el de restablecer contraseña) usan
 *  el origen configurado, nunca el Host que mandó el cliente. */
export function origenParaEnlaces(cabeceraHost, permitidos, configurado) {
  if (!permitidos.includes(String(cabeceraHost).toLowerCase())) throw error('HOST_NOT_ALLOWED', `Host no permitido: ${cabeceraHost}`);
  return configurado;
}

const HTML = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/** Escapar según el contexto donde va el dato: texto, atributo entre comillas, parámetro
 *  de URL o dato para un script. No hay un escape que sirva para todos. */
export function escaparPara(contexto, valor) {
  const s = String(valor);
  if (contexto === 'texto' || contexto === 'atributo') return s.replace(/[&<>"']/g, c => HTML[c]);
  if (contexto === 'parametro-url') return encodeURIComponent(s);
  if (contexto === 'json-en-script') return JSON.stringify(s).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  throw error('ESCAPE_CONTEXT_UNKNOWN', `Contexto desconocido: ${contexto}; un enlace con javascript: no se arregla escapando`);
}
