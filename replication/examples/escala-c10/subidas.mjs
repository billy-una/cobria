// Subidas en cuarentena (contrato ENG-012). Un archivo subido no se sirve hasta que un
// analizador lo libera. El tipo se decide por los primeros bytes, no por el nombre ni por
// lo que declara el cliente, y el nombre original nunca se usa como ruta.
import { createHash } from 'node:crypto';

// Firmas de los tipos que acepta el taller. Ampliar la lista es una decisión explícita.
const FIRMAS = [
  { tipo: 'image/png', bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  { tipo: 'image/jpeg', bytes: [0xff, 0xd8, 0xff] },
  { tipo: 'application/pdf', bytes: [0x25, 0x50, 0x44, 0x46, 0x2d] }, // "%PDF-"
];

export function detectarTipo(bytes) {
  return FIRMAS.find(f => f.bytes.every((b, i) => bytes[i] === b))?.tipo ?? null;
}

const error = (code, message) => Object.assign(new Error(message), { code });

// Analizador de ejemplo: rechaza PDF con acciones o JavaScript incrustado. En una
// instalación real este papel lo cumple un antivirus o un servicio de análisis externo.
export async function analizadorDemostrativo(bytes, tipo) {
  if (tipo !== 'application/pdf') return { limpio: true };
  const texto = Buffer.from(bytes).toString('latin1');
  return /\/(JavaScript|JS|OpenAction|Launch)\b/.test(texto)
    ? { limpio: false, motivo: 'PDF con acciones automáticas' }
    : { limpio: true };
}

export function crearCuarentena({ tamanoMaximo, tiposPermitidos, analizar }) {
  if (!Number.isSafeInteger(tamanoMaximo) || tamanoMaximo < 1) throw error('UPLOAD_CONFIG_INVALID', 'Tamaño máximo inválido');
  if (typeof analizar !== 'function') throw error('UPLOAD_CONFIG_INVALID', 'Falta el analizador');
  const permitidos = new Set(tiposPermitidos);
  const archivos = new Map(); // id → { ambito, actorId, tipo, nombreVisible, bytes, estado, motivo }

  return {
    // Recibe el archivo y lo deja en cuarentena. Devuelve el id interno, que es el
    // resumen del contenido con su ámbito: no depende del nombre que mandó el cliente.
    async recibir({ actorId, ambito, nombre, tipoDeclarado, bytes }) {
      if (!actorId || !ambito) throw error('UPLOAD_IDENTITY_REQUIRED', 'La subida necesita actor y ámbito');
      if (!bytes?.length) throw error('UPLOAD_EMPTY', 'Archivo vacío');
      if (bytes.length > tamanoMaximo) throw error('UPLOAD_TOO_LARGE', 'Archivo demasiado grande');
      const tipo = detectarTipo(bytes);
      if (!tipo || !permitidos.has(tipo)) throw error('UPLOAD_TYPE_NOT_ALLOWED', 'Tipo no permitido');
      if (tipoDeclarado && tipoDeclarado !== tipo) throw error('UPLOAD_TYPE_MISMATCH', 'El tipo declarado no coincide con el contenido');
      const id = createHash('sha256').update(ambito).update('\0').update(bytes).digest('hex').slice(0, 32);
      // El nombre solo se guarda para mostrarlo, sin barras ni caracteres de control.
      const nombreVisible = String(nombre ?? 'archivo').replace(/[\\/\x00-\x1f]/g, '_').slice(0, 120);
      archivos.set(id, { ambito, actorId, tipo, nombreVisible, bytes, estado: 'cuarentena' });
      return { id, estado: 'cuarentena', tipo };
    },

    // Ejecuta el análisis. Solo un resultado limpio libera el archivo.
    async liberar(id) {
      const archivo = archivos.get(id);
      if (!archivo) throw error('UPLOAD_NOT_FOUND', 'No existe');
      if (archivo.estado !== 'cuarentena') return { id, estado: archivo.estado };
      const resultado = await analizar(archivo.bytes, archivo.tipo);
      archivo.estado = resultado.limpio ? 'disponible' : 'rechazado';
      archivo.motivo = resultado.motivo;
      return { id, estado: archivo.estado, ...(resultado.motivo ? { motivo: resultado.motivo } : {}) };
    },

    // Solo se descarga lo liberado y dentro del mismo ámbito. Otro ámbito recibe
    // "no existe", igual que un id inventado, para no revelar qué archivos hay.
    async descargar(id, { actorId, ambito }) {
      if (!actorId || !ambito) throw error('UPLOAD_IDENTITY_REQUIRED', 'La descarga necesita actor y ámbito');
      const archivo = archivos.get(id);
      if (!archivo || archivo.ambito !== ambito) throw error('UPLOAD_NOT_FOUND', 'No existe');
      if (archivo.estado !== 'disponible') throw error('UPLOAD_NOT_RELEASED', 'El archivo sigue en cuarentena o fue rechazado');
      return {
        bytes: archivo.bytes,
        // Se sirve como descarga y con el tipo detectado, nunca como página del sitio.
        cabeceras: {
          'Content-Type': archivo.tipo,
          'Content-Disposition': `attachment; filename="${archivo.nombreVisible.replace(/"/g, '')}"`,
          'X-Content-Type-Options': 'nosniff',
        },
      };
    },
  };
}
