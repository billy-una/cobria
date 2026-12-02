// DESPUÉS: todas las partes deben venir de la misma revisión; si no, se dice claramente.
export function armarInforme(partes) {
  if (partes.length === 0) throw new Error('REPORT_EMPTY');
  const revisiones = new Set(partes.map(p => p.revision));
  if (revisiones.size > 1) throw new Error('MIXED_REVISIONS');
  return Object.freeze({ revision: partes[0].revision, partes: partes.map(p => p.nombre) });
}

// Alternativa: pedir todas las partes fijando la revisión objetivo.
export function pedirEnRevision(revision, fuentes) {
  return fuentes.map(fuente => ({ nombre: fuente.nombre, revision, datos: fuente.leerEn(revision) }));
}
