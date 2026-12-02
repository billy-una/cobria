// ANTES: el repositorio busca por id y el ámbito es un filtro que cada pantalla «recuerda».
const observaciones = new Map([
  ['obs-184', { id: 'obs-184', ambito: 'corcovado', especie: 'jaguar' }]   // dato sensible de otra reserva
]);

export function buscar(id) {
  return observaciones.get(id);      // no sabe de qué reserva es quien pregunta
}
