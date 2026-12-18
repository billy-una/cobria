// Notificaciones con preferencias y entrega auditada (contrato ENG-021). Avisar a una persona
// parece trivial hasta que llega dos veces, llega por un canal que pidió apagar, no llega y
// nadie sabe por qué, o lleva una contraseña en el texto. Aquí cada aviso pasa por una
// bandeja: decide los canales según el tipo y las preferencias, registra cada intento con su
// resultado y nunca entrega dos veces la misma clave por el mismo canal.
// Los canales se inyectan (adaptadores); el reloj también. No envía correos ni SMS reales.

const error = (code, message, extra = {}) => Object.assign(new Error(message), { code, ...extra });

export const CANALES = ['app', 'correo', 'sms'];
// Campos que un aviso nunca lleva: un correo o un SMS se reenvían, se ven en la pantalla
// bloqueada y quedan en buzones ajenos.
const PROHIBIDOS = /^(contrasena|password|token|clave|pin|tarjeta|cvv|secreto)$/i;

/** Catálogo de tipos. Un tipo transaccional (confirmación de pago, cambio de contraseña) no se
 *  puede apagar: la persona necesita saberlo. Uno informativo respeta las preferencias. */
export function declararTipos(tipos) {
  const mapa = new Map();
  for (const t of tipos) {
    if (!t.id || !Array.isArray(t.canales) || !t.canales.length) throw error('NOTIFY_TYPE_INVALID', 'Cada tipo declara id y al menos un canal');
    const desconocidos = t.canales.filter(c => !CANALES.includes(c));
    if (desconocidos.length) throw error('NOTIFY_CHANNEL_UNKNOWN', `Canal desconocido: ${desconocidos.join(', ')}`);
    if (mapa.has(t.id)) throw error('NOTIFY_TYPE_INVALID', `Tipo repetido: ${t.id}`);
    mapa.set(t.id, Object.freeze({ transaccional: false, ...t, canales: [...t.canales] }));
  }
  return mapa;
}

/** Preferencias por persona, tipo y canal. Apagar un tipo transaccional falla. */
export function crearPreferencias(tipos) {
  const datos = new Map();
  return {
    cambiar(usuarioId, tipoId, canal, activo) {
      const tipo = tipos.get(tipoId);
      if (!tipo) throw error('NOTIFY_TYPE_UNKNOWN', `Tipo desconocido: ${tipoId}`);
      if (!tipo.canales.includes(canal)) throw error('NOTIFY_CHANNEL_UNKNOWN', `${tipoId} no usa ${canal}`);
      if (tipo.transaccional && !activo) throw error('NOTIFY_PREFERENCE_LOCKED', `${tipoId} es transaccional: no se puede apagar`);
      datos.set(`${usuarioId}|${tipoId}|${canal}`, Boolean(activo));
    },
    activo: (usuarioId, tipoId, canal) => datos.get(`${usuarioId}|${tipoId}|${canal}`) ?? true,
  };
}

/** Bandeja de entrega. `canales`: { correo: async ({clave, destino, tipo, datos}) => void, ... }.
 *  Un adaptador lanza `{transitorio: true}` si vale reintentar (tiempo agotado, 429) y
 *  cualquier otro error para un fallo permanente (dirección inexistente, número dado de baja). */
export function crearBandeja({ tipos, preferencias, canales, reloj = Date.now, maxIntentos = 3, esperaBaseMs = 60_000 }) {
  const avisos = new Map();   // clave -> aviso con sus entregas
  const buzon = new Map();    // usuarioId -> avisos del centro de notificaciones (canal app)

  function encolar({ clave, usuario, tipo: tipoId, datos = {} }) {
    if (!clave) throw error('NOTIFY_KEY_REQUIRED', 'Cada aviso lleva una clave de idempotencia');
    const tipo = tipos.get(tipoId);
    if (!tipo) throw error('NOTIFY_TYPE_UNKNOWN', `Tipo desconocido: ${tipoId}`);
    const prohibidos = Object.keys(datos).filter(k => PROHIBIDOS.test(k));
    if (prohibidos.length) throw error('NOTIFY_SECRET_IN_PAYLOAD', `Un aviso nunca lleva: ${prohibidos.join(', ')}`);
    const firma = JSON.stringify({ u: usuario?.id, tipoId, datos });
    const previo = avisos.get(clave);
    if (previo) {
      if (previo.firma !== firma) throw error('NOTIFY_KEY_CONFLICT', `La clave ${clave} ya se usó con otro contenido`);
      return { clave, repetido: true, estado: estadoDe(previo) };
    }
    const entregas = [];
    for (const canal of tipo.canales) {
      if (!preferencias.activo(usuario.id, tipoId, canal)) { entregas.push({ canal, estado: 'suprimida', motivo: 'preferencia', intentos: [] }); continue; }
      const destino = canal === 'app' ? usuario.id : usuario.contactos?.[canal];
      if (!destino) { entregas.push({ canal, estado: 'suprimida', motivo: 'sin-contacto', intentos: [] }); continue; }
      entregas.push({ canal, destino, estado: 'pendiente', intentos: [], proximoEn: reloj() });
    }
    const aviso = { clave, firma, usuarioId: usuario.id, tipo: tipoId, datos: structuredClone(datos), creadoEn: reloj(), entregas };
    avisos.set(clave, aviso);
    return { clave, repetido: false, estado: estadoDe(aviso) };
  }

  /** Procesa las entregas pendientes cuyo turno llegó. Devuelve cuántas se intentaron. */
  async function procesar() {
    let intentadas = 0;
    for (const aviso of avisos.values()) for (const e of aviso.entregas) {
      if (e.estado !== 'pendiente' || e.proximoEn > reloj()) continue;
      intentadas++;
      const intento = { en: reloj(), numero: e.intentos.length + 1 };
      try {
        if (e.canal === 'app') {
          const lista = buzon.get(aviso.usuarioId) ?? [];
          lista.push({ clave: aviso.clave, tipo: aviso.tipo, datos: structuredClone(aviso.datos), leido: false, en: reloj() });
          buzon.set(aviso.usuarioId, lista);
        } else {
          const adaptador = canales[e.canal];
          if (!adaptador) throw Object.assign(new Error(`Sin adaptador para ${e.canal}`), { transitorio: false });
          // La clave por canal deja que el proveedor también descarte un reenvío.
          await adaptador({ clave: `${aviso.clave}:${e.canal}`, destino: e.destino, tipo: aviso.tipo, datos: structuredClone(aviso.datos) });
        }
        e.intentos.push({ ...intento, resultado: 'entregada' });
        e.estado = 'entregada';
      } catch (falla) {
        const transitorio = falla?.transitorio === true;
        e.intentos.push({ ...intento, resultado: transitorio ? 'transitorio' : 'permanente', detalle: falla?.message });
        if (!transitorio) e.estado = 'fallida';
        else if (e.intentos.length >= maxIntentos) e.estado = 'agotada';
        else e.proximoEn = reloj() + esperaBaseMs * 2 ** (e.intentos.length - 1);
      }
    }
    return intentadas;
  }

  const estadoDe = aviso => {
    const estados = aviso.entregas.map(e => e.estado);
    if (estados.includes('entregada')) return estados.includes('pendiente') ? 'en-curso' : 'entregada';
    if (estados.includes('pendiente')) return 'pendiente';
    if (estados.every(s => s === 'suprimida')) return 'suprimida';
    return 'sin-entregar';
  };

  return {
    encolar,
    procesar,
    /** Auditoría de un aviso: canales, intentos y resultado. Sin el contenido. */
    registro(clave) {
      const a = avisos.get(clave);
      if (!a) throw error('NOTIFY_UNKNOWN', `No existe el aviso ${clave}`);
      return { clave, tipo: a.tipo, usuarioId: a.usuarioId, estado: estadoDe(a),
        entregas: a.entregas.map(({ canal, estado, motivo, intentos }) => ({ canal, estado, motivo, intentos: intentos.map(i => ({ ...i })) })) };
    },
    /** Avisos que nadie recibió: operación los revisa (no es lo mismo que «suprimido»). */
    sinEntregar: () => [...avisos.values()].filter(a => estadoDe(a) === 'sin-entregar').map(a => a.clave),
    buzon: usuarioId => (buzon.get(usuarioId) ?? []).map(x => structuredClone(x)),
    marcarLeido(usuarioId, clave) {
      const item = (buzon.get(usuarioId) ?? []).find(x => x.clave === clave);
      if (!item) throw error('NOTIFY_UNKNOWN', `No existe ${clave} en el buzón de esta persona`);
      item.leido = true;
    },
  };
}
