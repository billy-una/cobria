// Avisos firmados del proveedor (contrato ENG-030). Un webhook es una petición HTTP que
// cualquiera puede enviar: si el servidor la cree sin comprobarla, un atacante marca como
// pagado lo que no se pagó. Se verifica la firma HMAC-SHA256 sobre el CUERPO CRUDO, tal cual
// llegó, antes de interpretarlo: volver a serializar el JSON cambia espacios u orden y la
// firma deja de corresponder. La comparación es en tiempo constante, la marca de tiempo
// debe estar dentro de una ventana y cada secreto tiene un identificador (kid) para poder
// rotarlo con dos secretos válidos a la vez. Solo usa node:crypto.
import { createHmac, timingSafeEqual } from 'node:crypto';

const error = (code, message, extra = {}) => Object.assign(new Error(message), { code, ...extra });
const VERIFICADOS = new WeakSet();

const firma = (secreto, t, cuerpo) => createHmac('sha256', secreto).update(`${t}.`).update(cuerpo).digest();

/** Lado del proveedor, para el taller y las pruebas: firma un cuerpo y arma la cabecera. */
export function firmarAviso({ cuerpo, secreto, kid, t }) {
  return `kid=${kid},t=${t},v1=${firma(secreto, t, Buffer.from(cuerpo)).toString('hex')}`;
}

/** ¿Este evento salió de un verificador? Lo usa pagos.mjs para no aceptar otro. */
export const esVerificado = evento => VERIFICADOS.has(evento);

export function crearVerificador({ secretos, reloj = Date.now, ventanaSegundos = 300 }) {
  const activos = new Map(Object.entries(secretos ?? {}));
  if (activos.size === 0) throw error('WEBHOOK_SECRET_REQUIRED', 'Declare al menos un secreto con su kid');
  return {
    /** Verifica y solo después interpreta. `cuerpoCrudo` son los bytes recibidos. */
    verificar(cuerpoCrudo, cabecera) {
      const partes = Object.fromEntries(String(cabecera ?? '').split(',').map(p => p.split('=')).filter(p => p.length === 2));
      const { kid, t, v1 } = partes;
      if (!kid || !/^\d{1,12}$/.test(t ?? '') || !/^[0-9a-f]{64}$/.test(v1 ?? ''))
        throw error('WEBHOOK_HEADER_INVALID', 'La cabecera de firma no tiene kid, t y v1');
      const secreto = activos.get(kid);
      if (!secreto) throw error('WEBHOOK_KEY_UNKNOWN', `No hay un secreto vigente con kid ${kid}`);
      if (Math.abs(Math.floor(reloj() / 1000) - Number(t)) > ventanaSegundos)
        throw error('WEBHOOK_TIMESTAMP_OUT_OF_WINDOW', 'El aviso está fuera de la ventana de tiempo');
      const esperada = firma(secreto, t, Buffer.isBuffer(cuerpoCrudo) ? cuerpoCrudo : Buffer.from(String(cuerpoCrudo)));
      if (!timingSafeEqual(esperada, Buffer.from(v1, 'hex'))) throw error('WEBHOOK_SIGNATURE_INVALID', 'La firma no corresponde al cuerpo');
      let evento;
      try { evento = JSON.parse(cuerpoCrudo.toString()); } catch { throw error('WEBHOOK_BODY_INVALID', 'El cuerpo firmado no es JSON'); }
      if (!evento || typeof evento !== 'object' || Array.isArray(evento)) throw error('WEBHOOK_BODY_INVALID', 'El cuerpo firmado no es un objeto');
      const verificado = Object.freeze({ ...evento, kid });
      VERIFICADOS.add(verificado);
      return verificado;
    },
    /** Rotación: se agrega el secreto nuevo, el proveedor empieza a firmar con él y, cuando
     *  ya no llegan avisos con el viejo, se retira. */
    agregar(kid, secreto) { activos.set(kid, secreto); },
    retirar(kid) { if (activos.size === 1) throw error('WEBHOOK_SECRET_REQUIRED', 'No se puede retirar el último secreto'); activos.delete(kid); },
    vigentes: () => [...activos.keys()],
  };
}
