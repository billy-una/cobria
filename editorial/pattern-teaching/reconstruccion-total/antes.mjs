// ANTES: el mapa se reconstruye encima del que está publicado.
export const mapa = { version: 'v2', total: 5 };

export function reconstruir(fuentes, version) {
  mapa.version = version;
  mapa.total = 0;                                     // el público ya ve un mapa vacío
  for (const fuente of fuentes) mapa.total += fuente.cantidad;   // y si un dato es malo, queda roto
}
