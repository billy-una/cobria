// DESPUÉS: la herramienta comprueba capacidad, evidencia y aprobación, y solo PROPONE.
export function proponerAccion({ accion, capacidades, evidencia, aprobacionHumana }) {
  if (!capacidades.includes(`proponer:${accion}`)) throw new Error('CAPABILITY_DENIED');
  if (!evidencia || Object.keys(evidencia).length === 0) throw new Error('EVIDENCE_REQUIRED');
  if (!aprobacionHumana) throw new Error('HUMAN_APPROVAL_REQUIRED');
  return Object.freeze({
    estado: 'propuesta-validada',
    accion,
    evidencia,
    aprobacionDeclarada: true,
    ejecutadaPorModelo: false       // la ejecuta el caso de uso normal, con sus propias reglas
  });
}
