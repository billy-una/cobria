// DESPUÉS: un único expediente canónico por ámbito/id; todo lo demás se lee de él.
const canonico = new Map();   // clave: "ambito/id"

export function guardar({ id, ambito, especie, revisionEsperada }) {
  if (!id) throw new Error('ID_REQUIRED');
  if (!ambito) throw new Error('SCOPE_REQUIRED');
  const clave = `${ambito}/${id}`;
  const actual = canonico.get(clave);
  const revision = actual ? actual.revision : 0;
  if (revisionEsperada !== revision) throw new Error('STALE_REVISION');
  const nuevo = Object.freeze({ id, ambito, especie, revision: revision + 1, autoridad: 'canonica' });
  canonico.set(clave, nuevo);
  return nuevo;
}

export function leer(ambito, id) {
  return canonico.get(`${ambito}/${id}`);   // pantallas y resúmenes leen aquí
}
