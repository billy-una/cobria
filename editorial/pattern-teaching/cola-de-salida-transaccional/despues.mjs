// DESPUÉS: medición y alerta pendiente se guardan juntas; un publicador la entrega después.
export const mediciones = [];
export const salida = [];                       // la «outbox»

export function registrar(medicion, eventoId, { mismaTransaccion }) {
  if (!mismaTransaccion) throw new Error('OUTBOX_NOT_ATOMIC');
  // En un almacén real, estas dos escrituras forman UNA transacción.
  mediciones.push(medicion);
  salida.push({ eventoId, documentoId: medicion.id, estado: 'pendiente' });
}

export function publicarPendientes(enviar) {
  for (const mensaje of salida.filter(m => m.estado === 'pendiente')) {
    try { enviar(mensaje); mensaje.estado = 'entregado'; }
    catch { /* queda pendiente; se reintenta en la próxima pasada */ }
  }
}
