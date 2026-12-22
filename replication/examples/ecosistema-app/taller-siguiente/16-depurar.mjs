// Depurar y capturar con criterio. Un error esperado (una regla del dominio) se informa y
// el programa sigue; uno inesperado (un defecto) no se esconde: se deja salir con su traza.
function validarCantidad(cantidad) {
  if (!Number.isInteger(cantidad) || cantidad < 1)
    throw Object.assign(new Error('Cantidad inválida'), { codigo: 'CANTIDAD_INVALIDA' });
  return cantidad;
}

for (const entrada of [3, 0]) {
  try {
    console.log(`Aceptada: ${validarCantidad(entrada)}`);
  } catch (e) {
    // Captura selectiva: solo el error que sabemos tratar.
    if (e.codigo !== 'CANTIDAD_INVALIDA') throw e;
    console.log(`Rechazada: ${e.codigo}`);
  }
}
