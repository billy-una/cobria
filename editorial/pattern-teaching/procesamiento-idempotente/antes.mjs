// ANTES: cada entrega del sensor se aplica, aunque sea la misma lectura reenviada.
export const lecturas = [];

export function recibir(eventoId, payload) {
  lecturas.push({ eventoId, ...payload });     // un reenvío crea una segunda lectura
}
