// DESPUÉS: no hay operación sin ámbito; la clave y la comprobación lo incluyen siempre.
const observaciones = new Map();   // clave: "ambito/id"

export function guardar(ambito, documento) {
  if (!ambito) throw new Error('SCOPE_REQUIRED');
  if (documento.ambito !== ambito) throw new Error('SCOPE_DENIED');
  observaciones.set(`${ambito}/${documento.id}`, Object.freeze({ ...documento }));
}

export function buscar(ambitoSolicitado, id) {
  if (!ambitoSolicitado) throw new Error('SCOPE_REQUIRED');   // falla antes de tocar el almacén
  const documento = observaciones.get(`${ambitoSolicitado}/${id}`);
  if (!documento) throw new Error('NOT_FOUND');               // igual si no existe o si es de otra reserva
  return documento;
}

export function comprobarAcceso(ambitoSolicitado, documento) {
  if (documento.ambito !== ambitoSolicitado) throw new Error('SCOPE_DENIED');
  return { acceso: 'permitido' };
}
