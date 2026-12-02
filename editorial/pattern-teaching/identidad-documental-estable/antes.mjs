// ANTES: la identidad de la cámara se arma con su ubicación.
const camaras = new Map();

export function instalar(ubicacion, modelo) {
  const id = `camara@${ubicacion}`;                  // la ubicación ES la identidad
  camaras.set(id, { id, ubicacion, modelo });
  return id;
}

export function mover(id, nuevaUbicacion) {
  const camara = camaras.get(id);
  camaras.delete(id);
  return instalar(nuevaUbicacion, camara.modelo);    // nace «otra» cámara
}

export const buscar = id => camaras.get(id);
