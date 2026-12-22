// Un día de salidas de la reserva, ficticio. Los guías de planta cuestan 0 horas extra; los
// de fuera cuestan 3 por salida.
export const dia = Object.freeze({
  guias: [
    { id: 'ana', idiomas: ['es', 'en'], maximo: 2, costo: 0 },
    { id: 'beto', idiomas: ['es'], maximo: 2, costo: 0 },
    { id: 'carla', idiomas: ['es', 'en'], maximo: 1, costo: 0 },
    { id: 'dario', idiomas: ['es'], maximo: 3, costo: 3 },
    { id: 'elena', idiomas: ['es', 'en'], maximo: 2, costo: 3 },
  ],
  salidas: [
    { id: 's1', hora: '07:00', idioma: 'es', necesita: 2 },
    { id: 's2', hora: '07:00', idioma: 'en', necesita: 1 },
    { id: 's3', hora: '09:00', idioma: 'es', necesita: 1 },
    { id: 's4', hora: '09:00', idioma: 'en', necesita: 1 },
    { id: 's5', hora: '18:00', idioma: 'es', necesita: 2 },
  ],
});
