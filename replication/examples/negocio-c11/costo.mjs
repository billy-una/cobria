// Costo de infraestructura por cliente y plan (contrato ENG-022). La factura del proveedor
// llega un mes tarde y sumada: no dice qué cliente ni qué plan la causó. Un modelo ejecutable
// estima el costo por cliente a partir del consumo y de precios con fuente, lo compara con un
// tope declarado y se recalcula cuando se mide el consumo real. Cada precio dice si es un
// supuesto: el resultado nunca parece más cierto que sus entradas.
// Montos enteros en céntimos; los precios unitarios van en céntimos por millón de unidades
// para no perder precisión con consumos pequeños. Se redondea una sola vez por recurso.

const error = (code, message, extra = {}) => Object.assign(new Error(message), { code, ...extra });

/** Lista de precios. Cada uno: céntimos por millón de unidades, unidad, fuente, fecha y si es supuesto. */
export function declararPrecios({ moneda, precios }) {
  if (!/^[A-Z]{3}$/.test(moneda ?? '')) throw error('COST_CURRENCY_INVALID', 'La moneda es un código ISO de tres letras');
  const salida = {};
  for (const [recurso, p] of Object.entries(precios ?? {})) {
    if (!Number.isSafeInteger(p.centimosPorMillon) || p.centimosPorMillon < 0) throw error('COST_PRICE_INVALID', `${recurso}: precio entero no negativo por millón`);
    if (!p.unidad || !p.fuente || !p.fecha) throw error('COST_PRICE_UNSOURCED', `${recurso}: el precio dice unidad, fuente y fecha`);
    if (typeof p.supuesto !== 'boolean') throw error('COST_PRICE_UNSOURCED', `${recurso}: declare si el precio es un supuesto`);
    salida[recurso] = Object.freeze({ ...p });
  }
  if (!Object.keys(salida).length) throw error('COST_PRICE_INVALID', 'La lista de precios está vacía');
  return Object.freeze({ moneda, precios: Object.freeze(salida) });
}

function costoDeConsumo(lista, consumo) {
  const detalle = {};
  let total = 0;
  for (const [recurso, cantidad] of Object.entries(consumo)) {
    const precio = lista.precios[recurso];
    if (!precio) throw error('COST_RESOURCE_UNKNOWN', `No hay precio para ${recurso}`);
    if (!Number.isFinite(cantidad) || cantidad < 0) throw error('COST_USAGE_INVALID', `${recurso}: consumo inválido`);
    const centimos = Math.round(cantidad * precio.centimosPorMillon / 1_000_000);
    detalle[recurso] = { cantidad, unidad: precio.unidad, centimos, supuesto: precio.supuesto };
    total += centimos;
  }
  return { total, detalle };
}

/** Costo mensual por cliente de cada plan frente a su tope y a su precio de venta.
 *  planes: { id: { precioCentimos, topeCentimosPorCliente, consumoPorCliente: {recurso: cantidad} } } */
export function costoPorPlan(lista, planes) {
  return Object.entries(planes).map(([id, plan]) => {
    if (!Number.isSafeInteger(plan.topeCentimosPorCliente)) throw error('COST_CAP_REQUIRED', `${id}: declare el tope por cliente`);
    const { total, detalle } = costoDeConsumo(lista, plan.consumoPorCliente ?? {});
    const supuestos = Object.entries(detalle).filter(([, d]) => d.supuesto).map(([r]) => r);
    return {
      plan: id, moneda: lista.moneda, costoPorCliente: total, tope: plan.topeCentimosPorCliente,
      superaTope: total > plan.topeCentimosPorCliente,
      margenPorCliente: Number.isSafeInteger(plan.precioCentimos) ? plan.precioCentimos - total : null,
      detalle, supuestos, estado: supuestos.length ? 'estimado-con-supuestos' : 'estimado',
    };
  });
}

/** Alerta por cada plan sobre el tope. Un costo con supuestos se informa como tal. */
export function alertas(resultados) {
  return resultados.filter(r => r.superaTope).map(r => ({ code: 'COST_OVER_CAP', plan: r.plan,
    exceso: r.costoPorCliente - r.tope, conSupuestos: r.supuestos.length > 0 }));
}

/** Compara el consumo del modelo con el medido. Devuelve los recursos que se desvían más
 *  que la tolerancia relativa: el modelo se corrige con la medición, no al revés. */
export function compararConMedicion(consumoModelo, consumoMedido, { tolerancia = 0.2 } = {}) {
  if (!(tolerancia > 0)) throw error('COST_TOLERANCE_INVALID', 'La tolerancia es una fracción positiva');
  const recursos = new Set([...Object.keys(consumoModelo), ...Object.keys(consumoMedido)]);
  const desvios = [];
  for (const r of recursos) {
    const m = consumoModelo[r] ?? 0, real = consumoMedido[r];
    if (real === undefined) { desvios.push({ recurso: r, motivo: 'sin-medicion' }); continue; }
    const relativo = m === 0 ? (real === 0 ? 0 : Infinity) : (real - m) / m;
    if (Math.abs(relativo) > tolerancia) desvios.push({ recurso: r, modelo: m, medido: real, relativo });
  }
  return desvios;
}

/** Cómo un defecto técnico dispara el costo: un bucle de reintentos, una consulta sin índice
 *  o un listener que no se cierra multiplica un recurso. Devuelve el consumo alterado. */
export function conDefecto(consumo, { recurso, factor, causa }) {
  if (!causa) throw error('COST_DEFECT_CAUSE_REQUIRED', 'Describa la causa del defecto');
  if (!(factor >= 1)) throw error('COST_USAGE_INVALID', 'El factor de un defecto es al menos 1');
  if (!(recurso in consumo)) throw error('COST_RESOURCE_UNKNOWN', `El consumo no incluye ${recurso}`);
  return { ...consumo, [recurso]: consumo[recurso] * factor };
}
