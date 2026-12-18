// Proveedores externos (contrato ENG-018). Toda integración (pagos, mensajería, mapas)
// declara un contrato: dominio, ambiente, referencia del secreto (nunca el secreto),
// tiempo límite, reintentos acotados, cortacircuito y en qué estado está el proveedor:
// sintético, sandbox, certificado o producción. El cliente cumple ese contrato en cada
// llamada. El adaptador es inyectado: el taller no se conecta a ningún proveedor real.

const error = (code, message, extra = {}) => Object.assign(new Error(message), { code, ...extra });

export const AMBIENTES = ['local', 'staging', 'produccion'];
// Estados en orden: se avanza de uno en uno y cada paso exige su evidencia.
export const ESTADOS = ['sintetico', 'sandbox', 'certificado', 'produccion'];
const EVIDENCIA_PARA = { sandbox: 'prueba-en-sandbox', certificado: 'certificacion-del-proveedor', produccion: 'aprobacion-de-salida' };
// Nombres de campo que delatan un secreto escrito dentro del contrato.
const CAMPOS_SECRETOS = /^(clave|secreto|password|contrasena|token|api[-_]?key|apikey|private[-_]?key)$/i;
const REFERENCIA = /^secretos\/([a-z0-9-]+)\/(local|staging|produccion)\/([a-z0-9-]+)$/;

function buscarSecretos(valor, ruta = []) {
  if (!valor || typeof valor !== 'object') return [];
  return Object.entries(valor).flatMap(([k, v]) => {
    if (CAMPOS_SECRETOS.test(k) && typeof v === 'string') return [[...ruta, k].join('.')];
    if (k === 'valor' && ruta.at(-1) === 'secreto') return [[...ruta, k].join('.')];
    return buscarSecretos(v, [...ruta, k]);
  });
}

/** Valida y congela el contrato de un proveedor. */
export function declararProveedor(c) {
  const directos = buscarSecretos(c);
  if (directos.length) throw error('PROVIDER_DIRECT_SECRET', `El contrato contiene un secreto en ${directos.join(', ')}; use una referencia`);
  if (!c.dominio || !c.proveedor) throw error('PROVIDER_FIELDS_REQUIRED', 'El contrato necesita dominio y proveedor');
  if (!AMBIENTES.includes(c.ambiente)) throw error('PROVIDER_ENVIRONMENT_INVALID', `Ambiente desconocido: ${c.ambiente}`);
  if (!ESTADOS.includes(c.estado)) throw error('PROVIDER_STATE_INVALID', `Estado desconocido: ${c.estado}`);
  const ref = REFERENCIA.exec(c.secreto?.referencia ?? '');
  if (!ref) throw error('PROVIDER_SECRET_REFERENCE_INVALID', 'La referencia del secreto debe tener la forma secretos/<dominio>/<ambiente>/<nombre>');
  // Una clave de staging en producción (o al revés) es uno de los errores más caros.
  if (ref[2] !== c.ambiente) throw error('PROVIDER_SECRET_ENV_MISMATCH', `El secreto es de ${ref[2]} y el proveedor corre en ${c.ambiente}`);
  if (!(c.timeoutMs >= 10 && c.timeoutMs <= 30_000)) throw error('PROVIDER_TIMEOUT_INVALID', 'El tiempo límite va de 10 ms a 30 s');
  if (!(Number.isSafeInteger(c.reintentos?.max) && c.reintentos.max >= 0 && c.reintentos.max <= 5))
    throw error('PROVIDER_RETRY_UNBOUNDED', 'Los reintentos deben tener un máximo entre 0 y 5');
  if (!(c.cortacircuito?.umbralFallos >= 1 && c.cortacircuito?.enfriamientoMs >= 1))
    throw error('PROVIDER_CIRCUIT_REQUIRED', 'Declare el cortacircuito: umbral de fallos y enfriamiento');
  if (c.ambiente === 'produccion') {
    if (ESTADOS.indexOf(c.estado) < ESTADOS.indexOf('certificado'))
      throw error('PROVIDER_NOT_CERTIFIED', `Un proveedor ${c.estado} no se habilita en producción`);
    if (!c.aprobacion?.referencia || !c.aprobacion?.fecha)
      throw error('PROVIDER_APPROVAL_REQUIRED', 'Producción exige una aprobación con referencia y fecha');
  }
  return Object.freeze(structuredClone(c));
}

/** Avanza el estado un paso, con la evidencia que ese paso exige. Una prueba sintética
 *  nunca cuenta como sandbox ni como certificación. */
export function promover(contrato, nuevo, evidencia) {
  const de = ESTADOS.indexOf(contrato.estado), a = ESTADOS.indexOf(nuevo);
  if (a !== de + 1) throw error('PROVIDER_STATE_SKIP', `De ${contrato.estado} solo se pasa a ${ESTADOS[de + 1] ?? 'ninguno'}`);
  if (evidencia?.tipo === 'prueba-sintetica') throw error('PROVIDER_SYNTHETIC_NOT_EVIDENCE', 'Una prueba sintética no es evidencia de sandbox ni de certificación');
  if (evidencia?.tipo !== EVIDENCIA_PARA[nuevo] || !evidencia.referencia || !evidencia.fecha)
    throw error('PROVIDER_EVIDENCE_REQUIRED', `Pasar a ${nuevo} exige evidencia «${EVIDENCIA_PARA[nuevo]}» con referencia y fecha`);
  return declararProveedor({ ...structuredClone(contrato), estado: nuevo, evidencias: [...(contrato.evidencias ?? []), evidencia] });
}

const dormir = ms => new Promise(r => setTimeout(r, ms));

/** Cliente que cumple el contrato. `resolverSecreto` traduce la referencia en el momento
 *  de llamar; `adaptador(operacion, datos, contexto)` habla con el proveedor. Un error con
 *  `transitorio: true` se reintenta; cualquier otro, no. */
export function crearCliente({ contrato, resolverSecreto, adaptador, reloj = Date.now, esperar = dormir }) {
  const { timeoutMs, reintentos, cortacircuito } = contrato;
  const circuito = { estado: 'cerrado', fallos: 0, abiertoEn: 0 };
  const registro = [];

  const conTiempoLimite = promesa => {
    let temporizador;
    const limite = new Promise((_, rechazar) => { temporizador = setTimeout(() => rechazar(error('PROVIDER_TIMEOUT', `Sin respuesta en ${timeoutMs} ms`, { transitorio: true })), timeoutMs); });
    return Promise.race([promesa, limite]).finally(() => clearTimeout(temporizador));
  };
  const fallo = () => {
    circuito.fallos++;
    if (circuito.estado === 'semiabierto' || circuito.fallos >= cortacircuito.umbralFallos)
      Object.assign(circuito, { estado: 'abierto', abiertoEn: reloj() });
  };

  return {
    async llamar(operacion, datos, { claveIdempotente } = {}) {
      if (!claveIdempotente) throw error('PROVIDER_IDEMPOTENCY_KEY_REQUIRED', 'Cada llamada lleva una clave idempotente');
      // Abierto: no se llama. Pasado el enfriamiento, se permite una sola prueba.
      if (circuito.estado === 'abierto') {
        if (reloj() - circuito.abiertoEn < cortacircuito.enfriamientoMs) {
          registro.push({ operacion, claveIdempotente, resultado: 'PROVIDER_CIRCUIT_OPEN', intentos: 0 });
          throw error('PROVIDER_CIRCUIT_OPEN', `El circuito de ${contrato.proveedor} está abierto`);
        }
        circuito.estado = 'semiabierto';
      }
      const secreto = await resolverSecreto(contrato.secreto.referencia);
      let intento = 0;
      for (;;) {
        intento++;
        try {
          const respuesta = await conTiempoLimite(Promise.resolve().then(() => adaptador(operacion, datos, { secreto, claveIdempotente, intento })));
          Object.assign(circuito, { estado: 'cerrado', fallos: 0 });
          registro.push({ operacion, claveIdempotente, resultado: 'ok', intentos: intento });
          return respuesta;
        } catch (e) {
          const transitorio = e.transitorio === true;
          if (transitorio) fallo();
          if (!transitorio || intento > reintentos.max || circuito.estado === 'abierto') {
            // El registro guarda el código, nunca el secreto ni los datos enviados.
            registro.push({ operacion, claveIdempotente, resultado: e.code ?? 'PROVIDER_ERROR', intentos: intento });
            throw error(e.code ?? 'PROVIDER_ERROR', e.message, { transitorio, intentos: intento });
          }
          await esperar((reintentos.esperaBaseMs ?? 100) * 2 ** (intento - 1));
        }
      }
    },
    circuito: () => ({ ...circuito }),
    registro: () => registro.map(r => ({ ...r })),
  };
}
