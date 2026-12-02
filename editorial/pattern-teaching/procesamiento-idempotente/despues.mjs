// DESPUÉS: cada evento tiene identidad; repetirlo no repite el efecto.
const procesados = new Map();   // eventoId → contenido ya aplicado
export const lecturas = [];

export function recibir(eventoId, payload) {
  if (!eventoId) throw new Error('EVENT_ID_REQUIRED');
  const contenido = JSON.stringify(payload);
  if (procesados.has(eventoId)) {
    if (procesados.get(eventoId) !== contenido) throw new Error('IDEMPOTENCY_CONFLICT');   // mismo id, otro dato
    return { aplicado: false, repetido: true };
  }
  procesados.set(eventoId, contenido);         // en un sistema real, en la misma transacción
  lecturas.push({ eventoId, ...payload });
  return { aplicado: true, repetido: false };
}
