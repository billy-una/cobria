// Genera el diagrama de estructura de una ficha a partir de su especificación en ficha.json.
// Cajas en una cuadrícula (columna, fila), flechas numeradas y una leyenda con los pasos.

// Medidas en píxeles del lienzo, las cajas y la separación entre filas.
const ANCHO = 720, CAJA_W = 150, CAJA_H = 62, PASO_FILA = 100, MARGEN = 20;
// Estilo por rol: entrada (blanca), control (verde claro), autoridad (verde oscuro),
// derivado (borde punteado) y rechazo (rojizo).
const ESTILO = {
  entrada: { fill: "#ffffff", stroke: "#1f4d3a", texto: "#1b2a22", detalle: "#1b2a22", extra: "" },
  control: { fill: "#eef4ef", stroke: "#1f4d3a", texto: "#1b2a22", detalle: "#1b2a22", extra: ' stroke-width="2"' },
  autoridad: { fill: "#1f4d3a", stroke: "#1f4d3a", texto: "#ffffff", detalle: "#e7efe9", extra: "" },
  derivado: { fill: "#ffffff", stroke: "#8a9b90", texto: "#1b2a22", detalle: "#1b2a22", extra: ' stroke-dasharray="5 4"' },
  rechazo: { fill: "#fbefe9", stroke: "#a1462c", texto: "#7a2f1b", detalle: "#7a2f1b", extra: "" }
};

// Ancho estimado en «ems»: mayúsculas, dígitos y «_» ocupan más que minúsculas (p. ej. códigos de error).
const ancho = linea => [...linea].reduce((suma, c) => suma + (/[A-Z_0-9]/.test(c) ? 0.7 : 0.5), 0);
const esc = valor => String(valor).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Parte un texto en líneas de hasta `maximo` caracteres sin cortar palabras. */
function envolver(texto, maximo) {
  const lineas = []; let actual = "";
  for (const palabra of String(texto).split(/\s+/)) {
    if (actual && (actual + " " + palabra).length > maximo) { lineas.push(actual); actual = palabra; }
    else actual = actual ? actual + " " + palabra : palabra;
  }
  if (actual) lineas.push(actual);
  return lineas;
}

// `slug` da identificadores únicos (título, descripción, punta de flecha) para poder incrustar varios SVG en una página.
export function renderDiagrama(spec, nombre, slug) {
  const columnas = Math.max(...spec.nodos.map(n => n.col)) + 1;
  const filas = Math.max(...spec.nodos.map(n => n.fila)) + 1;
  const separacion = columnas > 1 ? (ANCHO - 2 * MARGEN - CAJA_W) / (columnas - 1) : 0;
  // Posición de cada caja: columnas repartidas a lo ancho; una sola columna, centrada.
  const pos = new Map(spec.nodos.map(n => [n.id, {
    x: columnas > 1 ? MARGEN + n.col * separacion : (ANCHO - CAJA_W) / 2,
    y: 24 + n.fila * PASO_FILA
  }]));
  const leyenda = spec.flechas.filter(f => f.paso).map(f => `${f.n} ${f.paso}`);
  const lineasLeyenda = leyenda.flatMap(l => envolver(l, 105));
  // El alto crece con las filas y con las líneas de la leyenda.
  const alto = 24 + (filas - 1) * PASO_FILA + CAJA_H + 30 + lineasLeyenda.length * 17;
  const partes = [];
  partes.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ANCHO} ${alto}" role="img" aria-labelledby="t-${slug} d-${slug}" font-family="Inter, system-ui, sans-serif">`);
  partes.push(`  <title id="t-${slug}">Estructura del patrón ${esc(nombre)}</title>`);
  partes.push(`  <desc id="d-${slug}">${esc(spec.descripcion)}</desc>`);
  partes.push(`  <defs><marker id="f-${slug}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#1f4d3a"/></marker></defs>`);
  partes.push(`  <rect width="${ANCHO}" height="${alto}" fill="#fbfaf4"/>`);
  for (const nodo of spec.nodos) {
    const { x, y } = pos.get(nodo.id); const e = ESTILO[nodo.rol];
    partes.push(`  <rect x="${x}" y="${y}" width="${CAJA_W}" height="${CAJA_H}" rx="10" fill="${e.fill}" stroke="${e.stroke}"${e.extra}/>`);
    // Reduce la letra del título si no cabe en la caja (máximo 13).
    const tamanoTitulo = Math.min(13, Math.floor(140 / (ancho(nodo.titulo) * 1.08) * 10) / 10);
    partes.push(`  <text x="${x + CAJA_W / 2}" y="${y + 24}" text-anchor="middle" font-size="${tamanoTitulo}" font-weight="700" fill="${e.texto}">${esc(nodo.titulo)}</text>`);
    const lineas = envolver(nodo.detalle, 24).slice(0, 2);
    const mayor = Math.max(...lineas.map(ancho));
    const tamano = Math.min(11, Math.floor(136 / mayor * 10) / 10);
    lineas.forEach((linea, i) => {
      partes.push(`  <text x="${x + CAJA_W / 2}" y="${y + 41 + i * 14}" text-anchor="middle" font-size="${tamano}" fill="${e.detalle}">${esc(linea)}</text>`);
    });
  }
  // Flechas: horizontales, verticales o en diagonal con curva; las de rechazo, punteadas
  // y rojizas. El número del paso va en un círculo junto a la flecha.
  for (const flecha of spec.flechas) {
    const a = pos.get(flecha.de), b = pos.get(flecha.a);
    let x1, y1, x2, y2;
    if (a.y === b.y) { const der = b.x > a.x; x1 = der ? a.x + CAJA_W : a.x; x2 = der ? b.x - 2 : b.x + CAJA_W + 2; y1 = y2 = a.y + CAJA_H / 2; }
    else if (a.x === b.x) { const baja = b.y > a.y; x1 = x2 = a.x + CAJA_W / 2; y1 = baja ? a.y + CAJA_H : a.y; y2 = baja ? b.y - 2 : b.y + CAJA_H + 2; }
    else { const der = b.x > a.x; x1 = der ? a.x + CAJA_W : a.x; y1 = a.y + CAJA_H / 2; x2 = der ? b.x - 2 : b.x + CAJA_W + 2; y2 = b.y + CAJA_H / 2; }
    const color = flecha.rechazo ? "#a1462c" : "#1f4d3a";
    const cx = (x1 + x2) / 2;
    partes.push(`  <path d="M${x1} ${y1} C${cx} ${y1} ${cx} ${y2} ${x2} ${y2}" fill="none" stroke="${color}" stroke-width="2"${flecha.rechazo ? ' stroke-dasharray="6 4"' : ""} marker-end="url(#f-${slug})"/>`);
    if (flecha.n) {
      const vertical = x1 === x2;
      const mx = vertical ? cx + 16 : cx, my = vertical ? (y1 + y2) / 2 : (y1 + y2) / 2 - 12;
      partes.push(`  <circle cx="${mx}" cy="${my}" r="10" fill="#f6e3d6"/><text x="${mx}" y="${my + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="#a1462c">${flecha.n}</text>`);
    }
  }
  const baseLeyenda = 24 + (filas - 1) * PASO_FILA + CAJA_H + 30;
  lineasLeyenda.forEach((linea, i) => partes.push(`  <text x="${MARGEN}" y="${baseLeyenda + i * 17}" font-size="12" fill="#4a5a50">${esc(linea)}</text>`));
  partes.push(`</svg>`);
  return partes.join("\n") + "\n";
}
