// Un modelo predictivo que sirve (contrato ENG-026): ¿qué reservas se van a cancelar? Antes
// de entrenar hay una regla simple con la que compararse y una partición de prueba apartada
// que se abre UNA vez, al final. La preparación de datos (rellenar faltantes, escalar,
// convertir categorías) se aprende solo con el entrenamiento. El modelo se elige con
// validación cruzada y se adopta solo si supera a la regla simple; el umbral se elige con el
// costo de cada error, y la calidad se publica también por grupo. Se suma a
// specification/analytics-ai/policy.json. Regresión logística escrita a mano para aprender
// qué hace una biblioteca; no compite con ellas.
import { crearAzar } from './azar.mjs';

const error = (code, message, extra = {}) => Object.assign(new Error(message), { code, ...extra });
const sigmoide = z => 1 / (1 + Math.exp(-z));
const media = v => v.reduce((s, x) => s + x, 0) / v.length;
const mediana = v => { const o = [...v].sort((a, b) => a - b), m = o.length / 2; return o.length % 2 ? o[Math.floor(m)] : (o[m - 1] + o[m]) / 2; };

/** Partición en el tiempo: lo más reciente queda de prueba. La prueba se entrega sellada y
 *  solo se puede abrir una vez: mirarla para decidir la convierte en entrenamiento. */
export function particionar(filas, { proporcionPrueba = 0.2 } = {}) {
  const orden = [...filas].sort((a, b) => a.fecha - b.fecha);
  const corte = Math.floor(orden.length * (1 - proporcionPrueba));
  let abierta = false;
  const prueba = orden.slice(corte);
  return {
    entrenamiento: orden.slice(0, corte),
    corte: orden[corte].fecha,
    prueba: Object.freeze({
      tamano: prueba.length,
      abrir(motivo) {
        if (abierta) throw error('MODEL_TEST_REUSED', 'La partición de prueba ya se usó: otra mirada la convierte en entrenamiento');
        if (!motivo) throw error('MODEL_TEST_REASON_REQUIRED', 'Declare para qué se abre la prueba');
        abierta = true;
        return prueba.map(f => ({ ...f }));
      },
    }),
  };
}

const NUMERICAS = ['anticipacion', 'personas'];

/** Aprende la preparación SOLO con entrenamiento: mediana para faltantes, media y
 *  desviación para escalar, y las categorías vistas. Aplicarla a otros datos usa estos
 *  mismos valores; una categoría nueva queda en ceros y se cuenta. */
export function ajustarPreparacion(entrenamiento) {
  const p = { mediana: {}, media: {}, desviacion: {}, canales: [...new Set(entrenamiento.map(f => f.canal))].sort() };
  for (const c of NUMERICAS) {
    const presentes = entrenamiento.map(f => f[c]).filter(v => v !== null && v !== undefined);
    p.mediana[c] = mediana(presentes);
    const llenos = entrenamiento.map(f => f[c] ?? p.mediana[c]);
    p.media[c] = media(llenos);
    p.desviacion[c] = Math.sqrt(media(llenos.map(v => (v - p.media[c]) ** 2))) || 1;
  }
  return Object.freeze({
    ...p,
    nombres: [...NUMERICAS, 'faltaAnticipacion', 'deposito', ...p.canales.map(c => `canal=${c}`)],
    transformar(f) {
      const x = NUMERICAS.map(c => ((f[c] ?? p.mediana[c]) - p.media[c]) / p.desviacion[c]);
      return [...x, f.anticipacion === null || f.anticipacion === undefined ? 1 : 0, f.deposito ? 1 : 0, ...p.canales.map(c => (f.canal === c ? 1 : 0))];
    },
    categoriaNueva: f => !p.canales.includes(f.canal),
  });
}

/** Regla simple: la tasa de cancelación observada con y sin depósito. */
export const reglaSimple = {
  nombre: 'regla-deposito',
  ajustar(entrenamiento) {
    const tasa = d => { const g = entrenamiento.filter(f => f.deposito === d); return (g.filter(f => f.cancela).length + 1) / (g.length + 2); };
    const t = { true: tasa(true), false: tasa(false) };
    return { nombre: this.nombre, probabilidad: f => t[f.deposito] };
  },
};

/** Regresión logística con descenso de gradiente y regularización L2. Determinista. */
export function logistica({ iteraciones = 400, paso = 0.3, l2 = 0.01, excluir = [] } = {}) {
  return {
    nombre: `logistica(l2=${l2}${excluir.length ? `, sin ${excluir.join(',')}` : ''})`,
    ajustar(entrenamiento) {
      const base = ajustarPreparacion(entrenamiento);
      // Excluir una variable: sus columnas quedan en cero y el modelo no puede usarla.
      const fuera = base.nombres.map(n => excluir.some(e => n === e || n.startsWith(`${e}=`)));
      const prep = { ...base, transformar: f => base.transformar(f).map((x, j) => (fuera[j] ? 0 : x)) };
      const X = entrenamiento.map(prep.transformar), y = entrenamiento.map(f => (f.cancela ? 1 : 0));
      const k = X[0].length; let w = Array(k).fill(0), b = 0;
      for (let it = 0; it < iteraciones; it++) {
        const g = Array(k).fill(0); let gb = 0;
        for (let i = 0; i < X.length; i++) {
          const e = sigmoide(b + X[i].reduce((s, x, j) => s + x * w[j], 0)) - y[i];
          for (let j = 0; j < k; j++) g[j] += e * X[i][j];
          gb += e;
        }
        w = w.map((wj, j) => wj - paso * (g[j] / X.length + l2 * wj));
        b -= paso * gb / X.length;
      }
      const pesos = Object.fromEntries(prep.nombres.map((n, j) => [n, w[j]]));
      return { nombre: this.nombre, pesos, sesgo: b, preparacion: prep, probabilidad: f => sigmoide(b + prep.transformar(f).reduce((s, x, j) => s + x * w[j], 0)) };
    },
  };
}

/** Pérdida logarítmica: castiga estar seguro y equivocado. Menor es mejor. */
export function perdidaLog(modelo, filas) {
  return media(filas.map(f => { const p = Math.min(1 - 1e-12, Math.max(1e-12, modelo.probabilidad(f))); return f.cancela ? -Math.log(p) : -Math.log(1 - p); }));
}

/** Validación cruzada en k partes dentro del entrenamiento: cada parte se evalúa con un
 *  modelo (y una preparación) ajustados con las demás. */
export function validacionCruzada(entrenamiento, algoritmo, { k = 5, semilla = 13 } = {}) {
  const azar = crearAzar(semilla);
  const orden = entrenamiento.map(f => [azar.siguiente(), f]).sort((a, b) => a[0] - b[0]).map(([, f]) => f);
  const perdidas = [];
  for (let i = 0; i < k; i++) {
    const valida = orden.filter((_, j) => j % k === i), entrena = orden.filter((_, j) => j % k !== i);
    perdidas.push(perdidaLog(algoritmo.ajustar(entrena), valida));
  }
  return { algoritmo: algoritmo.nombre, perdida: media(perdidas), perdidas };
}

/** Elige el algoritmo con menor pérdida en validación cruzada y lo adopta solo si supera a
 *  la regla simple. */
export function elegirModelo(entrenamiento, candidatos, { base = reglaSimple, k = 5, semilla = 13 } = {}) {
  const lineaBase = validacionCruzada(entrenamiento, base, { k, semilla });
  const resultados = candidatos.map(a => validacionCruzada(entrenamiento, a, { k, semilla })).sort((a, b) => a.perdida - b.perdida);
  const mejor = resultados[0];
  if (!(mejor.perdida < lineaBase.perdida)) throw error('MODEL_NOT_BETTER_THAN_BASELINE', `${mejor.algoritmo} no supera a ${lineaBase.algoritmo}`, { perdida: mejor.perdida, perdidaBase: lineaBase.perdida });
  return { elegido: candidatos.find(a => a.nombre === mejor.algoritmo), resultados, lineaBase };
}

/** Matriz de confusión a un umbral. */
export function confusion(probs, etiquetas, umbral) {
  const m = { vp: 0, fp: 0, vn: 0, fn: 0 };
  probs.forEach((p, i) => { const pred = p >= umbral; m[pred ? (etiquetas[i] ? 'vp' : 'fp') : (etiquetas[i] ? 'fn' : 'vn')]++; });
  return m;
}

/** Umbral de menor costo esperado. Un falso positivo (llamar a quien no iba a cancelar) y
 *  un falso negativo (no llamar a quien cancela) cuestan distinto: el umbral sale de esos
 *  costos declarados, no de 0,5 por costumbre. */
export function elegirUmbral(probs, etiquetas, { costoFalsoPositivo, costoFalsoNegativo }) {
  if (!(costoFalsoPositivo >= 0 && costoFalsoNegativo >= 0)) throw error('MODEL_COSTS_REQUIRED', 'Declare el costo de cada tipo de error');
  let mejor = null;
  for (let u = 0.05; u <= 0.951; u += 0.01) {
    const m = confusion(probs, etiquetas, u);
    const costo = m.fp * costoFalsoPositivo + m.fn * costoFalsoNegativo;
    if (!mejor || costo < mejor.costo) mejor = { umbral: Math.round(u * 100) / 100, costo, ...m };
  }
  return mejor;
}

const proporcion = (a, b) => (b === 0 ? null : a / b);

/** Calidad por grupo: precisión, recuperación y tasa de error en cada canal. Si la
 *  recuperación de un grupo queda más de `tolerancia` por debajo de la global, se señala. */
export function calidadPorGrupo(probs, filas, { umbral, grupo = f => f.canal, tolerancia = 0.15 }) {
  const etiquetas = filas.map(f => f.cancela);
  const resumen = m => ({ n: m.vp + m.fp + m.vn + m.fn, precision: proporcion(m.vp, m.vp + m.fp), recuperacion: proporcion(m.vp, m.vp + m.fn), error: proporcion(m.fp + m.fn, m.vp + m.fp + m.vn + m.fn) });
  const global = resumen(confusion(probs, etiquetas, umbral));
  const grupos = {};
  for (const g of [...new Set(filas.map(grupo))].sort()) {
    const idx = filas.map((f, i) => (grupo(f) === g ? i : -1)).filter(i => i >= 0);
    grupos[g] = resumen(confusion(idx.map(i => probs[i]), idx.map(i => etiquetas[i]), umbral));
  }
  const senalados = Object.entries(grupos).filter(([, r]) => r.recuperacion !== null && global.recuperacion - r.recuperacion > tolerancia).map(([g]) => g);
  return { global, grupos, senalados, tolerancia };
}
