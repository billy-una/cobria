// ANTES: gana la última escritura, aunque esté basada en datos viejos.
export const sendero = { dificultad: 'media', cerrado: false, revision: 12 };

export function editar(cambio) {
  Object.assign(sendero, cambio, { revision: sendero.revision + 1 });
}
