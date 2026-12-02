// DESPUÉS: cada derivado declara beneficio, costo y consumidores; se aprueba solo si deja margen.
export function evaluarPropuesta({ beneficioMensual, costoMensual, consumidores }) {
  const montos = [beneficioMensual, costoMensual];
  if (!montos.every(n => Number.isFinite(n) && n >= 0) || !Number.isInteger(consumidores)) {
    throw new Error('MEASUREMENTS_INVALID');
  }
  if (consumidores <= 0) throw new Error('OWNER_OR_CONSUMER_REQUIRED');
  const margen = beneficioMensual - costoMensual;
  return Object.freeze({ decision: margen > 0 ? 'aprobar' : 'rechazar', margen });
}

// El sistema tiene un tope: aunque haya margen, no se pasa del presupuesto total.
export function cabeEnPresupuesto(costosActuales, costoNuevo, tope) {
  return costosActuales.reduce((a, b) => a + b, 0) + costoNuevo <= tope;
}
