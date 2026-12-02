// DESPUÉS: la ficha copia exactamente los campos que la consulta necesita, ni uno más.
export function proyectar(documento, campos) {
  const ficha = {};
  for (const campo of campos) {
    if (!(campo in documento)) throw new Error('FIELD_NOT_COVERED');   // no se rellena con vacío
    ficha[campo] = documento[campo];
  }
  return Object.freeze({ ...ficha, autoridadEscritura: false });
}

// Equivalencia: la ficha responde lo mismo que el documento original para esos campos.
export function esEquivalente(documento, ficha, campos) {
  return campos.every(campo => ficha[campo] === documento[campo]);
}
