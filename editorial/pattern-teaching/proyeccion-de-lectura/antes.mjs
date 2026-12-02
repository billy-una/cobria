// ANTES: el panel guarda sus propios conteos y además se corrigen a mano.
const panel = { tucan: 0 };

export function alRegistrarAvistamiento(observacion) {
  panel[observacion.especie] = (panel[observacion.especie] ?? 0) + observacion.cantidad;   // de todas las reservas
}

export function corregirPanel(especie, cantidad) {
  panel[especie] = cantidad;       // el panel se vuelve una segunda «verdad»
}

export function leerPanel() {
  return { ...panel };
}
