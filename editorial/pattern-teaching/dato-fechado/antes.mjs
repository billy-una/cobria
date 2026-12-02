// ANTES: una sola fecha por lectura, y la corrección pisa la anterior.
const lecturas = new Map();

export function registrar(estacion, nivelCm, fecha) {
  lecturas.set(estacion, { nivelCm, fecha });   // ¿fecha de la medición o del envío?
}

export function leer(estacion) {
  return lecturas.get(estacion);
}
