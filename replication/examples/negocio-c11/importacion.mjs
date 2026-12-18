// Importar y exportar CSV sin sorpresas. Caso: la tienda de la reserva-sur recibe su
// catálogo en una hoja de cálculo exportada a CSV y devuelve informes en el mismo formato.
// Un CSV parece sencillo y no lo es: trae BOM, saltos de línea dentro de comillas,
// codificaciones mezcladas, montos con coma decimal y celdas que una hoja de cálculo
// ejecuta como fórmula al abrirlas.
//
// Contrato: tope de tamaño antes de analizar → decodificación UTF-8 estricta (nunca se
// «arregla» un Latin-1 en silencio) → análisis con número de línea física → validación
// contra un esquema declarado → importación todo-o-nada o parcial con clave de lote
// idempotente → exportación con celdas neutralizadas y huella para detectar truncamiento.
import { desdeTexto } from './dinero.mjs';
import { huella } from './migracion.mjs';
import { createHash } from 'node:crypto';

const error = (code, message, extra = {}) => Object.assign(new Error(message), { code, ...extra });
// La huella de una exportación es el sha256 del texto tal cual: el receptor la puede
// recalcular con cualquier herramienta (por ejemplo, sha256sum) sin conocer este módulo.
const sha256 = texto => createHash('sha256').update(texto, 'utf8').digest('hex');
const largoEnBytes = texto => new TextEncoder().encode(texto).length;

// ------------------------------------------------------------------------------ Análisis

/** Analiza un CSV (Uint8Array o texto). Devuelve { encabezado, filas: [{ linea, valores }] },
 *  donde `linea` es la línea física (contando desde 1) en que empieza el registro. */
export function analizarCsv(entrada, { separador = ',', tope } = {}) {
  if (typeof separador !== 'string' || [...separador].length !== 1 || /["\r\n]/.test(separador))
    throw error('IMPORT_SEPARATOR_INVALID', `Separador inválido: «${separador}». Debe ser un solo carácter distinto de comillas y saltos.`);
  const esBytes = entrada instanceof Uint8Array;
  if (!esBytes && typeof entrada !== 'string')
    throw error('IMPORT_INPUT_INVALID', 'La entrada debe ser un Uint8Array o un texto');
  // El tope se mide antes de decodificar o analizar: un archivo enorme no consume memoria.
  const bytes = esBytes ? entrada.length : largoEnBytes(entrada);
  if (tope !== undefined && bytes > tope)
    throw error('IMPORT_TOO_LARGE', `El archivo pesa ${bytes} bytes y el tope es ${tope}`, { bytes, tope });

  let texto;
  if (esBytes) {
    try {
      texto = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(entrada);
    } catch {
      throw error('IMPORT_ENCODING_INVALID',
        'El archivo no es UTF-8 válido; parece Latin-1 (Windows-1252). Expórtelo de nuevo como «CSV UTF-8»: no se corrige a ciegas.');
    }
  } else texto = entrada;
  if (texto.startsWith('\uFEFF')) texto = texto.slice(1);

  const registros = [];
  let valores = [], campo = '', enComillas = false, citado = false, cerrado = false;
  let linea = 1, inicio = 1, lineaComilla = 0, citadoUltimo = false;
  const cerrarCampo = () => { valores.push(campo); campo = ''; citado = false; cerrado = false; };
  const cerrarRegistro = () => {
    cerrarCampo();
    // Una línea totalmente vacía no es un registro (típica al final del archivo).
    if (!(valores.length === 1 && valores[0] === '' && !citadoUltimo)) registros.push({ linea: inicio, valores });
    valores = [];
  };
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (enComillas) {
      if (c === '"') {
        if (texto[i + 1] === '"') { campo += '"'; i++; }
        else { enComillas = false; cerrado = true; }
      } else {
        if (c === '\n') linea++;
        campo += c;
      }
      continue;
    }
    if (c === '"') {
      if (campo !== '' || citado)
        throw error('IMPORT_CSV_MALFORMED', `Comilla dentro de un campo sin comillas en la línea ${linea}`, { linea });
      enComillas = true; citado = true; lineaComilla = linea;
    } else if (c === separador) {
      cerrarCampo();
    } else if (c === '\r' || c === '\n') {
      if (c === '\r' && texto[i + 1] === '\n') i++;
      citadoUltimo = citado;
      cerrarRegistro();
      linea++; inicio = linea;
    } else {
      if (cerrado)
        throw error('IMPORT_CSV_MALFORMED', `Texto después de cerrar comillas en la línea ${linea}`, { linea });
      campo += c;
    }
  }
  if (enComillas)
    throw error('IMPORT_CSV_MALFORMED', `Comilla sin cerrar abierta en la línea ${lineaComilla}`, { linea: lineaComilla });
  if (campo !== '' || citado || valores.length) { citadoUltimo = citado; cerrarRegistro(); }

  if (!registros.length) throw error('IMPORT_EMPTY', 'El archivo no tiene encabezado');
  const [cabecera, ...filas] = registros;
  return { encabezado: cabecera.valores.map(n => n.normalize('NFC').trim()), filas };
}

// ------------------------------------------------------------------------------ Validación

const FECHA_MIN = '1900-01-01', FECHA_MAX = '2100-12-31';
const MONTO_COMA = /^-?(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d+)?$/;

// Cada tipo devuelve el valor convertido o un detalle de por qué no sirve.
function convertir(texto, regla) {
  switch (regla.tipo) {
    case 'texto': {
      const valor = texto.normalize('NFC');
      // Se cuentan puntos de código: «ñ» o un emoji cuentan como uno, no como dos.
      const largo = [...valor].length;
      if (regla.largoMax !== undefined && largo > regla.largoMax) return { detalle: `largo ${largo} supera ${regla.largoMax}` };
      return { valor };
    }
    case 'entero': {
      if (!/^-?\d+$/.test(texto) || !Number.isSafeInteger(Number(texto))) return { detalle: `no es un entero: «${texto}»` };
      return rango(Number(texto), regla);
    }
    case 'monto': {
      // Formato visible de la reserva: punto de miles y coma decimal («1.234,50»).
      if (!MONTO_COMA.test(texto)) return { detalle: `no es un monto con coma decimal: «${texto}»` };
      try {
        return rango(desdeTexto(texto.replaceAll('.', '').replace(',', '.'), regla.moneda ?? 'CRC').unidades, regla);
      } catch (e) { return { detalle: e.message }; }
    }
    case 'fecha': {
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto);
      if (!m) return { detalle: `no es una fecha AAAA-MM-DD: «${texto}»` };
      const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
      if (d.getUTCFullYear() !== +m[1] || d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3])
        return { detalle: `la fecha no existe en el calendario: «${texto}»` };
      // Una fecha válida pero absurda (año 3014) suele ser un error de tecleo.
      const min = regla.min ?? FECHA_MIN, max = regla.max ?? FECHA_MAX;
      if (texto < min || texto > max) return { detalle: `fecha fuera del rango ${min}..${max}: «${texto}»` };
      return { valor: texto };
    }
    default: throw error('IMPORT_SCHEMA_INVALID', `Tipo de columna desconocido: ${regla.tipo}`);
  }
}
function rango(valor, regla) {
  if (regla.min !== undefined && valor < regla.min) return { detalle: `${valor} es menor que ${regla.min}` };
  if (regla.max !== undefined && valor > regla.max) return { detalle: `${valor} es mayor que ${regla.max}` };
  return { valor };
}

/** Valida contra { columnas: { nombre: { tipo, requerido, min, max, largoMax, moneda } } }.
 *  Un encabezado equivocado detiene todo; un campo malo es un error de su fila. */
export function validarFilas({ encabezado, filas }, esquema) {
  const columnas = esquema?.columnas ?? {};
  const vistos = new Set();
  for (const nombre of encabezado) {
    if (vistos.has(nombre)) throw error('IMPORT_HEADER_DUPLICATE', `Columna repetida: ${nombre}`, { columna: nombre });
    vistos.add(nombre);
    if (!Object.hasOwn(columnas, nombre)) throw error('IMPORT_HEADER_UNKNOWN', `Columna desconocida: ${nombre}`, { columna: nombre });
  }
  const faltantes = Object.keys(columnas).filter(n => columnas[n].requerido && !vistos.has(n));
  if (faltantes.length) throw error('IMPORT_HEADER_MISSING', `Faltan columnas requeridas: ${faltantes.join(', ')}`, { columnas: faltantes });

  const validas = [], errores = [];
  for (const { linea, valores } of filas) {
    if (valores.length !== encabezado.length) {
      errores.push({ linea, campo: '*', code: 'IMPORT_FIELD_INVALID', detalle: `se esperaban ${encabezado.length} campos y llegaron ${valores.length}` });
      continue;
    }
    const datos = {}, propios = [];
    encabezado.forEach((nombre, i) => {
      const regla = columnas[nombre], texto = valores[i];
      if (texto.trim() === '') {
        if (regla.requerido) propios.push({ linea, campo: nombre, code: 'IMPORT_FIELD_INVALID', detalle: 'campo requerido vacío' });
        else datos[nombre] = null;
        return;
      }
      const r = convertir(regla.tipo === 'texto' ? texto : texto.trim(), regla);
      if (r.detalle) propios.push({ linea, campo: nombre, code: 'IMPORT_FIELD_INVALID', detalle: r.detalle });
      else datos[nombre] = r.valor;
    });
    if (propios.length) errores.push(...propios);
    else validas.push({ linea, datos });
  }
  return { validas, errores };
}

// ------------------------------------------------------------------------------ Importación

/** Almacén en memoria. Escribe un lote entero de una vez y recuerda su clave y su huella;
 *  una instalación real lo haría en una transacción de su base. */
export function crearAlmacen() {
  const registros = [], lotes = new Map();
  return {
    lote: clave => lotes.get(clave),
    escribirLote(clave, huellaLote, filas, resultado) {
      registros.push(...filas.map(f => Object.freeze({ ...f, claveLote: clave })));
      lotes.set(clave, Object.freeze({ huella: huellaLote, resultado }));
    },
    registros: () => [...registros],
  };
}

/** Importa una validación. `todo-o-nada` no escribe nada si hay un solo error; `parcial`
 *  escribe las válidas y devuelve las rechazadas. La misma claveLote con el mismo contenido
 *  no duplica; con otro contenido es un conflicto. */
export function importar(validacion, { modo, claveLote, almacen } = {}) {
  if (modo !== 'todo-o-nada' && modo !== 'parcial') throw error('IMPORT_MODE_INVALID', `Modo desconocido: ${modo}`);
  if (!claveLote) throw error('IMPORT_BATCH_KEY_REQUIRED', 'La importación necesita una claveLote');
  if (!almacen) throw error('IMPORT_STORE_REQUIRED', 'La importación necesita un almacén');
  const huellaLote = huella({ modo, validas: validacion.validas, errores: validacion.errores });
  const previo = almacen.lote(claveLote);
  if (previo) {
    if (previo.huella !== huellaLote)
      throw error('IMPORT_BATCH_CONFLICT', `La clave ${claveLote} ya se usó con otro contenido`, { claveLote });
    return { ...previo.resultado, repetido: true };
  }
  if (modo === 'todo-o-nada' && validacion.errores.length)
    throw error('IMPORT_BATCH_REJECTED', `Lote rechazado: ${validacion.errores.length} error(es); no se escribió nada`,
      { errores: validacion.errores });
  const filas = validacion.validas.map(v => ({ linea: v.linea, ...v.datos }));
  const resultado = { claveLote, huella: huellaLote, escritas: filas.length, rechazadas: validacion.errores };
  almacen.escribirLote(claveLote, huellaLote, filas, resultado);
  return { ...resultado, repetido: false };
}

// ------------------------------------------------------------------------------ Exportación

// Una celda que empieza así la ejecuta una hoja de cálculo como fórmula (=HYPERLINK, =CMD).
const PELIGROSA = /^[=+\-@\t\r]/;
const neutralizar = valor => {
  if (valor === null || valor === undefined) return '';
  const texto = String(valor);
  return typeof valor === 'string' && PELIGROSA.test(texto) ? `'${texto}` : texto;
};
const escapar = (texto, separador) =>
  texto.includes('"') || texto.includes(separador) || /[\r\n]/.test(texto) ? `"${texto.replaceAll('"', '""')}"` : texto;

/** Exporta objetos a CSV (RFC 4180, fin de línea \r\n). Devuelve el texto, cuántas filas
 *  lleva y su huella sha256: el receptor verifica que no llegó truncado. */
export function exportarCsv(filas, columnas, { separador = ',' } = {}) {
  if (!Array.isArray(columnas) || !columnas.length) throw error('EXPORT_COLUMNS_REQUIRED', 'Declare las columnas a exportar');
  const lineas = [columnas.map(c => escapar(neutralizar(c), separador)).join(separador)];
  for (const fila of filas) lineas.push(columnas.map(c => escapar(neutralizar(fila[c]), separador)).join(separador));
  const texto = lineas.join('\r\n') + '\r\n';
  return { texto, filas: filas.length, huella: sha256(texto) };
}

/** Comprueba que el texto recibido es el exportado: misma huella y mismo número de filas. */
export function verificarExportacion(texto, filas, huellaEsperada, { separador = ',' } = {}) {
  let contadas = -1;
  try { contadas = analizarCsv(texto, { separador }).filas.length; } catch { /* un CSV roto también es truncado */ }
  if (sha256(texto) !== huellaEsperada || contadas !== filas)
    throw error('EXPORT_TRUNCATED', `La exportación no coincide: se esperaban ${filas} filas y llegaron ${Math.max(contadas, 0)}`,
      { esperadas: filas, recibidas: Math.max(contadas, 0) });
  return true;
}
