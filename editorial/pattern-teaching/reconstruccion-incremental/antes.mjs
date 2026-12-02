// ANTES: cada pasada suma todos los cambios recibidos, aunque ya se hubieran contado.
export const conteo = { visitantes: 0 };

export function aplicar(cambios) {
  for (const cambio of cambios) conteo.visitantes += 1;   // no recuerda hasta dónde llegó
}
