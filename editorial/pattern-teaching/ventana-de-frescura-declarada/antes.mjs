// ANTES: el tablero muestra lo que haya, sin decir de cuándo es.
export function mostrarTablero(tablero) {
  return { focos: tablero.focos };     // ¿de hace 5 minutos o de hace 2 horas?
}
