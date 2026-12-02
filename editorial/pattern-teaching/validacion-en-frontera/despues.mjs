// DESPUÉS: la frontera valida antes de escribir; o entra limpio, o no entra.
const almacen = [];

export function recibir({ latitud, longitud, especie }) {
  const errores = [];
  if (!(Math.abs(latitud) <= 90) || !(Math.abs(longitud) <= 180)) errores.push('COORDINATES_INVALID');
  if (typeof especie !== 'string' || !especie.trim()) errores.push('SPECIES_REQUIRED');
  if (errores.length) {
    const error = new Error(errores[0]);
    error.errores = errores;                      // todos los motivos, no solo el primero
    throw error;                                  // y sin escritura parcial
  }
  const limpio = Object.freeze({ latitud, longitud, especie: especie.trim().toLowerCase(), validada: true });
  almacen.push(limpio);
  return limpio;
}

export function cantidadGuardada() {
  return almacen.length;
}
