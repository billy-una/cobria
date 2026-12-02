// ANTES: el mapa viejo se borra sin mirar quién lo usa ni si se puede rehacer.
export const derivados = new Map([['mapa-2019', { consumidores: 1 }]]);

export function borrar(nombre) {
  derivados.delete(nombre);     // el informe que aún lo leía se rompe mañana
}
