// Describir una métrica del negocio con honestidad (contrato ENG-023). El promedio engaña
// cuando hay cola larga: diez compras de 3000 colones y una de 300 000 dan un promedio que no
// describe a nadie. Un dato faltante no es cero: contarlo como cero baja el promedio y el
// total sin que nadie lo note. Este módulo separa los faltantes, calcula mediana y
// percentiles, marca los atípicos y se niega a publicar una métrica mal declarada.
const error = (code, message, extra = {}) => Object.assign(new Error(message), { code, ...extra });
const esFaltante = v => v === null || v === undefined || (typeof v === 'number' && Number.isNaN(v));

/** Percentil por interpolación lineal entre posiciones (p entre 0 y 1). */
export function percentil(ordenados, p) {
  if (ordenados.length === 0) return null;
  const pos = (ordenados.length - 1) * p, abajo = Math.floor(pos), arriba = Math.ceil(pos);
  return ordenados[abajo] + (ordenados[arriba] - ordenados[abajo]) * (pos - abajo);
}

/** Separa los valores presentes de los faltantes. Un faltante nunca se convierte en 0. */
export function separarFaltantes(valores) {
  const presentes = [], faltantes = [];
  valores.forEach((v, i) => {
    if (esFaltante(v)) faltantes.push(i);
    else if (typeof v !== 'number' || !Number.isFinite(v)) throw error('METRIC_VALUE_INVALID', `El valor en la posición ${i} no es un número`, { posicion: i });
    else presentes.push(v);
  });
  return { presentes, faltantes };
}

export function describir(valores) {
  const { presentes, faltantes } = separarFaltantes(valores);
  const n = presentes.length;
  if (n === 0) return { n: 0, faltantes: faltantes.length, media: null, mediana: null };
  const ordenados = [...presentes].sort((a, b) => a - b);
  const media = presentes.reduce((s, v) => s + v, 0) / n;
  const mediana = percentil(ordenados, 0.5);
  // Desviación absoluta mediana: una dispersión que los atípicos no arrastran.
  const dam = percentil(presentes.map(v => Math.abs(v - mediana)).sort((a, b) => a - b), 0.5);
  // Atípico: puntuación robusta |x − mediana| / (1,4826 × DAM) mayor que 3,5.
  const atipicos = dam === 0 ? [] : presentes.filter(v => Math.abs(v - mediana) / (1.4826 * dam) > 3.5);
  return {
    n, faltantes: faltantes.length, media, mediana, dam,
    p25: percentil(ordenados, 0.25), p75: percentil(ordenados, 0.75),
    p90: percentil(ordenados, 0.9), p95: percentil(ordenados, 0.95),
    minimo: ordenados[0], maximo: ordenados[n - 1], atipicos: atipicos.length,
    // Regla didáctica declarada: hay cola larga si la media supera en 20 % a la mediana.
    colaLarga: mediana > 0 && media > 1.2 * mediana,
  };
}

const OBLIGATORIOS = ['nombre', 'unidad', 'poblacion', 'periodo', 'tratamientoFaltantes', 'tratamientoAtipicos'];

/** Publica una métrica solo si está bien declarada. Con cola larga exige mediana y
 *  percentiles; si es una muestra, exige su intervalo (incertidumbre.mjs). */
export function publicarMetrica(declaracion, valores, { intervalo } = {}) {
  const falta = OBLIGATORIOS.filter(c => typeof declaracion?.[c] !== 'string' || !declaracion[c].trim());
  if (falta.length) throw error('METRIC_DECLARATION_INCOMPLETE', `Falta declarar: ${falta.join(', ')}`, { falta });
  const d = describir(valores);
  if (d.n === 0) throw error('METRIC_NO_DATA', 'No hay valores presentes para publicar');
  const muestra = declaracion.esMuestra === true;
  if (muestra && !intervalo) throw error('METRIC_INTERVAL_REQUIRED', 'Una cifra sacada de una muestra se publica con su intervalo');
  const cifras = d.colaLarga
    ? { mediana: d.mediana, p25: d.p25, p75: d.p75, p90: d.p90, media: d.media }
    : { media: d.media, mediana: d.mediana };
  return {
    ...declaracion, n: d.n, faltantes: d.faltantes, atipicos: d.atipicos, colaLarga: d.colaLarga, cifras,
    ...(intervalo ? { intervalo } : {}),
    // La cifra principal: con cola larga, la mediana; si no, la media.
    principal: d.colaLarga ? { nombre: 'mediana', valor: d.mediana } : { nombre: 'media', valor: d.media },
  };
}

/** Defecto que el contrato prohíbe: publicar solo el promedio de una métrica con cola
 *  larga. Lanza METRIC_TAIL_WITHOUT_MEDIAN para que un tablero no lo haga en silencio. */
export function soloPromedio(valores) {
  const d = describir(valores);
  if (d.colaLarga) throw error('METRIC_TAIL_WITHOUT_MEDIAN', 'Esta métrica tiene cola larga: publique la mediana y los percentiles, no solo el promedio', { media: d.media, mediana: d.mediana });
  return d.media;
}

/** Total con faltantes: no inventa ceros. Devuelve la suma de lo presente y cuántos faltan;
 *  un total incompleto se informa como tal. */
export function total(valores) {
  const { presentes, faltantes } = separarFaltantes(valores);
  return { suma: presentes.reduce((s, v) => s + v, 0), n: presentes.length, faltantes: faltantes.length, completo: faltantes.length === 0 };
}
