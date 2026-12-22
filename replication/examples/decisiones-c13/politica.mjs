// Decidir bajo incertidumbre (contrato ENG-036). Cuántas reservas aceptar para una visita
// de 12 cupos sabiendo que algunas personas no llegan, o cuántas capas para la lluvia pedir
// para la tienda. Una política nueva declara el costo de cada error y la distribución que
// supone, con su fuente, y se compara con la regla actual en una simulación con semilla y
// escenarios comunes. Si no la supera con claridad, no se adopta.
import { crearAzar } from './azar.mjs';

const error = (code, message, extra = {}) => Object.assign(new Error(message), { code, ...extra });

export function declararPolitica({ nombre, costos, distribucion, decidir, costo }) {
  if (!costos || !Object.values(costos).length || Object.values(costos).some(c => !(c >= 0))) throw error('POLICY_COSTS_REQUIRED', 'Declare el costo de cada tipo de error');
  if (!distribucion?.tipo || !distribucion.fuente || typeof distribucion.supuesto !== 'boolean')
    throw error('POLICY_DISTRIBUTION_REQUIRED', 'Declare la distribución supuesta, su fuente y si es un supuesto');
  if (typeof decidir !== 'function' || typeof costo !== 'function') throw error('POLICY_INCOMPLETE', 'La política necesita decidir y costo');
  return Object.freeze({ nombre, costos: Object.freeze({ ...costos }), distribucion: Object.freeze({ ...distribucion }), decidir, costo });
}

/** Simula las dos políticas sobre los MISMOS escenarios (números aleatorios comunes): la
 *  diferencia por escenario tiene mucha menos varianza que comparar dos simulaciones
 *  separadas. Se adopta la nueva solo si el intervalo al 95 % de la diferencia de costo
 *  queda entero por debajo de cero. */
export function compararConRegla(nueva, actual, generarEscenario, { semilla, escenarios = 5000 }) {
  if (semilla === undefined) throw error('SEED_REQUIRED', 'La simulación declara su semilla');
  const azar = crearAzar(semilla);
  const dif = [], costoNueva = [], costoActual = [];
  for (let i = 0; i < escenarios; i++) {
    const e = generarEscenario(azar);
    const cn = nueva.costo(nueva.decidir(), e), ca = actual.costo(actual.decidir(), e);
    costoNueva.push(cn); costoActual.push(ca); dif.push(cn - ca);
  }
  const media = v => v.reduce((s, x) => s + x, 0) / v.length;
  const m = media(dif), de = Math.sqrt(dif.reduce((s, x) => s + (x - m) ** 2, 0) / (dif.length - 1));
  const margen = 1.96 * de / Math.sqrt(dif.length);
  const r = { nueva: nueva.nombre, actual: actual.nombre, costoMedioNueva: media(costoNueva), costoMedioActual: media(costoActual), diferencia: m, intervalo: [m - margen, m + margen], escenarios, semilla };
  return { ...r, adoptar: m + margen < 0 };
}

export function adoptar(comparacion) {
  if (!comparacion.adoptar) throw error('POLICY_NOT_BETTER_THAN_CURRENT', `${comparacion.nueva} no supera a ${comparacion.actual} en la simulación`, { comparacion });
  return comparacion.nueva;
}

// --- Sobreventa: aceptar L reservas para C cupos, si cada persona llega con probabilidad q.

export function sobreventa({ limite, cupos, precio, compensacion, probabilidadLlegar, fuente, supuesto = true }) {
  return declararPolitica({
    nombre: `aceptar-${limite}`,
    costos: { cupoVacio: precio, personaSinCupo: compensacion },
    distribucion: { tipo: 'binomial', parametros: { probabilidadLlegar }, fuente, supuesto },
    decidir: () => limite,
    costo: (aceptadas, e) => { const llegan = e.llegadas.slice(0, aceptadas).filter(Boolean).length; return Math.max(0, cupos - llegan) * precio + Math.max(0, llegan - cupos) * compensacion; },
  });
}
/** Escenario de sobreventa: para cada posible reserva (hasta `maximo`), si llega o no. */
export const escenarioLlegadas = (maximo, q) => azar => ({ llegadas: Array.from({ length: maximo }, () => azar.siguiente() < q) });

/** Valor esperado exacto de aceptar L, con la binomial: sirve para comprobar la simulación. */
export function costoEsperadoSobreventa({ limite, cupos, precio, compensacion, probabilidadLlegar: q }) {
  let total = 0, comb = 1;
  for (let k = 0; k <= limite; k++) {
    if (k > 0) comb = comb * (limite - k + 1) / k;
    const p = comb * q ** k * (1 - q) ** (limite - k);
    total += p * (Math.max(0, cupos - k) * precio + Math.max(0, k - cupos) * compensacion);
  }
  return total;
}

// --- Reposición de un solo periodo: cuántas capas pedir si la demanda es Poisson.

export function pedido({ cantidad, costoSobrante, costoFaltante, demandaMedia, fuente, supuesto = true }) {
  return declararPolitica({
    nombre: `pedir-${cantidad}`,
    costos: { sobrante: costoSobrante, faltante: costoFaltante },
    distribucion: { tipo: 'poisson', parametros: { demandaMedia }, fuente, supuesto },
    decidir: () => cantidad,
    costo: (q, e) => Math.max(0, q - e.demanda) * costoSobrante + Math.max(0, e.demanda - q) * costoFaltante,
  });
}
export const escenarioDemanda = lambda => azar => ({ demanda: azar.poisson(lambda) });

/** Cantidad crítica: el menor q con P(demanda ≤ q) ≥ faltante / (faltante + sobrante). */
export function cantidadCritica({ costoSobrante, costoFaltante, demandaMedia: l }) {
  const objetivo = costoFaltante / (costoFaltante + costoSobrante);
  let q = 0, p = Math.exp(-l), acumulada = p;
  while (acumulada < objetivo) { q++; p *= l / q; acumulada += p; }
  return { cantidad: q, fraccionCritica: objetivo };
}
