// Buscador de texto del negocio (contrato ENG-034). Declara su normalización, su índice
// y su fórmula de orden, y se evalúa con juicios de relevancia fijados antes de cambiar.
// Una mejora se declara solo si la comparación pareada por consulta la sostiene.
// Didáctico: índice en memoria, sin persistencia ni idiomas distintos del español.
const error = (code, message, extra = {}) => Object.assign(new Error(message), { code, ...extra });

const VACIAS = new Set('a al como con de del el en es la las lo los no o para por que qué se si su un una y'.split(' '));

/** Normalización declarada: minúsculas, sin tildes, sin palabras vacías y un plural
 *  simple (-es, -s) recortado. Cambiarla es cambiar el buscador y se vuelve a evaluar. */
export function normalizar(texto) {
  return String(texto).toLocaleLowerCase('es').normalize('NFD').replace(/\p{Diacritic}/gu, '')
    .split(/[^a-zñ0-9]+/u).filter(t => t && !VACIAS.has(t))
    .map(t => (t.length > 4 && t.endsWith('es') ? t.slice(0, -2) : t.length > 3 && t.endsWith('s') ? t.slice(0, -1) : t));
}

/** Distancia de edición con tope: basta saber si es 0, 1 o más. */
export function distancia(a, b, tope = 1) {
  if (Math.abs(a.length - b.length) > tope) return tope + 1;
  let previa = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const fila = [i];
    for (let j = 1; j <= b.length; j++) fila[j] = Math.min(previa[j] + 1, fila[j - 1] + 1, previa[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (Math.min(...fila) > tope) return tope + 1;
    previa = fila;
  }
  return previa[b.length];
}

/** Índice invertido: término → [{id, frecuencia}], más largo de cada documento. */
export function indexar(documentos, campos = d => `${d.titulo ?? ''} ${d.texto ?? ''}`) {
  const invertido = new Map(), largos = new Map();
  for (const d of documentos) {
    const terminos = normalizar(campos(d));
    largos.set(d.id, terminos.length);
    const cuentas = new Map();
    for (const t of terminos) cuentas.set(t, (cuentas.get(t) ?? 0) + 1);
    for (const [t, f] of cuentas) { if (!invertido.has(t)) invertido.set(t, []); invertido.get(t).push({ id: d.id, f }); }
  }
  const promedio = [...largos.values()].reduce((s, x) => s + x, 0) / Math.max(largos.size, 1);
  return { invertido, largos, promedio, n: documentos.length, vocabulario: [...invertido.keys()] };
}

/** Términos del índice que corresponden a uno de la consulta: exacto o, si el término
 *  tiene 5 letras o más y no existe, a distancia 1 (errores de tecleo). */
function expandir(indice, termino, tolerancia) {
  if (indice.invertido.has(termino)) return [termino];
  if (!tolerancia || termino.length < 5) return [];
  return indice.vocabulario.filter(v => distancia(termino, v) === 1);
}

/** BM25: idf · f·(k1+1) / (f + k1·(1 − b + b·largo/promedio)). */
export function crearBuscador(documentos, { k1 = 1.2, b = 0.75, tolerancia = true, exigirCadaTermino = false, campos } = {}) {
  const indice = indexar(documentos, campos);
  const idf = t => { const df = indice.invertido.get(t)?.length ?? 0; return Math.log(1 + (indice.n - df + 0.5) / (df + 0.5)); };
  return {
    declaracion: Object.freeze({ normalizacion: 'minúsculas, sin tildes, sin palabras vacías, plural simple', indice: 'invertido en memoria', orden: `BM25 k1=${k1} b=${b}`, tolerancia: tolerancia ? 'distancia 1 desde 5 letras' : 'ninguna', exigirCadaTermino }),
    buscar(consulta, k = 5) {
      const terminos = normalizar(consulta);
      if (!terminos.length) return { estado: 'abstencion', causa: 'CONSULTA_VACIA', resultados: [] };
      const expandidos = terminos.map(t => ({ t, en: expandir(indice, t, tolerancia) }));
      const sinEvidencia = expandidos.filter(x => x.en.length === 0).map(x => x.t);
      // En modo evidencia, un término que el corpus no contiene no se puede sostener: se abstiene.
      if (exigirCadaTermino && sinEvidencia.length) return { estado: 'abstencion', causa: 'TERMINO_SIN_EVIDENCIA', sinEvidencia, resultados: [] };
      const puntos = new Map(), distinguen = new Set();
      for (const { en } of expandidos) for (const t of en) for (const { id, f } of indice.invertido.get(t)) {
        const norma = f + k1 * (1 - b + b * indice.largos.get(id) / indice.promedio);
        puntos.set(id, (puntos.get(id) ?? 0) + idf(t) * f * (k1 + 1) / norma);
        if (indice.invertido.get(t).length < indice.n) distinguen.add(id);
      }
      // En modo evidencia, coincidir solo en un término que está en todos los documentos no cita nada.
      if (exigirCadaTermino) for (const id of [...puntos.keys()]) if (!distinguen.has(id)) puntos.delete(id);
      const resultados = [...puntos].map(([id, puntuacion]) => ({ id, puntuacion })).sort((a, b) => b.puntuacion - a.puntuacion || a.id.localeCompare(b.id)).slice(0, k);
      return resultados.length ? { estado: 'resultados', resultados, sinEvidencia } : { estado: 'abstencion', causa: 'SIN_COINCIDENCIAS', resultados: [] };
    },
  };
}

/** Línea base: cuenta términos en común, sin tildes ni plurales ni tolerancia. */
export function crearBuscadorIngenuo(documentos) {
  const tok = s => new Set(String(s).toLowerCase().split(/[^a-záéíóúñü0-9]+/u).filter(Boolean));
  const docs = documentos.map(d => ({ id: d.id, t: tok(`${d.titulo} ${d.texto}`) }));
  return { buscar(consulta, k = 5) {
    const q = [...tok(consulta)];
    const resultados = docs.map(d => ({ id: d.id, puntuacion: q.filter(t => d.t.has(t)).length })).filter(r => r.puntuacion > 0)
      .sort((a, b) => b.puntuacion - a.puntuacion || a.id.localeCompare(b.id)).slice(0, k);
    return { estado: resultados.length ? 'resultados' : 'abstencion', resultados };
  } };
}

/** Precisión en k: proporción de los k primeros con juicio ≥ 1. */
export function precisionEnK(ids, juicios, k) { return ids.slice(0, k).filter(id => (juicios[id] ?? 0) > 0).length / k; }

/** nDCG en k: ganancia descontada por posición, dividida por la del orden ideal. */
export function ndcgEnK(ids, juicios, k) {
  const dcg = lista => lista.slice(0, k).reduce((s, g, i) => s + (2 ** g - 1) / Math.log2(i + 2), 0);
  const ideal = dcg(Object.values(juicios).sort((a, b) => b - a));
  return ideal === 0 ? 0 : dcg(ids.map(id => juicios[id] ?? 0)) / ideal;
}

export function evaluarBuscador(buscador, consultas, k = 3) {
  if (!consultas.length || consultas.some(c => !c.juicios || !Object.keys(c.juicios).length)) throw error('SEARCH_JUDGMENTS_REQUIRED', 'Cada consulta necesita juicios de relevancia fijados antes de evaluar');
  const porConsulta = consultas.map(c => {
    const ids = buscador.buscar(c.consulta, k).resultados.map(r => r.id);
    return { id: c.id, ids, precision: precisionEnK(ids, c.juicios, k), ndcg: ndcgEnK(ids, c.juicios, k) };
  });
  const media = campo => porConsulta.reduce((s, x) => s + x[campo], 0) / porConsulta.length;
  return { k, precision: media('precision'), ndcg: media('ndcg'), porConsulta };
}

/** Comparación pareada por consulta: permutación exacta de signos sobre las diferencias
 *  de nDCG. Con pocas consultas, una mejora del promedio puede ser azar. */
export function compararPareado(antes, despues, { alfa = 0.05 } = {}) {
  const dif = despues.porConsulta.map((d, i) => d.ndcg - antes.porConsulta[i].ndcg);
  const observada = Math.abs(dif.reduce((s, x) => s + x, 0));
  const n = dif.length; let extremos = 0;
  for (let m = 0; m < 2 ** n; m++) { const s = dif.reduce((acc, x, i) => acc + ((m >> i) & 1 ? -x : x), 0); if (Math.abs(s) >= observada - 1e-12) extremos++; }
  const p = extremos / 2 ** n;
  const mejoran = dif.filter(x => x > 1e-12).length, empeoran = dif.filter(x => x < -1e-12).length;
  return { diferenciaMedia: dif.reduce((s, x) => s + x, 0) / n, mejoran, empeoran, iguales: n - mejoran - empeoran, p, declararMejora: p < alfa && mejoran > empeoran };
}

/** Citas frente a lo esperado, con las mismas cuentas que evaluar.mjs: así el antes y el
 *  después se miden igual y los casos difíciles no se borran. */
export function contarCitas(buscar, consultas) {
  let tp = 0, fp = 0, fn = 0;
  const fallos = [];
  for (const c of consultas) {
    const predicho = new Set(buscar(c.query)), esperado = new Set(c.expected);
    const fpC = [...predicho].filter(id => !esperado.has(id)), fnC = [...esperado].filter(id => !predicho.has(id));
    tp += predicho.size - fpC.length; fp += fpC.length; fn += fnC.length;
    if (fpC.length || fnC.length) fallos.push({ id: c.id, consulta: c.query, falsosPositivos: fpC, falsosNegativos: fnC });
  }
  return { tp, fp, fn, fallos };
}
