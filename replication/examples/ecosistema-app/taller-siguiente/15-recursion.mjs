// Recursión: una función que se llama a sí misma para recorrer una jerarquía cuya
// profundidad no se conoce de antemano. Necesita un caso base que no se llama otra vez.
const reserva = {
  nombre: 'reserva', observaciones: 2, partes: [
    { nombre: 'sector norte', observaciones: 1, partes: [
      { nombre: 'sendero del río', observaciones: 4, partes: [] },
    ] },
    { nombre: 'sector sur', observaciones: 3, partes: [] },
  ],
};

function contar(zona, profundidad = 0) {
  if (profundidad > 10) throw new Error('Jerarquía demasiado profunda o con un ciclo');
  // Caso base: una zona sin partes devuelve solo lo suyo.
  return zona.observaciones + zona.partes.reduce((suma, parte) => suma + contar(parte, profundidad + 1), 0);
}
console.log(`Observaciones en toda la reserva: ${contar(reserva)}`);
