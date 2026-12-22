// Registro de auditoría encadenado (contrato ENG-031). Cada entrada lleva la huella de la
// anterior, calculada con una clave que no tiene quien opera la base: quien borra,
// reordena o cambia una entrada rompe la cadena y no puede recalcularla. Un ancla publicada
// cada cierto tiempo (número y huella de la última entrada) delata que se cortó la cola.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { formaCanonica } from './claves.mjs';

const error = (code, message, extra = {}) => Object.assign(new Error(message), { code, ...extra });
const ORIGEN = 'origen';
const huella = (clave, anterior, cuerpo) => createHmac('sha256', clave).update(`${anterior}\n${formaCanonica(cuerpo)}`).digest('base64url');
const iguales = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };

export function crearAuditoria({ clave, reloj = () => new Date().toISOString() }) {
  if (!clave || clave.length < 32) throw error('AUDIT_KEY_WEAK', 'La clave de auditoría tiene al menos 32 bytes');
  const entradas = [];
  return {
    registrar({ actor, accion, objeto, detalle = {}, enNombreDe = null }) {
      if (!actor || !accion || !objeto) throw error('AUDIT_ENTRY_INCOMPLETE', 'Toda entrada dice quién, qué y sobre qué');
      const anterior = entradas.at(-1)?.huella ?? ORIGEN;
      const cuerpo = { n: entradas.length + 1, en: reloj(), actor, enNombreDe, accion, objeto, detalle };
      const entrada = Object.freeze({ ...cuerpo, anterior, huella: huella(clave, anterior, cuerpo) });
      entradas.push(entrada);
      return entrada;
    },
    anclar: () => ({ n: entradas.length, huella: entradas.at(-1)?.huella ?? ORIGEN }),
    entradas: () => entradas.map(e => ({ ...e })),
  };
}

/** Verifica una copia exportada: encadenamiento, numeración y, con ancla, que no falte la cola. */
export function verificarAuditoria(entradas, clave, ancla = null) {
  let anterior = ORIGEN;
  for (const [i, e] of entradas.entries()) {
    const { anterior: a, huella: h, ...cuerpo } = e;
    if (cuerpo.n !== i + 1 || a !== anterior || !iguales(h, huella(clave, anterior, cuerpo)))
      return { valida: false, primeraRota: i + 1, motivo: 'cadena-rota' };
    anterior = h;
  }
  if (ancla && (entradas.length < ancla.n || !iguales(entradas[ancla.n - 1]?.huella ?? ORIGEN, ancla.huella)))
    return { valida: false, primeraRota: entradas.length + 1, motivo: 'falta-la-cola' };
  return { valida: true, n: entradas.length };
}
