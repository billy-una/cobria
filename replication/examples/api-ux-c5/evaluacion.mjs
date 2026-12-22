// Probar con personas (contrato ENG-033). Que las pruebas pasen no dice si una guía logra
// registrar una observación en el sendero, con una mano y con sol. Antes de salir a
// producción el equipo declara objetivos de usabilidad medibles y los contrasta con una
// evaluación registrada: sesiones con usuarios representativos o, como mínimo, una
// evaluación heurística con gravedad. Este módulo valida y resume esos registros; no los
// produce. Ningún resultado con personas se simula: un registro sintético se rechaza.
// Los registros de ejemplo del taller y de sus pruebas se marcan `ejercicio: true`; sirven
// para probar el código y nunca cuentan para la puerta de salida.
const error = (code, message, extra = {}) => Object.assign(new Error(message), { code, ...extra });

const METRICAS = Object.freeze({
  exito: 'proporción de participantes que completan la tarea',
  tiempo: 'mediana de segundos para completarla',
  errores: 'mediana de errores por participante',
});

/** Objetivos medibles, escritos antes de diseñar: tarea, métrica y umbral. */
export function declararObjetivos(objetivos) {
  if (!Array.isArray(objetivos) || objetivos.length === 0) throw error('USABILITY_GOALS_REQUIRED', 'Declare al menos un objetivo de usabilidad');
  return Object.freeze(objetivos.map(o => {
    if (!o?.tarea || !METRICAS[o.metrica] || typeof o.umbral !== 'number')
      throw error('USABILITY_GOAL_INVALID', `Cada objetivo necesita tarea, métrica (${Object.keys(METRICAS).join(', ')}) y umbral numérico`, { objetivo: o });
    if (o.metrica === 'exito' && !(o.umbral > 0 && o.umbral <= 1)) throw error('USABILITY_GOAL_INVALID', 'El éxito es una proporción entre 0 y 1');
    return Object.freeze({ ...o });
  }));
}

const PSEUDONIMO = /^P\d{2}$/;
const ORIGENES_REALES = new Set(['sesion-presencial', 'sesion-remota']);

/** Registra una sesión con una persona. Exige seudónimo (P01, P02…), consentimiento, fecha,
 *  evaluador y referencia a la evidencia (acta o grabación consentida). Un origen sintético,
 *  simulado o generado por un modelo de lenguaje se rechaza. */
export function registrarSesion(objetivos, sesion) {
  if (typeof sesion?.ejercicio !== 'boolean') throw error('EVAL_EXERCISE_FLAG_REQUIRED', 'Declare si el registro es un ejercicio (ejercicio: true) o una sesión real');
  if (!ORIGENES_REALES.has(sesion?.origen))
    throw error('EVAL_SYNTHETIC_RESULT', 'Solo se registran sesiones con personas reales; un resultado simulado no es evidencia de usabilidad', { origen: sesion?.origen });
  if (!PSEUDONIMO.test(sesion.participante ?? '')) throw error('EVAL_PARTICIPANT_NOT_PSEUDONYMOUS', 'Identifique a cada participante con un seudónimo como P01, nunca con su nombre');
  if (sesion.consentimiento !== true) throw error('EVAL_CONSENT_REQUIRED', 'La sesión necesita consentimiento registrado');
  for (const campo of ['fecha', 'evaluador', 'evidencia', 'perfil'])
    if (!sesion[campo]) throw error('EVAL_SESSION_INCOMPLETE', `Falta ${campo} en la sesión de ${sesion.participante}`, { campo });
  const tareas = new Set(objetivos.map(o => o.tarea));
  for (const r of sesion.resultados ?? []) {
    if (!tareas.has(r.tarea)) throw error('EVAL_TASK_UNKNOWN', `La tarea ${r.tarea} no tiene objetivo declarado`);
    if (typeof r.exito !== 'boolean' || !(r.segundos > 0) || !Number.isInteger(r.errores) || r.errores < 0)
      throw error('EVAL_RESULT_INVALID', `Resultado incompleto en ${r.tarea}: éxito, segundos y errores`);
  }
  return Object.freeze(structuredClone(sesion));
}

const mediana = v => { const o = [...v].sort((a, b) => a - b), m = o.length / 2; return o.length % 2 ? o[Math.floor(m)] : (o[m - 1] + o[m]) / 2; };

/** Intervalo de Wilson al 95 % para una proporción: con cinco personas, 4 de 5 puede ser
 *  tanto 38 % como 96 %. Se publica para no leer de más una muestra chica. */
export function intervaloWilson(exitos, n, z = 1.959964) {
  if (n === 0) return null;
  const p = exitos / n, d = 1 + z * z / n;
  const centro = (p + z * z / (2 * n)) / d, ancho = (z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))) / d;
  return { inferior: Math.max(0, centro - ancho), superior: Math.min(1, centro + ancho) };
}

/** Contrasta cada objetivo con las sesiones. Sin sesiones para una tarea, «sin datos». */
export function contrastar(objetivos, sesiones) {
  return objetivos.map(o => {
    const rs = sesiones.flatMap(s => (s.resultados ?? []).filter(r => r.tarea === o.tarea));
    if (rs.length === 0) return { ...o, estado: 'sin-datos', n: 0 };
    const exitos = rs.filter(r => r.exito).length;
    const valor = o.metrica === 'exito' ? exitos / rs.length
      : mediana(rs.filter(r => o.metrica === 'errores' || r.exito).map(r => o.metrica === 'tiempo' ? r.segundos : r.errores));
    const cumple = o.metrica === 'exito' ? valor >= o.umbral : valor <= o.umbral;
    return { ...o, n: rs.length, valor, estado: cumple ? 'cumple' : 'no-cumple',
      ...(o.metrica === 'exito' ? { intervalo: intervaloWilson(exitos, rs.length) } : {}) };
  });
}

// Diez principios de inspección, en palabras propias del taller.
export const HEURISTICAS = Object.freeze([
  'estado-visible', 'lenguaje-del-dominio', 'control-y-salida', 'consistencia', 'prevenir-errores',
  'reconocer-antes-que-recordar', 'flexibilidad', 'diseno-sobrio', 'recuperarse-de-errores', 'ayuda',
]);
const GRAVEDAD = ['no es un problema', 'cosmético', 'menor', 'mayor', 'catastrófico'];

/** Hallazgo de una evaluación heurística: principio, gravedad 0 a 4, dónde y quién. */
export function registrarHallazgo(h) {
  if (typeof h?.ejercicio !== 'boolean') throw error('EVAL_EXERCISE_FLAG_REQUIRED', 'Declare si el hallazgo es un ejercicio o de una evaluación real');
  if (!HEURISTICAS.includes(h?.heuristica)) throw error('EVAL_HEURISTIC_UNKNOWN', `Principio desconocido: ${h?.heuristica}`);
  if (!Number.isInteger(h.gravedad) || h.gravedad < 0 || h.gravedad > 4) throw error('EVAL_SEVERITY_INVALID', 'La gravedad va de 0 a 4');
  for (const c of ['ubicacion', 'descripcion', 'evaluador']) if (!h[c]) throw error('EVAL_FINDING_INCOMPLETE', `Falta ${c} en el hallazgo`);
  return Object.freeze({ ...h, gravedadTexto: GRAVEDAD[h.gravedad], decision: h.decision ?? null });
}

/** Puerta de usabilidad para la salida a producción. Pasa con sesiones que cumplen los
 *  objetivos; con solo una evaluación heurística pasa como «mínima»; sin evaluación
 *  registrada, o con hallazgos mayores o catastróficos sin decisión, no pasa. */
export function puertaUsabilidad({ objetivos, sesiones = [], hallazgos = [], admitirEjercicios = false }) {
  // Por omisión, lo marcado como ejercicio no cuenta: la puerta solo mira evaluaciones reales.
  if (!admitirEjercicios) { sesiones = sesiones.filter(s => !s.ejercicio); hallazgos = hallazgos.filter(h => !h.ejercicio); }
  if (sesiones.length === 0 && hallazgos.length === 0)
    return { pasa: false, nivel: 'ninguno', motivos: ['No hay evaluación registrada: ni sesiones con personas ni evaluación heurística'] };
  const motivos = [];
  const abiertos = hallazgos.filter(h => h.gravedad >= 3 && !h.decision);
  for (const h of abiertos) motivos.push(`Hallazgo ${h.gravedadTexto} sin decisión en ${h.ubicacion}`);
  const contraste = sesiones.length ? contrastar(objetivos, sesiones) : [];
  for (const c of contraste.filter(c => c.estado !== 'cumple')) motivos.push(`${c.tarea}: ${c.metrica} ${c.estado}`);
  const nivel = sesiones.length ? (sesiones.length >= 5 ? 'usuarios' : 'usuarios-insuficientes') : 'minimo';
  if (nivel === 'usuarios-insuficientes') motivos.push(`Solo ${sesiones.length} participantes; se piden al menos 5 por ronda`);
  return { pasa: motivos.length === 0, nivel, motivos, contraste, ...(admitirEjercicios ? { soloParaPruebas: true } : {}) };
}

/** Errores humanos: qué protección pide una acción según si se puede revertir y cuánto
 *  cuesta equivocarse. */
export function proteccionDeAccion({ reversible, costoDeErrar }) {
  if (!['bajo', 'alto'].includes(costoDeErrar)) throw error('EVAL_COST_INVALID', 'El costo de errar es bajo o alto');
  if (!reversible && costoDeErrar === 'alto') return 'confirmar-nombrando-el-objeto';
  if (!reversible) return 'confirmar';
  return costoDeErrar === 'alto' ? 'ofrecer-deshacer' : 'directa';
}
