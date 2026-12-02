// DESPUÉS: cada lectura guarda cuándo ocurrió, cuándo se supo y de dónde vino.
const historial = [];   // solo se añade; nunca se reescribe

export function registrar({ estacion, nivelCm, observadoEn, conocidoEn, procedencia }) {
  if (!procedencia) throw new Error('PROVENANCE_REQUIRED');
  if (Date.parse(conocidoEn) < Date.parse(observadoEn)) throw new Error('TIME_ORDER_INVALID');
  const lectura = Object.freeze({ estacion, nivelCm, observadoEn, conocidoEn, procedencia });
  historial.push(lectura);
  return lectura;
}

// ¿Qué nivel creíamos que hubo en `observadoEn`, con lo que se sabía en `corte`?
export function segunLoSabido(estacion, observadoEn, corte) {
  return historial
    .filter(l => l.estacion === estacion && l.observadoEn === observadoEn)
    .filter(l => Date.parse(l.conocidoEn) <= Date.parse(corte))
    .sort((a, b) => Date.parse(a.conocidoEn) - Date.parse(b.conocidoEn))
    .at(-1);   // la última versión conocida antes del corte
}
