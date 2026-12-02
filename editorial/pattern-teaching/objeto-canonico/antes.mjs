// ANTES: cada pantalla guarda su propia copia del expediente del árbol.
const copiaCampo = new Map();
const copiaOficina = new Map();

export function editarEnCampo(id, especie) {
  copiaCampo.set(id, { id, especie });        // escribe su copia
}

export function editarEnOficina(id, especie) {
  copiaOficina.set(id, { id, especie });      // escribe OTRA copia
}

export function leer(id) {
  return { campo: copiaCampo.get(id)?.especie, oficina: copiaOficina.get(id)?.especie };
}
