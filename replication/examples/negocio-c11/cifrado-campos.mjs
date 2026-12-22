// Cifrado de campos sensibles (contrato ENG-030). El teléfono de una persona se guarda
// cifrado con AES-256-GCM, que cifra y autentica: si alguien cambia un byte, descifrar falla.
// El ámbito, el identificador, la revisión y el campo viajan como datos asociados: no se
// cifran, pero quedan atados al texto cifrado. Copiar el teléfono cifrado de una reserva a
// otra, o de un campo a otro, hace que descifrar falle en lugar de devolver el dato.
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { formaCanonica } from './claves.mjs';

const error = (code, message, extra = {}) => Object.assign(new Error(message), { code, ...extra });
const asociados = ({ ambito, id, revision, campo }) => {
  if (!ambito || !id || !Number.isSafeInteger(revision) || !campo) throw error('CRYPTO_CONTEXT_REQUIRED', 'Cifrar exige ámbito, id, revisión y campo');
  return Buffer.from(formaCanonica({ ambito, campo, id, revision }));
};

/** Devuelve `v1.kid.iv.cifrado.etiqueta` en base64url. El IV de 12 bytes es aleatorio en
 *  cada llamada: repetir un IV con la misma clave rompe GCM. */
export function cifrarCampo(anillo, texto, contexto) {
  const kid = anillo.vigente(), iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', anillo.subclave(kid, 'campos'), iv);
  c.setAAD(asociados(contexto));
  const cifrado = Buffer.concat([c.update(String(texto), 'utf8'), c.final()]);
  return ['v1', kid, iv.toString('base64url'), cifrado.toString('base64url'), c.getAuthTag().toString('base64url')].join('.');
}

export function descifrarCampo(anillo, sobre, contexto) {
  const [version, kid, iv, cifrado, etiqueta] = String(sobre).split('.');
  if (version !== 'v1' || !etiqueta) throw error('CRYPTO_ENVELOPE_INVALID', 'El valor cifrado no tiene el formato esperado');
  try {
    const d = createDecipheriv('aes-256-gcm', anillo.subclave(kid, 'campos'), Buffer.from(iv, 'base64url'));
    d.setAAD(asociados(contexto));
    d.setAuthTag(Buffer.from(etiqueta, 'base64url'));
    return Buffer.concat([d.update(Buffer.from(cifrado, 'base64url')), d.final()]).toString('utf8');
  } catch (e) {
    if (e.code === 'CRYPTO_CONTEXT_REQUIRED') throw e;
    // Un solo error: no se dice si falló la clave, el contexto o la integridad.
    throw error('CRYPTO_DECRYPT_FAILED', 'No se pudo descifrar el campo');
  }
}

/** ¿Hay que recifrar este valor con la clave vigente antes de retirar la vieja? */
export const necesitaRecifrar = (anillo, sobre) => String(sobre).split('.')[1] !== anillo.vigente();
export const recifrar = (anillo, sobre, contexto) => cifrarCampo(anillo, descifrarCampo(anillo, sobre, contexto), contexto);
