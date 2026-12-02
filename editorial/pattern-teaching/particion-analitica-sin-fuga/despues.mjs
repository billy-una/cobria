// DESPUÉS: se reparten ENTIDADES; todas las filas de un árbol van al mismo lado.
export function partirPorEntidad(filas, enEvaluacion) {
  const entrenamiento = filas.filter(f => !enEvaluacion.has(f.entidadId));
  const evaluacion = filas.filter(f => enEvaluacion.has(f.entidadId));
  return auditar({ entrenamiento, evaluacion });
}

// Se audita antes de calcular cualquier métrica.
export function auditar({ entrenamiento, evaluacion }) {
  const vistas = new Set(entrenamiento.map(f => f.entidadId));
  if (evaluacion.some(f => vistas.has(f.entidadId))) throw new Error('ANALYTICS_ENTITY_LEAKAGE');
  return Object.freeze({ entrenamiento, evaluacion, fuga: false });
}
