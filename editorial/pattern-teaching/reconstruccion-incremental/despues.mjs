// DESPUÉS: un cursor recuerda la última revisión aplicada; cada pasada procesa solo lo nuevo.
export function aplicarDesde(cursor, cambios) {
  const nuevos = cambios.filter(c => c.revision > cursor).sort((a, b) => a.revision - b.revision);
  if (nuevos.length === 0) throw new Error('NO_NEW_REVISIONS');
  return Object.freeze({
    procesadas: nuevos.map(c => c.id),
    cursor: nuevos.at(-1).revision          // se guarda junto con el resultado
  });
}

// Control: lo incremental debe coincidir con contar todo desde cero.
export function coincideConTotal(procesadasAcumuladas, cambiosTotales) {
  const ids = lista => [...new Set(lista)].sort().join();
  return ids(procesadasAcumuladas) === ids(cambiosTotales.map(c => c.id));
}
