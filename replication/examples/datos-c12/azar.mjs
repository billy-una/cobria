// Generador con semilla (mulberry32). La misma semilla da siempre los mismos datos, así que
// una prueba o un análisis se repite exactamente. No es criptográfico: para tokens o claves
// se usa node:crypto (manual 56).
const error = (code, message) => Object.assign(new Error(message), { code });

export function crearAzar(semilla) {
  if (!Number.isSafeInteger(semilla)) throw error('SEED_REQUIRED', 'Declare una semilla entera');
  let estado = semilla >>> 0;
  const siguiente = () => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const normal = (media = 0, desviacion = 1) => {
    // Box-Muller; 1 - u evita log(0).
    const u = 1 - siguiente(), v = siguiente();
    return media + desviacion * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  return {
    siguiente,
    entero: (min, max) => min + Math.floor(siguiente() * (max - min + 1)),
    normal,
    /** Lognormal: montos y duraciones con cola larga a la derecha. */
    lognormal: (mu, sigma) => Math.exp(normal(mu, sigma)),
    /** Poisson por el método de Knuth: llegadas por día con media lambda. */
    poisson(lambda) { const l = Math.exp(-lambda); let k = 0, p = 1; do { k++; p *= siguiente(); } while (p > l); return k - 1; },
    elegir: lista => lista[Math.floor(siguiente() * lista.length)],
    /** Muestra con reemplazo del mismo tamaño (bootstrap). */
    remuestrear: lista => Array.from(lista, () => lista[Math.floor(siguiente() * lista.length)]),
  };
}
