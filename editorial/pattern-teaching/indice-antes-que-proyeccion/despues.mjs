// DESPUÉS: se mide primero el mejor índice; la proyección solo gana si ahorra más de lo que cuesta.
// Todos los valores son milisegundos por consulta (o su equivalente medido).
export function decidir({ ahorroIndice, ahorroProyeccion, costoProyeccion, mismasRespuestas = true }) {
  const medidas = [ahorroIndice, ahorroProyeccion, costoProyeccion];
  if (!medidas.every(n => Number.isFinite(n) && n >= 0)) throw new Error('MEASUREMENTS_INVALID');
  if (!mismasRespuestas) throw new Error('ANSWERS_NOT_EQUIVALENT');     // si responde distinto, no sirve
  const gananciaNeta = ahorroProyeccion - costoProyeccion;
  return Object.freeze({
    decision: ahorroIndice >= gananciaNeta ? 'indice' : 'proyeccion',
    gananciaNeta
  });
}
