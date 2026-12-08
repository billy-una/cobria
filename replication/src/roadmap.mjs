// Validador de roadmaps (contrato ENG-014 de la fase 37). Recibe el texto Markdown de un
// roadmap y comprueba su estructura: diagnóstico, hallazgos priorizados con evidencia,
// decisiones, olas con puerta y reversión, definición de terminado, calendario y riesgos.
// Es una función pura: no lee archivos ni decide si el contenido es correcto, solo si
// está completo. Los errores usan códigos estables ROADMAP_*.

// Secciones obligatorias: cada una se reconoce por el texto de su encabezado, sin
// importar el nivel (##, ###), la numeración ni los acentos.
const SECCIONES = {
  diagnostico: /^(diagnostico|estado medido|linea base)\b/,
  hallazgos: /^hallazgos\b/,
  decisiones: /^decisiones\b/,
  olas: /^(olas|etapas)\b/,
  terminado: /^definicion de terminado\b/,
  calendario: /^calendario\b/,
  riesgos: /^riesgos\b/,
};
const PRIORIDAD = /^P[0-2]$/;

// Minúsculas sin acentos ni numeración inicial («## 1. Diagnóstico» → «diagnostico»).
function normalizar(texto) {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/^[\d.\s]+/, '').trim();
}

// Divide el documento en secciones. El contenido de una sección llega hasta el siguiente
// encabezado de nivel igual o superior, así que incluye sus subsecciones.
function secciones(texto) {
  const lineas = texto.split(/\r?\n/);
  const encabezados = [];
  let enCodigo = false;
  lineas.forEach((linea, indice) => {
    if (/^```/.test(linea)) enCodigo = !enCodigo;
    const m = !enCodigo && /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(linea);
    if (m) encabezados.push({ nivel: m[1].length, titulo: normalizar(m[2]), indice });
  });
  return encabezados.map((h, i) => {
    const fin = encabezados.slice(i + 1).find(o => o.nivel <= h.nivel)?.indice ?? lineas.length;
    return { ...h, lineas: lineas.slice(h.indice + 1, fin) };
  });
}

// Primera tabla Markdown de una lista de líneas: encabezados normalizados y filas de celdas.
function tabla(lineas) {
  const inicio = lineas.findIndex((l, i) => /^\s*\|/.test(l) && /^\s*\|[\s:|-]+\|\s*$/.test(lineas[i + 1] ?? ''));
  if (inicio < 0) return null;
  const celdas = l => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
  const filas = [];
  for (let i = inicio + 2; i < lineas.length && /^\s*\|/.test(lineas[i]); i++) filas.push(celdas(lineas[i]));
  return { columnas: celdas(lineas[inicio]).map(normalizar), filas };
}

// Índice de la primera columna cuyo encabezado cumple el patrón; -1 si no existe.
const columna = (t, patron) => t.columnas.findIndex(c => patron.test(c));
const vacio = celda => !celda || /^[-—–\s]*$/.test(celda);

export function validarRoadmap(texto) {
  if (typeof texto !== 'string' || !texto.trim()) {
    return { ok: false, errors: [{ code: 'ROADMAP_EMPTY', message: 'El roadmap está vacío.' }], findings: 0, waves: 0 };
  }
  const todas = secciones(texto);
  const errors = [];
  const error = (code, message) => errors.push({ code, message });
  const buscar = clave => todas.find(s => SECCIONES[clave].test(s.titulo));
  const con = clave => {
    const s = buscar(clave);
    return s && s.lineas.some(l => l.trim()) ? s : null;
  };

  if (!con('diagnostico')) error('ROADMAP_DIAGNOSIS_MISSING', 'Falta una sección de diagnóstico con contenido.');

  // Hallazgos: tabla con id, prioridad P0–P2 y evidencia; cada id debe reaparecer fuera
  // de su tabla, es decir, estar asignado a algún tema, ola o lote.
  let findings = 0;
  const hallazgos = con('hallazgos');
  const th = hallazgos && tabla(hallazgos.lineas);
  if (!th) error('ROADMAP_FINDINGS_MISSING', 'Falta la tabla de hallazgos.');
  else {
    const [ci, cp, ce] = [columna(th, /^id$/), columna(th, /^prioridad$/), columna(th, /evidencia/)];
    if (ci < 0 || cp < 0 || ce < 0) error('ROADMAP_FINDINGS_COLUMNS', 'La tabla de hallazgos necesita las columnas Id, Prioridad y Evidencia.');
    else {
      // Texto del documento sin las líneas de la sección de hallazgos.
      const desde = hallazgos.indice, hasta = hallazgos.indice + hallazgos.lineas.length;
      const fuera = texto.split(/\r?\n/).filter((_, i) => i < desde || i > hasta).join('\n');
      for (const fila of th.filas) {
        findings++;
        const id = fila[ci];
        if (!PRIORIDAD.test(fila[cp] ?? '')) error('ROADMAP_FINDING_PRIORITY_INVALID', `${id}: la prioridad debe ser P0, P1 o P2.`);
        if (vacio(fila[ce])) error('ROADMAP_FINDING_EVIDENCE_MISSING', `${id}: falta la evidencia.`);
        if (id && !new RegExp(`\\b${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(fuera)) error('ROADMAP_FINDING_UNPLANNED', `${id}: el hallazgo no aparece en ningún tema, ola o lote.`);
      }
      if (!findings) error('ROADMAP_FINDINGS_MISSING', 'La tabla de hallazgos no tiene filas.');
    }
  }

  const decisiones = con('decisiones');
  if (!decisiones || !tabla(decisiones.lineas)?.filas.length) error('ROADMAP_DECISIONS_MISSING', 'Falta la tabla de decisiones del dueño del producto.');

  // Olas: cada fila necesita prioridad, puerta y reversión.
  let waves = 0;
  const olas = con('olas');
  const to = olas && tabla(olas.lineas);
  if (!to || !to.filas.length) error('ROADMAP_WAVES_MISSING', 'Falta la tabla de olas o etapas.');
  else {
    const [cp, cg, cr] = [columna(to, /^prioridad$/), columna(to, /puerta/), columna(to, /reversion/)];
    if (cp < 0 || cg < 0 || cr < 0) error('ROADMAP_WAVES_COLUMNS', 'La tabla de olas necesita las columnas Prioridad, Puerta y Reversión.');
    else for (const fila of to.filas) {
      waves++;
      const nombre = fila[0];
      if (!PRIORIDAD.test(fila[cp] ?? '')) error('ROADMAP_WAVE_PRIORITY_INVALID', `Ola ${nombre}: la prioridad debe ser P0, P1 o P2.`);
      if (vacio(fila[cg])) error('ROADMAP_WAVE_GATE_MISSING', `Ola ${nombre}: falta la puerta.`);
      if (vacio(fila[cr])) error('ROADMAP_WAVE_ROLLBACK_MISSING', `Ola ${nombre}: falta la reversión.`);
    }
  }

  const terminado = con('terminado');
  if (!terminado || !terminado.lineas.some(l => /^\s*([-*]|\d+\.)\s+\S/.test(l))) error('ROADMAP_DONE_MISSING', 'Falta la definición de terminado como lista.');
  if (!con('calendario')) error('ROADMAP_CALENDAR_MISSING', 'Falta el calendario.');

  // Riesgos: tabla con una mitigación por riesgo.
  const riesgos = con('riesgos');
  const tr = riesgos && tabla(riesgos.lineas);
  if (!tr || !tr.filas.length) error('ROADMAP_RISKS_MISSING', 'Falta la tabla de riesgos.');
  else {
    const cm = columna(tr, /mitigacion/);
    if (cm < 0) error('ROADMAP_RISKS_COLUMNS', 'La tabla de riesgos necesita la columna Mitigación.');
    else for (const fila of tr.filas) if (vacio(fila[cm])) error('ROADMAP_RISK_MITIGATION_MISSING', `Riesgo «${fila[0]}»: falta la mitigación.`);
  }

  return { ok: errors.length === 0, errors, findings, waves };
}
