// DESPUÉS: la historia se compone de eventos completos, ordenados por cuándo ocurrieron.
const CAMPOS = ['ocurridoEn', 'revision', 'responsable', 'accion'];

export function narrar(eventos) {
  for (const evento of eventos) {
    const faltan = CAMPOS.filter(campo => evento[campo] === undefined || evento[campo] === '');
    if (faltan.length) throw new Error(`AUDIT_EVENT_INCOMPLETE: falta ${faltan.join(', ')}`);
  }
  const ordenados = [...eventos].sort((a, b) => Date.parse(a.ocurridoEn) - Date.parse(b.ocurridoEn));
  return Object.freeze({
    historia: ordenados.map(e => `${e.ocurridoEn}: ${e.accion}`),
    detalle: ordenados.map(e => ({ ...e })),    // cada línea enlaza revisión y responsable
    completa: true,
    autoridad: false                            // explica lo que pasó; no decide ni corrige
  });
}
