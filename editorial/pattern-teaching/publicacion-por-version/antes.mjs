// ANTES: la nueva clasificación se escribe directamente en la tabla que lee el público.
export const coberturaPublica = new Map([['parcela-1', 'bosque maduro'], ['parcela-2', 'bosque maduro']]);

export function migrar(nuevaClasificacion) {
  for (const [parcela, valor] of nuevaClasificacion) {
    coberturaPublica.set(parcela, valor);      // a mitad de camino, el público ve una mezcla
    if (valor === undefined) throw new Error('fallo a mitad de la migración');
  }
}
