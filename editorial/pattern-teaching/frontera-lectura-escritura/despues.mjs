// DESPUÉS: (1) la copia de lectura no acepta escrituras; (2) solo existe si los números la justifican.
export function usarResumen({ operacion, resumen }) {
  if (operacion !== 'leer') throw new Error('DERIVED_WRITE_FORBIDDEN');   // se escribe en la fuente
  return Object.freeze({ resumen, autoridadEscritura: false });
}

// Q y W: lecturas y escrituras por día. ahorroLectura: lo que ahorra cada lectura con la copia.
// costoEscritura: lo que añade cada escritura para mantener la copia al día.
export function compensa({ Q, W, ahorroLectura, costoEscritura }) {
  const datos = [Q, W, ahorroLectura, costoEscritura];
  if (!datos.every(n => Number.isFinite(n) && n >= 0)) throw new Error('MEASUREMENTS_INVALID');
  return Q * ahorroLectura > W * costoEscritura;      // equivale a Q/W > ΔW/ΔQ
}
