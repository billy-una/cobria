// Una cifra sacada de una muestra trae ruido (contrato ENG-023). Si el promedio de ventas pasó
// de 5200 a 5450 colones, ¿mejoró el negocio o es azar? El intervalo lo dice: si incluye el
// cero, el cambio no se anuncia. Supone observaciones independientes; con datos agrupados
// (varias compras de la misma persona) el intervalo sale demasiado estrecho.
import { crearAzar } from './azar.mjs';
import { separarFaltantes, percentil } from './describir.mjs';

const error = (code, message, extra = {}) => Object.assign(new Error(message), { code, ...extra });
const media = v => v.reduce((s, x) => s + x, 0) / v.length;
export const mediana = v => percentil([...v].sort((a, b) => a - b), 0.5);

/** Error estándar de la media: desviación muestral / √n. */
export function errorEstandar(valores) {
  const { presentes } = separarFaltantes(valores);
  if (presentes.length < 2) throw error('METRIC_SAMPLE_TOO_SMALL', 'Se necesitan al menos dos valores');
  const m = media(presentes);
  const varianza = presentes.reduce((s, x) => s + (x - m) ** 2, 0) / (presentes.length - 1);
  return Math.sqrt(varianza / presentes.length);
}

/** Intervalo por bootstrap de percentiles: se remuestrea con reemplazo, se calcula el
 *  estadístico en cada remuestra y se toman los percentiles. Con semilla, se repite igual. */
export function bootstrap(valores, { estadistico = media, repeticiones = 2000, nivel = 0.95, semilla } = {}) {
  const { presentes } = separarFaltantes(valores);
  if (presentes.length < 10) throw error('METRIC_SAMPLE_TOO_SMALL', 'El bootstrap necesita al menos 10 valores');
  const azar = crearAzar(semilla);
  const estimados = Array.from({ length: repeticiones }, () => estadistico(azar.remuestrear(presentes))).sort((a, b) => a - b);
  const cola = (1 - nivel) / 2;
  return { estimado: estadistico(presentes), inferior: percentil(estimados, cola), superior: percentil(estimados, 1 - cola), nivel, repeticiones, semilla, n: presentes.length };
}

/** Compara dos períodos con el intervalo de la diferencia. Si incluye el cero, el cambio
 *  queda dentro del ruido y no se anuncia. */
export function compararPeriodos(antes, despues, { estadistico = media, repeticiones = 2000, nivel = 0.95, semilla } = {}) {
  const a = separarFaltantes(antes).presentes, b = separarFaltantes(despues).presentes;
  if (a.length < 10 || b.length < 10) throw error('METRIC_SAMPLE_TOO_SMALL', 'Cada período necesita al menos 10 valores');
  const azar = crearAzar(semilla);
  const difs = Array.from({ length: repeticiones }, () => estadistico(azar.remuestrear(b)) - estadistico(azar.remuestrear(a))).sort((x, y) => x - y);
  const cola = (1 - nivel) / 2;
  const intervalo = { inferior: percentil(difs, cola), superior: percentil(difs, 1 - cola), nivel };
  const anunciable = intervalo.inferior > 0 || intervalo.superior < 0;
  return { diferencia: estadistico(b) - estadistico(a), intervalo, anunciable, nA: a.length, nB: b.length };
}

/** Solo devuelve el anuncio si el intervalo excluye el cero. */
export function anunciarCambio(comparacion) {
  if (!comparacion.anunciable) throw error('METRIC_CHANGE_WITHIN_NOISE', 'El intervalo incluye el cero: el cambio puede ser azar y no se anuncia', { intervalo: comparacion.intervalo });
  return { sube: comparacion.diferencia > 0, diferencia: comparacion.diferencia, intervalo: comparacion.intervalo };
}

/** Regresión a la media: se eligen los peores días de un período y, sin hacer nada, al
 *  período siguiente «mejoran». Los dos períodos salen del mismo proceso con semilla. */
export function simularRegresionALaMedia({ semilla = 11, dias = 200, peores = 20 } = {}) {
  const azar = crearAzar(semilla);
  // Cada día tiene un nivel propio estable más ruido diario.
  const nivel = Array.from({ length: dias }, () => azar.normal(30, 4));
  const periodo = () => nivel.map(n => n + azar.normal(0, 6));
  const p1 = periodo(), p2 = periodo();
  const elegidos = p1.map((v, i) => [v, i]).sort((x, y) => x[0] - y[0]).slice(0, peores).map(([, i]) => i);
  return { antes: media(elegidos.map(i => p1[i])), despues: media(elegidos.map(i => p2[i])), poblacion: media(p1) };
}
