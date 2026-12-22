// Claves con versión y propósito único (contrato ENG-030). Una sola clave para todo hace que
// una fuga lo comprometa todo y que rotarla sea imposible. Aquí cada clave maestra tiene un
// identificador (kid) y de ella se deriva con HKDF una subclave distinta por propósito:
// cifrar campos, firmar huellas. La aleatoriedad viene de node:crypto, nunca de Math.random.
// El material vive en memoria; en producción lo guarda un servicio de claves (KMS).
import { hkdfSync, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const error = (code, message, extra = {}) => Object.assign(new Error(message), { code, ...extra });
export const PROPOSITOS = Object.freeze(['campos', 'huellas']);

/** Anillo de claves: la vigente cifra o firma; las anteriores solo descifran o verifican
 *  hasta que se retiran. */
export function crearAnillo({ maestras = { 'k-1': randomBytes(32) }, vigente = 'k-1' } = {}) {
  const claves = new Map(Object.entries(maestras));
  for (const [kid, material] of claves)
    if (!Buffer.isBuffer(material) || material.length < 32) throw error('CRYPTO_KEY_WEAK', `La clave ${kid} necesita 32 bytes aleatorios`);
  if (!claves.has(vigente)) throw error('CRYPTO_KEY_UNKNOWN', `No existe la clave ${vigente}`);
  let actual = vigente;
  const subclave = (kid, proposito) => {
    if (!PROPOSITOS.includes(proposito)) throw error('CRYPTO_KEY_PURPOSE', `Propósito no declarado: ${proposito}`);
    const material = claves.get(kid);
    if (!material) throw error('CRYPTO_KEY_UNKNOWN', `No existe la clave ${kid}`);
    return Buffer.from(hkdfSync('sha256', material, Buffer.alloc(0), `cobria:${proposito}:${kid}`, 32));
  };
  return {
    vigente: () => actual,
    subclave,
    /** Rotar: la clave nueva pasa a vigente; las viejas siguen para descifrar. */
    rotar(kid, material = randomBytes(32)) {
      if (claves.has(kid)) throw error('CRYPTO_KEY_EXISTS', `La clave ${kid} ya existe`);
      if (!Buffer.isBuffer(material) || material.length < 32) throw error('CRYPTO_KEY_WEAK', 'La clave necesita 32 bytes aleatorios');
      claves.set(kid, material); actual = kid;
    },
    /** Retirar borra el material: lo cifrado con esa clave queda ilegible (borrado
     *  criptográfico). Por eso antes se recifra lo que siga en uso. */
    retirar(kid) {
      if (kid === actual) throw error('CRYPTO_KEY_IN_USE', 'No se retira la clave vigente');
      claves.delete(kid);
    },
    kids: () => [...claves.keys()],
  };
}

/** Forma canónica: claves ordenadas y sin espacios, para que el mismo dato dé siempre los
 *  mismos bytes. */
export function formaCanonica(valor) {
  if (Array.isArray(valor)) return `[${valor.map(formaCanonica).join(',')}]`;
  if (valor && typeof valor === 'object') return `{${Object.keys(valor).sort().map(k => `${JSON.stringify(k)}:${formaCanonica(valor[k])}`).join(',')}}`;
  return JSON.stringify(valor);
}

/** Huella con clave contra manipulación: quien reescribe el dato puede recalcular un
 *  SHA-256, pero no un HMAC sin la clave. Lleva el kid para verificar tras rotar. */
export function huellaConClave(anillo, valor, kid = anillo.vigente()) {
  return `${kid}.${createHmac('sha256', anillo.subclave(kid, 'huellas')).update(formaCanonica(valor)).digest('base64url')}`;
}
export function verificarHuella(anillo, valor, huella) {
  const [kid] = String(huella).split('.');
  let esperada;
  try { esperada = huellaConClave(anillo, valor, kid); } catch { return false; }
  const a = Buffer.from(esperada), b = Buffer.from(String(huella));
  return a.length === b.length && timingSafeEqual(a, b);
}
