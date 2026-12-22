// Vigilar un modelo en operación (contrato ENG-027). El mundo cambia después de entrenar:
// llegan más reservas por agencia, con más anticipación, y el modelo sigue respondiendo con
// la misma seguridad. La vigilancia compara las entradas de producción con las del
// entrenamiento, mide el error cuando llega la verdad y alerta. Una alerta abre una revisión
// humana: nunca reentrena ni cambia el modelo sola. Siempre se puede volver a la línea base.
const error = (code, message, extra = {}) => Object.assign(new Error(message), { code, ...extra });

/** Índice de estabilidad de la población (PSI) entre dos distribuciones por categorías:
 *  Σ (actual − referencia) · ln(actual / referencia). Convención: menos de 0,1 estable,
 *  0,1 a 0,2 vigilar, más de 0,2 cambio importante. */
export function psi(referencia, actual, categorias) {
  const prop = (vals, c) => Math.max(1e-4, vals.filter(v => v === c).length / vals.length);
  return categorias.reduce((s, c) => { const r = prop(referencia, c), a = prop(actual, c); return s + (a - r) * Math.log(a / r); }, 0);
}

/** Cortes por cuantiles del entrenamiento para una variable numérica. */
export function cortesDe(valores, partes = 5) {
  const o = valores.filter(v => v !== null && v !== undefined).sort((a, b) => a - b);
  return Array.from({ length: partes - 1 }, (_, i) => o[Math.floor(((i + 1) * o.length) / partes)]);
}
const tramo = (v, cortes) => (v === null || v === undefined ? 'faltante' : `t${cortes.filter(c => v >= c).length}`);

export function crearVigilancia({ modelo, lineaBase, referencia, umbralPsi = 0.2, umbralPerdida, reloj = Date.now }) {
  if (!modelo || !lineaBase) throw error('MONITOR_BASELINE_REQUIRED', 'La vigilancia necesita el modelo y su línea base');
  if (!(umbralPerdida > 0)) throw error('MONITOR_THRESHOLD_REQUIRED', 'Declare el umbral de error que abre una revisión');
  const cortes = cortesDe(referencia.map(f => f.anticipacion));
  const variables = {
    canal: { valor: f => f.canal, categorias: [...new Set(referencia.map(f => f.canal))] },
    anticipacion: { valor: f => tramo(f.anticipacion, cortes), categorias: [...Array.from({ length: cortes.length + 1 }, (_, i) => `t${i}`), 'faltante'] },
    deposito: { valor: f => String(f.deposito), categorias: ['true', 'false'] },
  };
  let activo = modelo;
  const predicciones = new Map(), revisiones = [], cambios = [];
  const abrirRevision = (motivo, detalle) => {
    const r = Object.freeze({ id: `rev-${revisiones.length + 1}`, motivo, detalle, abiertaEn: reloj(), accion: 'revision-humana', modelo: activo.nombre });
    revisiones.push(r);
    return r;
  };

  return {
    activo: () => activo.nombre,
    /** Predice con el modelo activo y recuerda la predicción para medirla después. */
    predecir(f) { const p = activo.probabilidad(f); predicciones.set(f.id, { p, modelo: activo.nombre }); return p; },

    /** Compara un lote de entradas con el entrenamiento, variable por variable. */
    revisarEntradas(lote) {
      const resultado = Object.fromEntries(Object.entries(variables).map(([n, v]) => [n, psi(referencia.map(v.valor), lote.map(v.valor), v.categorias)]));
      const desplazadas = Object.entries(resultado).filter(([, x]) => x > umbralPsi).map(([n]) => n);
      const nuevas = [...new Set(lote.map(f => f.canal))].filter(c => !variables.canal.categorias.includes(c));
      const revision = desplazadas.length || nuevas.length ? abrirRevision('deriva-de-entradas', { psi: resultado, desplazadas, categoriasNuevas: nuevas }) : null;
      return { psi: resultado, desplazadas, categoriasNuevas: nuevas, revision };
    },

    /** Llega la verdad de un lote: se mide la pérdida real de lo que se predijo. */
    registrarVerdad(filas) {
      const medidas = filas.filter(f => predicciones.has(f.id)).map(f => {
        const p = Math.min(1 - 1e-12, Math.max(1e-12, predicciones.get(f.id).p));
        return f.cancela ? -Math.log(p) : -Math.log(1 - p);
      });
      if (medidas.length === 0) throw error('MONITOR_NO_PREDICTIONS', 'Ninguna fila del lote tiene una predicción registrada');
      const perdida = medidas.reduce((s, x) => s + x, 0) / medidas.length;
      const revision = perdida > umbralPerdida ? abrirRevision('error-real-alto', { perdida, umbral: umbralPerdida, n: medidas.length }) : null;
      return { perdida, n: medidas.length, revision };
    },

    /** Vuelta a la línea base: la decide una persona, con motivo, y queda registrada. */
    volverALineaBase({ persona, motivo }) {
      if (!persona || !motivo) throw error('MONITOR_DECISION_REQUIRED', 'Volver a la línea base lo decide una persona con un motivo');
      cambios.push(Object.freeze({ de: activo.nombre, a: lineaBase.nombre, persona, motivo, en: reloj() }));
      activo = lineaBase;
    },
    revisiones: () => [...revisiones],
    cambios: () => [...cambios],
  };
}
