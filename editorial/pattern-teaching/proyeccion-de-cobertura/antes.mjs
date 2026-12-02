// ANTES: la tableta sin conexión se lleva el documento completo de cada zona.
export function prepararFichaOffline(documento) {
  return { ...documento };    // incluye detalle interno que el guardaparque no necesita
}
