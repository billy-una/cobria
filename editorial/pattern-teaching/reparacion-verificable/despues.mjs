// DESPUÉS: se calcula la diferencia con la fuente, se repara desde ella y se comprueba.
export function diferencias(fuente, indice) {
  return {
    faltantes: fuente.filter(x => !indice.includes(x)),
    sobrantes: indice.filter(x => !fuente.includes(x))
  };
}

export function reparar(fuente, indice) {
  const { faltantes, sobrantes } = diferencias(fuente, indice);
  if (faltantes.length === 0 && sobrantes.length === 0) throw new Error('NO_DIFFERENCE');
  const nuevo = [...fuente].sort();                  // se regenera desde la fuente
  const comprobado = diferencias(fuente, nuevo);
  return Object.freeze({
    reparados: faltantes, retirados: sobrantes,      // evidencia del incidente
    equivalente: comprobado.faltantes.length === 0 && comprobado.sobrantes.length === 0,
    indice: nuevo
  });
}
