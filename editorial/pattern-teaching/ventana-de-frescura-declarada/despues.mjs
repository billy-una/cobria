// DESPUÉS: el tablero declara cuándo se generó y cuánto atraso tolera; quien lo lee decide.
export function evaluarFrescura({ generadoEn, consultadoEn, frescuraMaxMin }) {
  const edadMin = Math.round((Date.parse(consultadoEn) - Date.parse(generadoEn)) / 60000);
  if (Number.isNaN(edadMin) || edadMin < 0) throw new Error('FRESHNESS_TIME_INVALID');
  if (edadMin > frescuraMaxMin) throw new Error('FRESHNESS_EXCEEDED');
  return Object.freeze({ edadMin, vigente: true });
}

// Política del lector: si está vencido, mostrar con aviso en vez de fallar en silencio.
export function mostrarTablero(tablero, consultadoEn) {
  try {
    const { edadMin } = evaluarFrescura({ ...tablero, consultadoEn });
    return { focos: tablero.focos, edadMin, aviso: null };
  } catch (error) {
    if (error.message !== 'FRESHNESS_EXCEEDED') throw error;
    return { focos: tablero.focos, edadMin: null, aviso: 'Datos vencidos: confirme por radio' };
  }
}
