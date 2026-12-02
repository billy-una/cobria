// DESPUÉS: cada cambio dice qué revisión vio; si ya hay otra, se rechaza.
let sendero = Object.freeze({ dificultad: 'media', cerrado: false, revision: 12 });

export function leer() {
  return sendero;
}

export function editar(cambio, revisionEsperada) {
  if (revisionEsperada !== sendero.revision) throw new Error('STALE_REVISION');   // recargar y reintentar
  sendero = Object.freeze({ ...sendero, ...cambio, revision: sendero.revision + 1 });
  return sendero;
}
