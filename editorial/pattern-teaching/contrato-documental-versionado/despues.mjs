// DESPUÉS: cada documento declara su versión; el lector acepta un rango y migra a la actual.
const VERSION_ACTUAL = 2;

const migraciones = {
  1: doc => ({ versionEsquema: 2, especieCodigo: doc.codigoEspecie }),   // v1 → v2
};

export function leer(documento) {
  let doc = documento;
  if (!Number.isInteger(doc.versionEsquema)) throw new Error('SCHEMA_VERSION_REQUIRED');
  if (doc.versionEsquema > VERSION_ACTUAL) throw new Error('SCHEMA_VERSION_UNSUPPORTED');
  while (doc.versionEsquema < VERSION_ACTUAL) {
    const migrar = migraciones[doc.versionEsquema];
    if (!migrar) throw new Error('SCHEMA_VERSION_UNSUPPORTED');
    doc = migrar(doc);
  }
  return Object.freeze({ ...doc });
}
