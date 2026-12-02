// ANTES: cuando el índice falla, alguien añade a mano lo que cree que falta.
export const indice = ['a'];

export function arreglarAMano(especie) {
  indice.push(especie);      // sin comparar con la fuente ni dejar constancia
}
