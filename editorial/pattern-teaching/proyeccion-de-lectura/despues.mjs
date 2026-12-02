// DESPUÉS: el panel se calcula desde las observaciones de un ámbito; es descartable y de solo lectura.
export function construirPanel(ambito, observaciones) {
  const propias = observaciones.filter(o => o.ambito === ambito);
  if (propias.length === 0) throw new Error('PROJECTION_EMPTY');
  const conteos = {};
  for (const o of propias) conteos[o.especie] = (conteos[o.especie] ?? 0) + o.cantidad;
  return Object.freeze({
    ambito,
    conteos: Object.freeze(conteos),
    fuente: 'observaciones',          // de dónde sale
    autoridadEscritura: false         // no se corrige; se reconstruye
  });
}
