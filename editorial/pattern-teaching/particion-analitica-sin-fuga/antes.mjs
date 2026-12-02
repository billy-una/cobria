// ANTES: se reparten las FILAS al azar; el mismo árbol cae en entrenamiento y en evaluación.
export function partir(filas) {
  const entrenamiento = [], evaluacion = [];
  filas.forEach((fila, i) => (i % 2 === 0 ? entrenamiento : evaluacion).push(fila));
  return { entrenamiento, evaluacion };
}
