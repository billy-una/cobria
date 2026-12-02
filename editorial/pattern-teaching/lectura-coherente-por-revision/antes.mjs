// ANTES: el informe pide cada parte por separado y toma «lo último» de cada una.
export function armarInforme(obtenerMapa, obtenerEstadisticas) {
  const mapa = obtenerMapa();                     // revisión 884
  const estadisticas = obtenerEstadisticas();     // entretanto llegó la 885
  return { mapa, estadisticas };                  // el mapa no coincide con las cifras
}
