// ANTES: el estudio toma «lo que haya hoy» en el orden en que llegue.
export function prepararEstudio(observaciones) {
  const muestra = observaciones.filter(() => Math.random() < 0.5);   // otra muestra en cada ejecución
  return { filas: muestra.length };                                  // sin corte, sin semilla, sin fuentes
}
