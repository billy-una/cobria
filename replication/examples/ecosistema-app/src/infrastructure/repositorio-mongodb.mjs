/** Adaptador MongoDB. Recibe colecciones inyectadas para mantener el dominio independiente del controlador.
 *  Requiere un índice único sobre { ambito: 1, id: 1 } en la colección de documentos: es lo que
 *  hace atómica la escritura condicional de `guardar`. */
export const INDICES_REQUERIDOS = Object.freeze([{ campos: { ambito: 1, id: 1 }, unico: true }]);
const CLAVE_DUPLICADA = 11000;

export class RepositorioMongoDB {
  constructor(documentos, operaciones) {
    this.documentos = documentos;
    this.operaciones = operaciones;
  }

  // Comprobar y escribir en una sola operación del almacén. Leer primero y escribir después
  // deja una ventana en la que dos escrituras con la misma revisión pasan la comprobación y la
  // última pisa a la primera (actualización perdida). Aquí la revisión va en el filtro: si el
  // documento existe con una revisión igual o mayor, no coincide, el upsert intenta insertar y
  // el índice único lo rechaza con clave duplicada.
  async guardar(documento) {
    const filtro = { ambito: documento.ambito, id: documento.id, revision: { $lt: documento.revision } };
    try {
      await this.documentos.replaceOne(filtro, { ...documento }, { upsert: true });
    } catch (error) {
      if (error?.code === CLAVE_DUPLICADA) throw new ErrorCobria('STALE_REVISION', 'Revisión obsoleta');
      throw error;
    }
  }

  async listar(ambito) { return this.documentos.find({ ambito }).toArray(); }

  async buscarOperacion(ambito, clave) {
    return this.operaciones.findOne({ ambito, clave });
  }

  async registrarOperacion(ambito, clave, firma, resultado) {
    await this.operaciones.updateOne(
      { ambito, clave },
      { $setOnInsert: { ambito, clave, firma, resultado } },
      { upsert: true },
    );
  }
}
import { ErrorCobria } from '../domain/error-cobria.mjs';
