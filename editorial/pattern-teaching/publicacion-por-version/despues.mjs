// DESPUÉS: la nueva versión se construye aparte; publicar es cambiar un puntero, de una vez.
export function proponerPublicacion({ activa, candidata, verificada }) {
  if (!candidata || candidata === activa) throw new Error('CANDIDATE_INVALID');
  if (!verificada) throw new Error('CANDIDATE_NOT_VERIFIED');
  return Object.freeze({
    activaPropuesta: candidata,
    anterior: activa,          // se conserva para poder volver atrás
    persistida: false          // es una propuesta; el cambio lo confirma otro paso
  });
}

export function revertir(propuesta) {
  return Object.freeze({ activaPropuesta: propuesta.anterior, anterior: propuesta.activaPropuesta, persistida: false });
}
