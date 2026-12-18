// Comparaciones múltiples sin fabricar descubrimientos. Cuando la reserva compara muchas
// sucursales de la tienda, salidas de visitas guiadas o productos a la vez, alguno «sale
// significativo» por puro azar: con 40 comparaciones sin efecto y alfa 0,05 se esperan dos
// falsos hallazgos. Este módulo obliga a declarar la familia de hipótesis ANTES de ver los
// datos, exige un p-valor por cada hipótesis declarada (ni una menos, ni una más) y controla
// la tasa de falsos descubrimientos con Benjamini-Hochberg. También muestra lado a lado qué
// rechazaría cada corrección (ninguna, Bonferroni, Holm, BH) y simula segmentos con semilla
// para ver la tasa media de falsos descubrimientos en vez de creerla.
// Contrato: funciones puras; el azar entra solo por la semilla de mulberry32; los instantes
// se reciben como cadenas ISO-8601 en UTC. No decide nada: informa qué se puede afirmar.

const error = (code, message, extra = {}) => Object.assign(new Error(message), { code, ...extra });
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

function instante(valor, campo) {
  const ms = typeof valor === 'string' && ISO.test(valor) ? Date.parse(valor) : NaN;
  if (!Number.isFinite(ms) || new Date(ms).toISOString() !== valor)
    throw error('TIME_INVALID', `${campo} debe ser un instante ISO-8601 en UTC con milisegundos`, { campo });
  return ms;
}

// ------------------------------------------------------------------------------ Familia

/** Declara la familia de hipótesis y su q (tasa de falsos descubrimientos tolerada). */
export function declararFamilia({ id, hipotesis, q, registradaEn }) {
  if (typeof id !== 'string' || !id.trim()) throw error('FAMILY_ID_REQUIRED', 'La familia necesita un id');
  if (!Array.isArray(hipotesis) || hipotesis.length === 0 || !hipotesis.every(h => typeof h === 'string' && h.trim()))
    throw error('FAMILY_HYPOTHESES_REQUIRED', 'La familia necesita al menos una hipótesis con id de texto');
  const repetidas = [...new Set(hipotesis.filter((h, i) => hipotesis.indexOf(h) !== i))];
  if (repetidas.length) throw error('FAMILY_DUPLICATED', `Hipótesis repetidas: ${repetidas.join(', ')}`, { repetidas });
  if (typeof q !== 'number' || !(q > 0 && q < 1)) throw error('FAMILY_Q_INVALID', 'q debe estar estrictamente entre 0 y 1', { q });
  instante(registradaEn, 'registradaEn');
  return Object.freeze({ id, hipotesis: Object.freeze([...hipotesis]), q, registradaEn });
}

// Exige exactamente un p-valor válido por hipótesis y los devuelve ordenados (p, luego id).
function ordenarPValores(familia, pValores) {
  if (!pValores || typeof pValores !== 'object') throw error('FAMILY_INCOMPLETE', 'Faltan los p-valores', { faltantes: [...familia.hipotesis] });
  const declaradas = new Set(familia.hipotesis);
  const desconocidas = Object.keys(pValores).filter(h => !declaradas.has(h));
  if (desconocidas.length)
    throw error('FAMILY_UNKNOWN_HYPOTHESIS', `Hipótesis no declaradas en ${familia.id}: ${desconocidas.join(', ')}`, { desconocidas });
  const faltantes = familia.hipotesis.filter(h => !Object.hasOwn(pValores, h));
  if (faltantes.length)
    throw error('FAMILY_INCOMPLETE', `Entregar solo parte de la familia oculta comparaciones; faltan: ${faltantes.join(', ')}`, { faltantes });
  for (const h of familia.hipotesis) {
    const p = pValores[h];
    if (typeof p !== 'number' || Number.isNaN(p) || p < 0 || p > 1)
      throw error('P_VALUE_INVALID', `p-valor inválido para ${h}: debe ser un número en [0, 1]`, { hipotesis: h });
  }
  return familia.hipotesis.map(id => ({ id, p: pValores[id] }))
    .sort((a, b) => a.p - b.p || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

function validarAlfa(alfa) {
  if (typeof alfa !== 'number' || !(alfa > 0 && alfa < 1)) throw error('ALPHA_INVALID', 'alfa debe estar estrictamente entre 0 y 1', { alfa });
}

// Benjamini-Hochberg: mayor k con p(k) <= k·q/m; se rechazan las k primeras.
function bh(ordenados, q) {
  const m = ordenados.length;
  let k = 0;
  ordenados.forEach((h, i) => { if (h.p <= ((i + 1) * q) / m) k = i + 1; });
  return { descubrimientos: ordenados.slice(0, k).map(h => h.id), umbral: (k * q) / m, m, q };
}

/** Controla la tasa de falsos descubrimientos; exige que la familia preceda a los datos. */
export function controlarFDR(familia, pValores, { datosDesde } = {}) {
  const desde = instante(datosDesde, 'datosDesde');
  if (instante(familia.registradaEn, 'registradaEn') > desde)
    throw error('FAMILY_NOT_PREREGISTERED', `La familia ${familia.id} se registró después de ver los datos`, { registradaEn: familia.registradaEn, datosDesde });
  return Object.freeze(bh(ordenarPValores(familia, pValores), familia.q));
}

/** Muestra qué rechaza cada corrección con el mismo alfa (por omisión, el q de la familia). */
export function compararCorrecciones(familia, pValores, { alfa = familia.q } = {}) {
  validarAlfa(alfa);
  const ordenados = ordenarPValores(familia, pValores), m = ordenados.length;
  const holm = [];
  for (let i = 0; i < m && ordenados[i].p <= alfa / (m - i); i++) holm.push(ordenados[i].id); // se detiene en el primer fallo
  return Object.freeze({
    alfa, m,
    sinCorreccion: ordenados.filter(h => h.p <= alfa).map(h => h.id),
    bonferroni: ordenados.filter(h => h.p <= alfa / m).map(h => h.id),
    holm,
    benjaminiHochberg: bh(ordenados, alfa).descubrimientos,
    controla: { sinCorreccion: 'nada', bonferroni: 'FWER', holm: 'FWER', benjaminiHochberg: 'FDR (independencia o dependencia positiva)' },
  });
}

// ------------------------------------------------------------------------------ Simulación

/** Generador mulberry32: 32 bits de estado, determinista por semilla, devuelve [0, 1). */
export function mulberry32(semilla) {
  if (!Number.isSafeInteger(semilla)) throw error('SEED_INVALID', 'La semilla debe ser un entero');
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** CDF normal estándar con erf de Abramowitz y Stegun 7.1.26 (error absoluto < 1,5e-7). */
export function cdfNormal(z) {
  const x = Math.abs(z) / Math.SQRT2, t = 1 / (1 + 0.3275911 * x);
  const erf = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return z >= 0 ? (1 + erf) / 2 : (1 - erf) / 2;
}

/** Prueba z bilateral de dos proporciones con varianza combinada (aproximación normal). */
export function pValorDosProporciones({ exitosA, nA, exitosB, nB }) {
  for (const [n, k] of [[nA, exitosA], [nB, exitosB]])
    if (!Number.isSafeInteger(n) || n <= 0 || !Number.isSafeInteger(k) || k < 0 || k > n)
      throw error('COUNTS_INVALID', 'Conteos inválidos: se esperan enteros 0 <= exitos <= n, n > 0');
  const comb = (exitosA + exitosB) / (nA + nB), se = Math.sqrt(comb * (1 - comb) * (1 / nA + 1 / nB));
  if (se === 0) return 1; // sin variación no hay evidencia de diferencia
  const z = (exitosB / nB - exitosA / nA) / se;
  return Math.min(1, 2 * (1 - cdfNormal(Math.abs(z))));
}

/**
 * Simula `replicas` estudios de `segmentos` comparaciones control/tratamiento (p. ej.
 * conversión de reservas por salida guiada); solo los `conEfecto` primeros tienen efecto real.
 * Devuelve la proporción media de falsos entre los descubrimientos (FDP; 0 si no hay
 * descubrimientos) con BH y sin corrección, y cuántas réplicas tuvieron algún falso.
 */
export function simularSegmentos({ semilla, segmentos = 40, conEfecto = 5, replicas = 200, n = 400,
  tasaBase = 0.10, tasaEfecto = 0.17, q = 0.10, alfa = 0.05 } = {}) {
  const enteros = [segmentos, conEfecto, replicas, n].every(v => Number.isSafeInteger(v) && v >= 0);
  if (!enteros || segmentos < 1 || conEfecto > segmentos || replicas < 1 || n < 1 || replicas * segmentos * n > 2e7
    || ![tasaBase, tasaEfecto].every(t => typeof t === 'number' && t >= 0 && t <= 1))
    throw error('SIMULATION_INVALID', 'Parámetros de simulación inválidos o demasiado grandes');
  validarAlfa(alfa);
  const azar = mulberry32(semilla);
  const ids = Array.from({ length: segmentos }, (_, i) => `salida-${String(i + 1).padStart(2, '0')}`);
  const conEfectoIds = new Set(ids.slice(0, conEfecto));
  const familia = declararFamilia({ id: 'salidas-guiadas-sim', hipotesis: ids, q, registradaEn: '2026-01-01T00:00:00.000Z' });
  const binomial = p => { let k = 0; for (let i = 0; i < n; i++) if (azar() < p) k++; return k; };
  const fdp = rechazos => rechazos.length ? rechazos.filter(h => !conEfectoIds.has(h)).length / rechazos.length : 0;
  const acumulado = { fdpBH: 0, fdpSin: 0, conFalsoBH: 0, conFalsoSin: 0, verdaderosBH: 0 };
  for (let r = 0; r < replicas; r++) {
    const pValores = {};
    for (const id of ids)
      pValores[id] = pValorDosProporciones({ exitosA: binomial(tasaBase), nA: n, exitosB: binomial(conEfectoIds.has(id) ? tasaEfecto : tasaBase), nB: n });
    const descubiertos = controlarFDR(familia, pValores, { datosDesde: '2026-02-01T00:00:00.000Z' }).descubrimientos;
    const sinCorreccion = ids.filter(id => pValores[id] <= alfa);
    acumulado.fdpBH += fdp(descubiertos); acumulado.fdpSin += fdp(sinCorreccion);
    if (descubiertos.some(h => !conEfectoIds.has(h))) acumulado.conFalsoBH++;
    if (sinCorreccion.some(h => !conEfectoIds.has(h))) acumulado.conFalsoSin++;
    acumulado.verdaderosBH += descubiertos.filter(h => conEfectoIds.has(h)).length;
  }
  return Object.freeze({
    parametros: Object.freeze({ semilla, segmentos, conEfecto, replicas, n, tasaBase, tasaEfecto, q, alfa }),
    fdrMedioBH: acumulado.fdpBH / replicas,
    fdrMedioSinCorreccion: acumulado.fdpSin / replicas,
    replicasConFalsoBH: acumulado.conFalsoBH,
    replicasConFalsoSinCorreccion: acumulado.conFalsoSin,
    potenciaMediaBH: conEfecto ? acumulado.verdaderosBH / (replicas * conEfecto) : null,
    limite: 'Simulación sintética con segmentos independientes y aproximación normal; no es evidencia sobre datos reales.',
  });
}
