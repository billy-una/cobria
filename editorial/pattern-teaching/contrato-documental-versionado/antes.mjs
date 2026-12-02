// ANTES: se renombró el campo y el lector solo entiende el formato nuevo.
export function leerObservacion(documento) {
  return { especie: documento.especieCodigo };   // las tabletas viejas aún envían codigoEspecie
}
