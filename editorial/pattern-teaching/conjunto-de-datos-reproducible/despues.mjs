// DESPUÉS: el conjunto se define por fuentes, corte, semilla y transformación, y se registra.
export function definirConjunto({ fuentes, corte, semilla, transformacion }) {
  if (Number.isNaN(Date.parse(corte))) throw new Error('CUT_INVALID');
  if (!Number.isInteger(semilla)) throw new Error('SEED_REQUIRED');
  if (!transformacion || fuentes.length === 0) throw new Error('DATASET_INCOMPLETE');
  return Object.freeze({
    autoridadEscritura: false,                     // es una foto, no la fuente
    manifiesto: Object.freeze({ fuentes: [...fuentes].sort(), corte, semilla, transformacion })
  });
}

// Misma semilla → misma muestra (generador congruencial simple, suficiente para el ejemplo).
export function muestrear(filas, semilla, proporcion) {
  let estado = semilla;
  const azar = () => (estado = (estado * 1103515245 + 12345) % 2147483648) / 2147483648;
  return filas.filter(() => azar() < proporcion);
}
