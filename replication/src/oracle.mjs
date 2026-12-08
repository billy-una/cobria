// Oráculo de pruebas: compara colecciones por huella tras normalizarlas (mismos campos,
// mismo orden por ámbito e id), sin depender del orden en que las devuelve el motor.
import { huella } from "./core/cobria.mjs";

export const normalizeDocuments = values => values
  .map(({ id, scope, status, value, revision, projected, sourceRevision }) =>
    ({ id, scope, status, value, revision, projected, sourceRevision }))
  .sort((left, right) => `${left.scope}\u0000${left.id}`.localeCompare(`${right.scope}\u0000${right.id}`));

export const equivalentDocuments = (left, right) =>
  huella(normalizeDocuments(left)) === huella(normalizeDocuments(right));

export function oracleProjection(canonical, transform) {
  return canonical.map(transform).filter(Boolean);
}

// Un fallo se considera bien manejado si se detectó, se recuperó y lo activo se conservó.
export function oracleFailure({ detected, recovered, activePreserved = true }) {
  return Boolean(detected && recovered && activePreserved);
}
