// DESPUÉS: un único registro canónico; todo lo demás se lee de él.
const canonico = new Map();   // clave: "ambito/id"

export function guardar({ id, ambito, cantidad, revisionEsperada }) {
  if (!id || !ambito) throw new Error('IDENTIDAD_REQUERIDA');
  if (!Number.isInteger(cantidad) || cantidad < 1) throw new Error('CANTIDAD_INVALIDA');
  const clave = `${ambito}/${id}`;
  const actual = canonico.get(clave);
  const revision = actual ? actual.revision : 0;
  if (revisionEsperada !== revision) throw new Error('REVISION_OBSOLETA');
  const nuevo = Object.freeze({ id, ambito, cantidad, revision: revision + 1 });
  canonico.set(clave, nuevo);
  return nuevo;
}

export function leer(ambito, id) {
  return canonico.get(`${ambito}/${id}`);   // pantallas y resúmenes leen aquí
}
