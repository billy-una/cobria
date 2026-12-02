// ANTES: se guarda lo que llega; cada lector «arregla» los datos a su manera.
const almacen = [];

export function recibir(formulario) {
  almacen.push(formulario);                       // sin revisar nada
}

export function especiesParaMapa() {
  return almacen.filter(f => Math.abs(f.latitud) <= 90).map(f => f.especie.toLowerCase());
}

export function especiesParaInforme() {
  return almacen.map(f => f.especie);             // otro lector, otra regla
}
