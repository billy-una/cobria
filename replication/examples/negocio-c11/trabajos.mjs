// Trabajo en segundo plano y tiempo del negocio (contrato ENG-019). Una cola entrega cada
// trabajo «al menos una vez»: puede llegar dos veces, o el trabajador que lo tomó puede
// quedarse colgado. Un lease (préstamo con vencimiento) dice quién lo tiene y hasta cuándo;
// su ficha (token) impide que un trabajador que perdió el lease escriba el resultado.
// También: reservas temporales de cupos que vencen, pasadas programadas que leen por
// páginas acotadas y «hoy» calculado con la zona horaria declarada del negocio.
// El reloj se inyecta: las pruebas controlan el tiempo sin esperar.

const error = (code, message) => Object.assign(new Error(message), { code });

// ---------------------------------------------------------------------------- Trabajos

export function crearCola({ reloj, duracionLeaseMs = 30_000, maxIntentos = 3, esperaBaseMs = 1_000 }) {
  const trabajos = new Map(), resultados = [];
  let fichas = 0;

  const disponible = (t, ahora) => (t.estado === 'pendiente' && t.disponibleEn <= ahora)
    || (t.estado === 'en-curso' && t.lease.vence <= ahora);
  const vigente = (t, token) => {
    if (t?.estado !== 'en-curso' || t.lease.token !== token || t.lease.vence <= reloj())
      throw error('LEASE_LOST', `El lease de ${t?.id} ya no es de este trabajador`);
  };

  return {
    /** Encolar dos veces el mismo id no crea dos trabajos. */
    encolar({ id, tipo, datos }) {
      if (!id || !tipo) throw error('JOB_FIELDS_REQUIRED', 'El trabajo necesita id y tipo');
      if (trabajos.has(id)) return { id, repetido: true };
      trabajos.set(id, { id, tipo, datos, estado: 'pendiente', intentos: 0, creado: reloj(), disponibleEn: reloj(), lease: null });
      return { id, repetido: false };
    },
    /** Toma el trabajo disponible más antiguo, o uno cuyo lease venció. */
    reclamar(trabajador) {
      const ahora = reloj();
      const t = [...trabajos.values()].filter(x => disponible(x, ahora)).sort((a, b) => a.creado - b.creado)[0];
      if (!t) return null;
      t.estado = 'en-curso';
      t.lease = { trabajador, vence: ahora + duracionLeaseMs, token: ++fichas };
      return { id: t.id, tipo: t.tipo, datos: t.datos, token: t.lease.token, vence: t.lease.vence };
    },
    renovar(id, token) {
      const t = trabajos.get(id); vigente(t, token);
      t.lease.vence = reloj() + duracionLeaseMs;
      return t.lease.vence;
    },
    /** Escribe el resultado una sola vez. Un trabajo ya completado se reconoce; un
     *  trabajador con un lease vencido o ajeno no puede completar. */
    completar(id, token, resultado) {
      const t = trabajos.get(id);
      if (t?.estado === 'completado') return { id, repetido: true };
      vigente(t, token);
      t.estado = 'completado'; t.lease = null;
      resultados.push(Object.freeze({ id, resultado }));
      return { id, repetido: false };
    },
    /** Un fallo vuelve a la cola con espera creciente; tras maxIntentos va a «muertos». */
    fallar(id, token, motivo) {
      const t = trabajos.get(id); vigente(t, token);
      t.intentos++; t.lease = null; t.ultimoError = motivo;
      if (t.intentos >= maxIntentos) t.estado = 'muerto';
      else { t.estado = 'pendiente'; t.disponibleEn = reloj() + esperaBaseMs * 2 ** (t.intentos - 1); }
      return { id, estado: t.estado, intentos: t.intentos, disponibleEn: t.disponibleEn };
    },
    /** Monitor de atraso: lo que una alerta debe mirar. */
    atraso({ maxEsperaMs }) {
      const ahora = reloj(), lista = [...trabajos.values()];
      const alertas = [];
      const viejos = lista.filter(t => t.estado === 'pendiente' && ahora - t.creado > maxEsperaMs);
      const vencidos = lista.filter(t => t.estado === 'en-curso' && t.lease.vence <= ahora);
      const muertos = lista.filter(t => t.estado === 'muerto');
      if (viejos.length) alertas.push({ code: 'QUEUE_BACKLOG', trabajos: viejos.map(t => t.id) });
      if (vencidos.length) alertas.push({ code: 'QUEUE_LEASE_EXPIRED', trabajos: vencidos.map(t => t.id) });
      if (muertos.length) alertas.push({ code: 'QUEUE_DEAD_LETTER', trabajos: muertos.map(t => t.id) });
      return { pendientes: lista.filter(t => t.estado === 'pendiente').length, alertas };
    },
    resultados: () => [...resultados],
    estado: id => trabajos.get(id)?.estado,
  };
}

// ----------------------------------------------------------- Reservas temporales (holds)

/** Cupos de las salidas de visitas guiadas. Quien está pagando retiene cupos unos minutos;
 *  si no confirma, la retención vence y otra persona puede tomarlos. Nunca se vende más
 *  cupo del que hay. */
export function crearCupos({ reloj, salidas }) {
  const retenciones = new Map(), eventos = [];
  const capacidad = salidaId => {
    if (!Object.hasOwn(salidas, salidaId)) throw error('HOLD_UNKNOWN_DEPARTURE', `No existe la salida ${salidaId}`);
    return salidas[salidaId];
  };
  const ocupados = salidaId => [...retenciones.values()].filter(r => r.salidaId === salidaId
    && (r.estado === 'confirmada' || (r.estado === 'retenida' && r.vence > reloj()))).reduce((t, r) => t + r.personas, 0);
  // Índice por vencimiento: la pasada lee solo las vencidas, no todas las retenciones.
  const porVencer = () => [...retenciones.values()].filter(r => r.estado === 'retenida').sort((a, b) => a.vence - b.vence || (a.id < b.id ? -1 : 1));

  return {
    disponibles: salidaId => capacidad(salidaId) - ocupados(salidaId),
    retener({ id, salidaId, personas, minutos }) {
      if (!Number.isSafeInteger(personas) || personas < 1) throw error('HOLD_PEOPLE_INVALID', 'Personas debe ser un entero positivo');
      if (!(minutos > 0 && minutos <= 30)) throw error('HOLD_DURATION_INVALID', 'Una retención dura entre 1 y 30 minutos');
      const previa = retenciones.get(id);
      if (previa) return { ...previa, repetido: true };
      if (capacidad(salidaId) - ocupados(salidaId) < personas)
        throw error('HOLD_NO_CAPACITY', `La salida ${salidaId} no tiene ${personas} cupos`);
      const r = { id, salidaId, personas, estado: 'retenida', vence: reloj() + minutos * 60_000 };
      retenciones.set(id, r);
      return { ...r, repetido: false };
    },
    confirmar(id) {
      const r = retenciones.get(id);
      if (!r) throw error('HOLD_UNKNOWN', `No existe la retención ${id}`);
      if (r.estado === 'confirmada') return { ...r, repetido: true };
      if (r.estado !== 'retenida' || r.vence <= reloj()) throw error('HOLD_EXPIRED', `La retención ${id} venció`);
      r.estado = 'confirmada';
      return { ...r, repetido: false };
    },
    /** Pasada programada: libera hasta `limite` retenciones vencidas, en orden de
     *  vencimiento, y emite un evento por cada una. Repetirla no duplica eventos. */
    liberarVencidas({ limite = 100 } = {}) {
      const ahora = reloj();
      const vencidas = [];
      for (const r of porVencer()) { if (r.vence > ahora || vencidas.length === limite) break; vencidas.push(r); }
      for (const r of vencidas) { r.estado = 'liberada'; eventos.push(Object.freeze({ tipo: 'retencion-liberada', id: r.id, salidaId: r.salidaId })); }
      const quedan = porVencer().filter(r => r.vence <= ahora).length;
      return { liberadas: vencidas.map(r => r.id), leidas: vencidas.length, quedan };
    },
    eventos: () => [...eventos],
  };
}

/** Ejecuta una pasada programada. Un error de lectura (sin permiso, sin red) hace fallar la
 *  pasada de forma visible: no se confunde con «no había trabajo». */
export function ejecutarPasada(nombre, pasada) {
  try { return { pasada: nombre, ok: true, ...pasada() }; }
  catch (e) { return { pasada: nombre, ok: false, code: 'JOB_PASS_FAILED', causa: e.code ?? e.message }; }
}

// ------------------------------------------------------------------- Tiempo del negocio

const zona = zonaHoraria => {
  if (!zonaHoraria) throw error('TIME_ZONE_REQUIRED', 'Declare la zona horaria del negocio, por ejemplo America/Costa_Rica');
  try { new Intl.DateTimeFormat('en-CA', { timeZone: zonaHoraria }); } catch { throw error('TIME_ZONE_INVALID', `Zona horaria desconocida: ${zonaHoraria}`); }
  return zonaHoraria;
};
const FECHA = /^(\d{4})-(\d{2})-(\d{2})$/;
const validarFecha = fecha => {
  const m = FECHA.exec(fecha ?? '');
  const d = m && new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  if (!d || d.toISOString().slice(0, 10) !== fecha) throw error('DATE_INVALID', `Fecha sin hora inválida: ${fecha}`);
  return d;
};

/** «Hoy» del negocio: la fecha en su zona horaria, no la del servidor ni la de UTC. */
export function hoyEn(zonaHoraria, instante) {
  const partes = new Intl.DateTimeFormat('en-CA', { timeZone: zona(zonaHoraria), year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(instante);
  const v = t => partes.find(p => p.type === t).value;
  return `${v('year')}-${v('month')}-${v('day')}`;
}

// Diferencia en milisegundos entre la hora local de la zona y UTC en un instante.
function desfase(zonaHoraria, instante) {
  const p = new Intl.DateTimeFormat('en-US', { timeZone: zonaHoraria, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }).formatToParts(instante);
  const v = t => +p.find(x => x.type === t).value;
  return Date.UTC(v('year'), v('month') - 1, v('day'), v('hour'), v('minute'), v('second')) - Math.floor(instante / 1000) * 1000;
}

/** Instante en que empieza una fecha en la zona del negocio (su medianoche local). */
export function inicioDelDia(fecha, zonaHoraria) {
  const base = validarFecha(fecha).getTime();
  zona(zonaHoraria);
  // Dos pasadas bastan: la segunda corrige si el desfase cambia ese día (horario de verano).
  let t = base - desfase(zonaHoraria, base);
  t = base - desfase(zonaHoraria, t);
  return t;
}

/** Noches entre dos fechas sin hora. Se cuentan días de calendario, no 24 horas: el día
 *  en que cambia el horario de verano dura 23 o 25 horas. */
export function nochesEntre(entrada, salida) {
  const n = (validarFecha(salida) - validarFecha(entrada)) / 86_400_000;
  if (n < 1) throw error('DATE_RANGE_INVALID', 'La salida debe ser posterior a la entrada');
  return n;
}
