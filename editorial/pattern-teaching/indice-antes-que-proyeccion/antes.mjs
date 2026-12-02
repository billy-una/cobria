// ANTES: la consulta es lenta y se crea una copia nueva sin probar nada más barato.
export const derivados = [];

export function acelerarBusqueda(nombre) {
  derivados.push({ nombre, tipo: 'proyeccion' });   // otra copia que mantener para siempre
  return 'proyeccion';
}
