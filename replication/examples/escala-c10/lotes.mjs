// Tareas nocturnas acotadas (contrato ENG-010). Recorre ámbitos en lotes de tamaño fijo,
// en orden estable, y deja un cursor para reanudar sin repetir lo ya hecho. Nunca lee
// todos los ámbitos de una vez ni sigue si un lote falla.

export async function recorrerPorLotes({ ambitos, tamano, procesar, cursor = null, maxLotes = Infinity }) {
  if (!Number.isSafeInteger(tamano) || tamano < 1 || tamano > 1000)
    throw Object.assign(new Error('El tamaño de lote debe estar entre 1 y 1000'), { code: 'BATCH_SIZE_INVALID' });
  if (!Array.isArray(ambitos) || ambitos.some(a => typeof a !== 'string' || !a))
    throw Object.assign(new Error('Ámbitos inválidos'), { code: 'BATCH_SCOPES_INVALID' });
  const pendientes = [...new Set(ambitos)].sort().filter(a => cursor === null || a > cursor);
  let lotes = 0, procesados = 0;
  while (pendientes.length && lotes < maxLotes) {
    const lote = pendientes.slice(0, tamano);
    try { await procesar(lote); }
    catch (error) { return { completo: false, lotes, procesados, cursor, error: error.code ?? error.message }; }
    pendientes.splice(0, lote.length);
    lotes++; procesados += lote.length; cursor = lote.at(-1);
  }
  return { completo: pendientes.length === 0, lotes, procesados, cursor };
}
