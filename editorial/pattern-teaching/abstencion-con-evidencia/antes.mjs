// ANTES: el asistente siempre responde con su mejor candidato, aunque apenas esté seguro.
export function identificar({ confianza, candidatos }) {
  return { especie: candidatos[0], confianza };     // con 0.41 también «responde»
}
