// Escrituras simultáneas (contrato ENG-028). Con una sola instancia en memoria, comprobar el
// cupo y descontarlo ocurre sin interrupciones. Con dos instancias del servidor y un almacén
// compartido, entre la lectura y la escritura pasa tiempo: las dos leen «queda 1 cupo», las
// dos escriben y se venden dos. La regla se comprueba y se escribe en UNA operación
// condicional del almacén; leer y después escribir es un defecto.
// El almacén se simula con una pausa asíncrona en cada operación para que la carrera ocurra
// de verdad en la prueba. No es un motor de base de datos.

const error = (code, message, extra = {}) => Object.assign(new Error(message), { code, ...extra });
const pausa = ms => new Promise(r => setTimeout(r, ms));

/** Almacén compartido con operaciones condicionales atómicas, como las de un motor real:
 *  escribir si la revisión coincide y descontar si alcanza. Cada operación tarda `pausaMs`. */
export function crearAlmacenCompartido({ pausaMs = 2 } = {}) {
  const datos = new Map();
  return {
    async leer(clave) { await pausa(pausaMs); const v = datos.get(clave); return v ? structuredClone(v) : null; },
    async escribir(clave, valor) { await pausa(pausaMs); datos.set(clave, structuredClone(valor)); },
    /** Compara y escribe en un paso: falla con STALE_REVISION si otro cambió el registro. */
    async escribirSi(clave, revisionEsperada, valor) {
      await pausa(pausaMs);
      const actual = datos.get(clave);
      if ((actual?.revision ?? 0) !== revisionEsperada) throw error('STALE_REVISION', 'Revisión obsoleta', { actual: actual?.revision ?? 0 });
      datos.set(clave, { ...structuredClone(valor), revision: revisionEsperada + 1 });
      return revisionEsperada + 1;
    },
    /** Descuenta solo si queda suficiente, en un paso: nunca baja de cero. */
    async descontarSi(clave, campo, cantidad) {
      await pausa(pausaMs);
      const actual = datos.get(clave);
      if (!actual || actual[campo] < cantidad) return { ok: false, quedan: actual?.[campo] ?? 0 };
      actual[campo] -= cantidad;
      actual.revision = (actual.revision ?? 0) + 1;
      return { ok: true, quedan: actual[campo] };
    },
  };
}

/** DEFECTO a propósito: lee, comprueba y después escribe. Dos instancias simultáneas
 *  venden el mismo cupo. Está aquí para que la prueba lo muestre fallar. */
export async function retenerLeyendoYEscribiendo(almacen, { salidaId, personas }) {
  const salida = await almacen.leer(`salida:${salidaId}`);
  if (!salida || salida.libres < personas) throw error('HOLD_NO_CAPACITY', `La salida ${salidaId} no tiene ${personas} cupos`);
  await almacen.escribir(`salida:${salidaId}`, { ...salida, libres: salida.libres - personas });
  return { ok: true };
}

/** Retención correcta: una sola operación condicional. Idempotente por id: la misma
 *  retención repetida no descuenta dos veces. */
export async function retenerCupo(almacen, { id, salidaId, personas }) {
  if (!id) throw error('HOLD_ID_REQUIRED', 'La retención lleva un id estable');
  if (!Number.isSafeInteger(personas) || personas < 1) throw error('HOLD_PEOPLE_INVALID', 'Personas debe ser un entero positivo');
  // La marca de idempotencia también es condicional: solo la primera la crea.
  try { await almacen.escribirSi(`retencion:${id}`, 0, { salidaId, personas, estado: 'procesando' }); }
  catch (e) {
    if (e.code !== 'STALE_REVISION') throw e;
    const previa = await almacen.leer(`retencion:${id}`);
    if (previa.salidaId !== salidaId || previa.personas !== personas) throw error('HOLD_ID_CONFLICT', `La retención ${id} ya existe con otro contenido`);
    return { id, repetido: true, estado: previa.estado };
  }
  const r = await almacen.descontarSi(`salida:${salidaId}`, 'libres', personas);
  const estado = r.ok ? 'retenida' : 'rechazada';
  await almacen.escribirSi(`retencion:${id}`, 1, { salidaId, personas, estado });
  if (!r.ok) throw error('HOLD_NO_CAPACITY', `La salida ${salidaId} no tiene ${personas} cupos`, { quedan: r.quedan });
  return { id, repetido: false, estado, quedan: r.quedan };
}

/** Servidor de documentos con revisión: aplica un cambio solo sobre la revisión que la
 *  persona vio. La clave idempotente se guarda en el almacén compartido, así que cualquier
 *  instancia reconoce un reenvío, incluso si llega a la vez que el original. */
export function crearServidorDocumentos(almacen) {
  const previo = async clave => almacen.leer(`clave:${clave}`);
  return {
    async aplicar({ id, revisionBase, cambios, claveIdempotencia }) {
      if (!claveIdempotencia) throw error('IDEMPOTENCY_KEY_REQUIRED', 'Cada cambio lleva su clave idempotente');
      const ya = await previo(claveIdempotencia);
      if (ya) return { id: ya.id, revision: ya.resultado, repetido: true };
      const actual = (await almacen.leer(`doc:${id}`)) ?? { revision: 0 };
      try {
        const revision = await almacen.escribirSi(`doc:${id}`, revisionBase, { ...actual, ...cambios });
        await almacen.escribirSi(`clave:${claveIdempotencia}`, 0, { id, resultado: revision });
        return { id, revision, repetido: false };
      } catch (e) {
        // El original pudo ganar mientras tanto: un reenvío no es un conflicto.
        const gano = e.code === 'STALE_REVISION' && await previo(claveIdempotencia);
        if (gano) return { id: gano.id, revision: gano.resultado, repetido: true };
        throw e;
      }
    },
  };
}
