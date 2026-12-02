// DESPUÉS: solo se propone retirar si nadie lo usa y la fuente sigue disponible.
export function proponerRetiro({ consumidores, fuenteDisponible }) {
  if (!Number.isInteger(consumidores) || consumidores < 0) throw new Error('MEASUREMENTS_INVALID');
  if (consumidores > 0) throw new Error('PROJECTION_IN_USE');
  if (!fuenteDisponible) throw new Error('SOURCE_REQUIRED');      // así se puede rehacer si hiciera falta
  return Object.freeze({ estado: 'retiro-propuesto', persistido: false });
}

// Fases: detener escritores → observar una ventana reversible → retirar los datos.
export function siguienteFase(fase) {
  const fases = ['retiro-propuesto', 'escritores-detenidos', 'ventana-observada', 'retirada'];
  const i = fases.indexOf(fase);
  if (i < 0 || i === fases.length - 1) throw new Error('PHASE_INVALID');
  return fases[i + 1];
}
