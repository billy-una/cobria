// ANTES: cada equipo pide su tablero y se aprueba siempre.
export const tableros = [];

export function solicitarTablero(equipo) {
  tableros.push({ equipo });          // sin costo, sin beneficio, sin responsable ni fecha de revisión
  return 'aprobado';
}
