// Generador con semilla (mulberry32): la misma semilla repite la misma simulación. No es
// criptográfico.
export function crearAzar(semilla) {
  if (!Number.isSafeInteger(semilla)) throw Object.assign(new Error('Declare una semilla entera'), { code: 'SEED_REQUIRED' });
  let s = semilla >>> 0;
  const siguiente = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return {
    siguiente,
    /** Poisson por el método de Knuth. */
    poisson(lambda) { const l = Math.exp(-lambda); let k = 0, p = 1; do { k++; p *= siguiente(); } while (p > l); return k - 1; },
  };
}
