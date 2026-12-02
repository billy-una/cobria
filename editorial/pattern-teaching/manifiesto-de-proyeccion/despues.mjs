// DESPUÉS: el mapa se publica con un manifiesto que dice exactamente de qué salió.
const HUELLA = /^[0-9a-f]{64}$/;   // SHA-256 en hexadecimal

export function crearManifiesto({ version, fuentes, huellas, responsable }) {
  if (!version || !responsable || fuentes.length === 0) throw new Error('PROVENANCE_INCOMPLETE');
  for (const fuente of fuentes) {
    if (!HUELLA.test(huellas[fuente] ?? '')) throw new Error('PROVENANCE_INCOMPLETE');
  }
  return Object.freeze({
    version, responsable,
    fuentes: [...fuentes].sort(),
    huellas: Object.freeze({ ...huellas })   // permiten comprobar que el archivo no cambió
  });
}
