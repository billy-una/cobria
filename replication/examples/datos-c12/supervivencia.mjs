// Cancelaciones con censura (enmienda a ENG-023). Una reserva hecha ayer todavía no tuvo
// tiempo de cancelarse: contarla como «no cancelada» baja la tasa. Kaplan-Meier usa a cada
// reserva solo mientras se la observó: la que llega al corte sin cancelar sale del riesgo
// (está censurada) sin contar como éxito ni como fracaso.
const error = (code, message, extra = {}) => Object.assign(new Error(message), { code, ...extra });

/** Kaplan-Meier: S(t) = Π (1 − cancelan_t / en_riesgo_t) sobre los días con cancelaciones.
 *  Cada fila trae `dias` observados y `cancelo` (true si el evento ocurrió ese día). */
export function kaplanMeier(filas) {
  if (filas.some(f => !(f.dias >= 0) || typeof f.cancelo !== 'boolean')) throw error('SURVIVAL_ROW_INVALID', 'Cada reserva trae días observados y si canceló');
  const dias = [...new Set(filas.filter(f => f.cancelo).map(f => f.dias))].sort((a, b) => a - b);
  let s = 1;
  const curva = [{ dia: 0, sobrevive: 1 }];
  for (const d of dias) {
    const enRiesgo = filas.filter(f => f.dias >= d).length, cancelan = filas.filter(f => f.cancelo && f.dias === d).length;
    s *= 1 - cancelan / enRiesgo;
    curva.push({ dia: d, sobrevive: s, enRiesgo, cancelan });
  }
  return { curva, sobreviveHasta: t => [...curva].reverse().find(c => c.dia <= t).sobrevive };
}

/** La tasa ingenua: canceladas sobre todas, sin mirar cuánto se observó a cada una. */
export const tasaIngenua = filas => filas.filter(f => f.cancelo).length / filas.length;
