// ANTES: el resumen público también se edita, y deja de coincidir con las muestras.
export const muestras = [{ punto: 'rio-1', calidad: 'regular' }];
export const resumen = { calidad: 'regular' };

export function editarResumen(cambio) {
  Object.assign(resumen, cambio);     // ahora el resumen dice una cosa y las muestras otra
}
