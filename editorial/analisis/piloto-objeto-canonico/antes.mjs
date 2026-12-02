// ANTES: cada pantalla guarda su propia copia del conteo.
const conteoPantallaCampo = new Map();
const conteoPantallaResumen = new Map();

export function registrarDesdeCampo(id, cantidad) {
  conteoPantallaCampo.set(id, cantidad);          // escribe su copia
}

export function corregirDesdeResumen(id, cantidad) {
  conteoPantallaResumen.set(id, cantidad);        // escribe OTRA copia
}

export function leer(id) {
  return { campo: conteoPantallaCampo.get(id), resumen: conteoPantallaResumen.get(id) };
}
