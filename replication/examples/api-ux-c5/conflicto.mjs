// Conflicto de edición. Una persona abre una observación en la revisión 4, la edita con calma y,
// mientras tanto, otra persona guarda la revisión 5. El servidor rechaza con 409 STALE_REVISION
// y eso es correcto, pero un 409 sin salida obliga a reescribir todo o, peor, a recargar y pisar
// el trabajo ajeno. Este módulo arma lo que la persona necesita ver: qué cambió cada quien desde
// que cargó, una propuesta que une lo que no choca y una tabla accesible para decidir.
//
// Contrato:
// - Se comparan tres versiones del mismo registro: `base` (la que cargó), `mia` (lo que envió) y
//   `actual` (la guardada). Mismo id y mismo ámbito o no hay comparación posible.
// - Identidad, ámbito y revisión no son campos editables: no se fusionan ni se omiten.
// - Nada se guarda aquí. La propuesta exige confirmación y viaja con la revisión actual como
//   revisión esperada, para que un tercer cambio vuelva a detectarse.
// - Quién cambió y cuándo solo se revela a quien tiene autorizado el ámbito del registro.
import { escapar } from './formulario-html.mjs';

const error = (code, message, extra = {}) => Object.assign(new Error(message), { code, ...extra });
const PROTEGIDOS = new Set(['id', 'ambito', 'revision']);
const igual = (a, b) => Object.is(a, b) || JSON.stringify(a) === JSON.stringify(b);

function validar({ base, mia, actual, campos }) {
  if (!base || !mia || !actual) throw error('CONFLICT_VERSIONS_REQUIRED', 'Se necesitan la versión cargada, la enviada y la actual');
  if (!Array.isArray(campos) || campos.length === 0) throw error('CONFLICT_FIELDS_REQUIRED', 'Indique qué campos se comparan');
  const protegido = campos.find(c => PROTEGIDOS.has(c));
  if (protegido) throw error('CONFLICT_FIELD_PROTECTED', `El campo ${protegido} no se fusiona: identifica, delimita o versiona el registro`, { field: protegido });
  if (base.id !== mia.id || base.id !== actual.id) throw error('CONFLICT_RECORD_MISMATCH', 'Las tres versiones deben ser del mismo registro');
  if (base.ambito !== mia.ambito || base.ambito !== actual.ambito) throw error('CONFLICT_SCOPE_MISMATCH', 'Las tres versiones deben pertenecer al mismo ámbito');
  if (!Number.isSafeInteger(base.revision) || !Number.isSafeInteger(actual.revision) || actual.revision < base.revision)
    throw error('CONFLICT_REVISION_INVALID', 'La revisión actual no puede ser anterior a la cargada');
}

/** Clasifica cada campo: 'igual' (nadie lo cambió o ambos al mismo valor), 'solo-mio',
 *  'solo-otro' o 'choque' (ambos lo cambiaron a valores distintos). */
export function compararVersiones({ base, mia, actual, campos }) {
  validar({ base, mia, actual, campos });
  return Object.fromEntries(campos.map(campo => {
    const yoCambie = !igual(base[campo], mia[campo]);
    const otroCambio = !igual(base[campo], actual[campo]);
    if (!yoCambie && !otroCambio) return [campo, 'igual'];
    if (yoCambie && otroCambio) return [campo, igual(mia[campo], actual[campo]) ? 'igual' : 'choque'];
    return [campo, yoCambie ? 'solo-mio' : 'solo-otro'];
  }));
}

/** Propone reaplicar mis cambios sobre la versión actual. Nunca guarda: si hay choques la
 *  propuesta es null; si no, la persona debe confirmarla con `revisionEsperada`. */
export function reaplicar({ base, mia, actual, campos }) {
  const clases = compararVersiones({ base, mia, actual, campos });
  const choques = campos.filter(c => clases[c] === 'choque');
  let propuesta = null;
  if (choques.length === 0) {
    propuesta = structuredClone(actual);
    for (const c of campos) if (clases[c] === 'solo-mio') propuesta[c] = structuredClone(mia[c]);
  }
  return { propuesta, choques, revisionEsperada: actual.revision, requiereConfirmacion: true };
}

/** Cuerpo problem+json del 409 con salida. Revisa el ámbito antes de construir nada: a quien
 *  no tiene el ámbito no se le dice qué cambió, quién ni cuándo. */
export function problemaDeConflicto({ base, mia, actual, campos, principal }) {
  if (!principal || !Array.isArray(principal.ambitos) || !principal.ambitos.includes(actual?.ambito))
    throw error('SCOPE_FORBIDDEN', 'El ámbito del registro no está autorizado para esta sesión');
  const { propuesta, choques, revisionEsperada } = reaplicar({ base, mia, actual, campos });
  const clases = compararVersiones({ base, mia, actual, campos });
  const cuerpo = {
    type: 'about:blank', status: 409, code: 'STALE_REVISION',
    title: 'Otra persona cambió este registro mientras usted lo editaba',
    detail: choques.length
      ? `Usted y otra persona cambiaron ${choques.length === 1 ? 'un campo' : `${choques.length} campos`} a valores distintos. Elija qué valor conservar y vuelva a enviar.`
      : 'Sus cambios no chocan con los de la otra persona. Revise la propuesta combinada y confírmela.',
    revisionActual: revisionEsperada,
    errors: choques.map(field => ({ field, code: 'EDIT_CONFLICT',
      detail: `Al cargar valía «${String(base[field] ?? '')}»; usted envió «${String(mia[field] ?? '')}» y ahora vale «${String(actual[field] ?? '')}».` })),
    // Lo mismo que la tabla HTML, como datos: el cliente con JavaScript la dibuja con textContent.
    comparacion: { revisionCargada: base.revision, revisionActual: revisionEsperada,
      campos: campos.map(field => ({ field, alCargar: base[field], suValor: mia[field], valorActual: actual[field], estado: clases[field], estadoTexto: ESTADO[clases[field]] })) },
    // Solo campos editables y solo si nada choca. No está guardada: la persona la confirma.
    propuesta: propuesta && Object.fromEntries(campos.map(field => [field, propuesta[field]])),
  };
  if (actual.actualizadoPor !== undefined) cuerpo.cambiadoPor = actual.actualizadoPor;
  if (actual.actualizadoEn !== undefined) cuerpo.cambiadoEn = actual.actualizadoEn;
  return cuerpo;
}

const ESTADO = { igual: 'Sin cambios', 'solo-mio': 'Solo usted', 'solo-otro': 'Solo otra persona', choque: 'Choque' };

/** Tabla comparativa accesible: encabezados de columna y de fila, y el choque dicho con
 *  texto (no solo con color). Todo valor pasa por `escapar`. */
export function tablaConflictoHtml({ base, mia, actual, campos, etiquetas = {} }) {
  const clases = compararVersiones({ base, mia, actual, campos });
  const filas = campos.map(c => {
    const choque = clases[c] === 'choque';
    return `<tr${choque ? ' class="choque"' : ''}><th scope="row">${escapar(etiquetas[c] ?? c)}</th>`
      + `<td>${escapar(base[c])}</td><td>${escapar(mia[c])}</td><td>${escapar(actual[c])}</td>`
      + `<td>${choque ? '<strong>Choque</strong>' : ESTADO[clases[c]]}</td></tr>`;
  }).join('');
  return `<table class="conflicto"><caption>Cambios desde que cargó la revisión ${escapar(base.revision)}; `
    + `la revisión actual es ${escapar(actual.revision)}</caption>`
    + '<thead><tr><th scope="col">Campo</th><th scope="col">Al cargar</th><th scope="col">Su valor</th>'
    + `<th scope="col">Valor actual</th><th scope="col">Estado</th></tr></thead><tbody>${filas}</tbody></table>`;
}

/** Sección de la página para el conflicto. Siempre está, oculta si no hay tabla: sin JavaScript
 *  la llena el servidor y con JavaScript la llena public/conflicto-cliente.js en el mismo lugar. */
export function seccionConflictoHtml(tabla = '') {
  return `<section id="conflicto" aria-labelledby="conflicto-titulo" tabindex="-1"${tabla ? '' : ' hidden'}>`
    + '<h2 id="conflicto-titulo">Otra persona cambió este registro mientras usted lo editaba</h2>'
    + '<p>Nada se guardó. El formulario ya apunta a la revisión actual: revise los valores y vuelva a enviar. '
    + 'Si reenvía sin cambiar un campo con choque, su valor reemplaza al de la otra persona.</p>'
    + `<div class="tabla-desplazable" role="region" aria-label="Comparación de versiones" tabindex="0">${tabla}</div></section>`;
}
