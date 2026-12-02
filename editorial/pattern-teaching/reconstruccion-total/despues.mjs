// DESPUÉS: se calcula una candidata aparte, se verifica, y la publicada no se toca mientras tanto.
export function construirCandidata(fuentes, version) {
  for (const fuente of fuentes) {
    if (!Number.isInteger(fuente.cantidad) || fuente.cantidad < 0) throw new Error('REBUILD_INVALID');
  }
  const total = fuentes.reduce((suma, fuente) => suma + fuente.cantidad, 0);
  return Object.freeze({ estado: 'candidata-calculada', version, total, fuentes: fuentes.length, equivalenciaVerificada: false });
}

// Se verifica contra un cálculo independiente antes de proponer la publicación.
export function verificar(candidata, totalEsperado) {
  if (candidata.total !== totalEsperado) throw new Error('REBUILD_MISMATCH');
  return Object.freeze({ ...candidata, equivalenciaVerificada: true });
}
