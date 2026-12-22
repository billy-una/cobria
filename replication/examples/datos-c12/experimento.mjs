// Experimentos de producto (contrato ENG-024). «Pusimos el botón verde y las reservas
// subieron» no prueba nada: también subieron por la temporada. Una prueba A/B compara un
// grupo de control con uno de tratamiento al mismo tiempo, con personas asignadas al azar.
// Para que el resultado valga, todo se decide ANTES de empezar y queda registrado: hipótesis,
// métrica, efecto mínimo, tamaño de muestra y cuándo se mira. Mirar cada día y parar cuando
// «da significativo» multiplica los falsos positivos; este módulo lo impide y lo demuestra.
// No sustituye a un estadístico en decisiones de alto impacto.
import { createHash } from 'node:crypto';
import { crearAzar } from './azar.mjs';

const error = (code, message, extra = {}) => Object.assign(new Error(message), { code, ...extra });
const REGISTRADOS = new WeakSet();

// Función de error (Abramowitz y Stegun 7.1.26, error menor que 1,5e-7) y normal estándar.
function erf(x) {
  const s = Math.sign(x), a = Math.abs(x), t = 1 / (1 + 0.3275911 * a);
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a);
  return s * y;
}
export const normalAcumulada = z => 0.5 * (1 + erf(z / Math.SQRT2));
/** Cuantil de la normal estándar (algoritmo de Acklam, error relativo menor que 1,2e-9). */
export function cuantilNormal(p) {
  if (!(p > 0 && p < 1)) throw error('EXP_PROBABILITY_INVALID', 'La probabilidad debe estar entre 0 y 1');
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const bajo = 0.02425;
  if (p < bajo) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  if (p > 1 - bajo) return -cuantilNormal(1 - p);
  const q = p - 0.5, r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

/** Tamaño por grupo para comparar dos proporciones (prueba bilateral). */
export function tamanoMuestra({ tasaBase, efectoMinimo, alfa = 0.05, potencia = 0.8 }) {
  const p1 = tasaBase, p2 = tasaBase + efectoMinimo;
  if (!(p1 > 0 && p1 < 1 && p2 > 0 && p2 < 1) || efectoMinimo === 0) throw error('EXP_EFFECT_INVALID', 'La tasa base y el efecto deben dar proporciones entre 0 y 1');
  const z = cuantilNormal(1 - alfa / 2) + cuantilNormal(potencia);
  return Math.ceil(z * z * (p1 * (1 - p1) + p2 * (1 - p2)) / (efectoMinimo * efectoMinimo));
}

const OBLIGATORIOS = ['id', 'hipotesis', 'metricaPrincipal', 'unidad', 'reglaParada'];

/** Registro previo: sin él no hay análisis. Devuelve un registro congelado con el tamaño
 *  calculado por potencia y la fecha en que se registró. */
export function registrarExperimento(decl, { reloj = Date.now } = {}) {
  const falta = OBLIGATORIOS.filter(c => typeof decl?.[c] !== 'string' || !decl[c].trim());
  if (!Array.isArray(decl?.metricasProteccion) || decl.metricasProteccion.length === 0) falta.push('metricasProteccion');
  if (!(decl?.duracionDias >= 7)) falta.push('duracionDias (al menos una semana completa)');
  if (falta.length) throw error('EXP_REGISTRATION_INCOMPLETE', `Falta registrar: ${falta.join(', ')}`, { falta });
  if (decl.reglaParada !== 'fija') throw error('EXP_STOPPING_RULE_UNSUPPORTED', 'El taller solo admite la regla fija: se analiza al terminar la duración');
  const alfa = decl.alfa ?? 0.05, potencia = decl.potencia ?? 0.8;
  const registro = Object.freeze({
    ...decl, alfa, potencia, reparto: Object.freeze({ control: 0.5, tratamiento: 0.5 }),
    tamanoPorGrupo: tamanoMuestra({ tasaBase: decl.tasaBase, efectoMinimo: decl.efectoMinimo, alfa, potencia }),
    registradoEn: reloj(),
  });
  REGISTRADOS.add(registro);
  return registro;
}

/** Asignación determinista y estable: la misma unidad cae siempre en el mismo grupo de este
 *  experimento, en cualquier servidor, sin guardar nada. Otro experimento la reparte aparte. */
export function asignar(registro, unidadId) {
  const h = createHash('sha256').update(`${registro.id}\u0000${unidadId}`).digest();
  return h.readUInt32BE(0) / 2 ** 32 < registro.reparto.control ? 'control' : 'tratamiento';
}

/** Revisión de tamaños (desajuste de proporción de muestra): si el reparto observado se
 *  aleja del registrado, algo falla en la asignación o en el registro de exposición y el
 *  resultado no se analiza. Prueba ji cuadrado con 1 grado de libertad. */
export function revisarTamanos(registro, { control, tratamiento }) {
  const total = control + tratamiento;
  const esperado = { control: total * registro.reparto.control, tratamiento: total * registro.reparto.tratamiento };
  const chi = (control - esperado.control) ** 2 / esperado.control + (tratamiento - esperado.tratamiento) ** 2 / esperado.tratamiento;
  const p = 2 * (1 - normalAcumulada(Math.sqrt(chi)));
  return { chi, p, desbalance: p < 0.001 };
}

const media = v => v.reduce((s, x) => s + x, 0) / v.length;

/** Prueba de permutación bilateral sobre la diferencia de medias: si el tratamiento no
 *  hiciera nada, las etiquetas serían intercambiables. Con semilla, se repite igual. */
export function permutacion(control, tratamiento, { repeticiones = 2000, semilla }) {
  const azar = crearAzar(semilla);
  const observada = media(tratamiento) - media(control);
  const todos = [...control, ...tratamiento], n = tratamiento.length;
  let extremos = 0;
  for (let r = 0; r < repeticiones; r++) {
    for (let i = todos.length - 1; i > 0; i--) { const j = Math.floor(azar.siguiente() * (i + 1)); [todos[i], todos[j]] = [todos[j], todos[i]]; }
    const dif = media(todos.slice(0, n)) - media(todos.slice(n));
    if (Math.abs(dif) >= Math.abs(observada) - 1e-12) extremos++;
  }
  return { diferencia: observada, p: (extremos + 1) / (repeticiones + 1) };
}

/** Análisis según lo registrado: exige registro, duración cumplida, tamaño alcanzado y
 *  tamaños sin desbalance; después, prueba de permutación. */
export function analizar(registro, { control, tratamiento, diaActual }, { semilla, repeticiones = 2000 } = {}) {
  if (!REGISTRADOS.has(registro)) throw error('EXP_NOT_REGISTERED', 'El experimento no se registró antes de empezar');
  if (diaActual < registro.duracionDias) throw error('EXP_EARLY_LOOK', `Faltan ${registro.duracionDias - diaActual} días: mirar antes infla los falsos positivos`);
  if (control.length < registro.tamanoPorGrupo || tratamiento.length < registro.tamanoPorGrupo)
    throw error('EXP_SAMPLE_INCOMPLETE', `Cada grupo necesita ${registro.tamanoPorGrupo} unidades`, { control: control.length, tratamiento: tratamiento.length });
  const tamanos = revisarTamanos(registro, { control: control.length, tratamiento: tratamiento.length });
  if (tamanos.desbalance) throw error('EXP_SAMPLE_RATIO_MISMATCH', 'Los grupos no tienen el tamaño esperado: revise la asignación antes de leer el resultado', tamanos);
  const r = permutacion(control, tratamiento, { semilla, repeticiones });
  return { ...r, significativo: r.p < registro.alfa, alfa: registro.alfa, tamanos };
}

/** Corrección de Holm para varias métricas o variantes: ordena los valores p y exige más a
 *  los primeros. Devuelve, en el orden de entrada, si cada hipótesis se rechaza. */
export function holm(valoresP, alfa = 0.05) {
  const orden = valoresP.map((p, i) => [p, i]).sort((a, b) => a[0] - b[0]);
  const rechaza = Array(valoresP.length).fill(false);
  for (let k = 0; k < orden.length; k++) {
    if (orden[k][0] > alfa / (orden.length - k)) break;
    rechaza[orden[k][1]] = true;
  }
  return rechaza;
}

/** Prueba z de dos proporciones (bilateral); la usa la simulación de mirar antes. */
export function pruebaZ(exitosA, nA, exitosB, nB) {
  const p = (exitosA + exitosB) / (nA + nB);
  const ee = Math.sqrt(p * (1 - p) * (1 / nA + 1 / nB));
  return ee === 0 ? 1 : 2 * (1 - normalAcumulada(Math.abs(exitosB / nB - exitosA / nA) / ee));
}

/** Simulación A/A: los dos grupos son iguales, así que todo «resultado» es falso positivo.
 *  Compara mirar una sola vez al final con mirar cada día y parar al primer p < alfa. */
export function simularMirarAntes({ semilla = 21, experimentos = 400, dias = 14, porDia = 100, tasa = 0.1, alfa = 0.05 } = {}) {
  const azar = crearAzar(semilla);
  let alFinal = 0, mirandoCadaDia = 0;
  for (let e = 0; e < experimentos; e++) {
    let a = 0, b = 0, n = 0, paro = false;
    for (let d = 1; d <= dias; d++) {
      for (let i = 0; i < porDia; i++) { a += azar.siguiente() < tasa; b += azar.siguiente() < tasa; }
      n += porDia;
      if (!paro && pruebaZ(a, n, b, n) < alfa) paro = true;
    }
    if (paro) mirandoCadaDia++;
    if (pruebaZ(a, n, b, n) < alfa) alFinal++;
  }
  return { alfa, alFinal: alFinal / experimentos, mirandoCadaDia: mirandoCadaDia / experimentos, experimentos };
}
