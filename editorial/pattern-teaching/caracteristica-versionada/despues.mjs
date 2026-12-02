// DESPUÉS: cada fórmula tiene versión; el valor viaja siempre con la fórmula que lo produjo.
const FORMULAS = {
  'is-1': ({ humedad, lluvia7d }) => 100 - humedad - lluvia7d,
  'is-2': ({ humedad, lluvia7d }) => Math.max(0, 100 - humedad - lluvia7d * 2),   // la lluvia pesa el doble
};

export function calcular({ humedad, lluvia7d, formula }) {
  const f = FORMULAS[formula];
  if (!f) throw new Error('FEATURE_VERSION_UNKNOWN');
  if (![humedad, lluvia7d].every(Number.isFinite)) throw new Error('FEATURE_INPUT_MISSING');
  return Object.freeze({ valor: f({ humedad, lluvia7d }), formula });
}

export function comparables(a, b) {
  return a.formula === b.formula;     // solo se comparan valores de la misma versión
}
