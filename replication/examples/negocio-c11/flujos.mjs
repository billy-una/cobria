// Lógica de negocio y abuso (contrato ENG-031). Las pruebas de siempre recorren el camino
// feliz: cotizar, pagar, confirmar. Quien abusa recorre otro: confirma sin pagar, paga dos
// veces, canjea el mismo cupón en diez pestañas a la vez o manda su propio precio. Cada
// transición de un flujo declara sus casos negativos (saltar, repetir, concurrencia) y
// la cobertura se revisa: una transición sin caso negativo se señala.
const error = (code, message, extra = {}) => Object.assign(new Error(message), { code, ...extra });
const pausa = () => new Promise(r => setImmediate(r));

export const CASOS_NEGATIVOS = Object.freeze(['saltar', 'repetir', 'concurrencia']);

/** Un flujo: estados y transiciones con nombre de acción. */
export function declararFlujo({ nombre, inicial, transiciones }) {
  const porAccion = new Map(transiciones.map(t => [t.accion, Object.freeze({ ...t })]));
  if (porAccion.size !== transiciones.length) throw error('FLOW_DUPLICATE_ACTION', 'Cada acción aparece una sola vez en el flujo');
  return Object.freeze({ nombre, inicial, transiciones: [...porAccion.values()], transicion: a => porAccion.get(a) });
}

/** Cobertura: qué transiciones no tienen sus tres casos negativos registrados. */
export function revisarCobertura(flujo, registrados) {
  return flujo.transiciones
    .map(t => ({ accion: t.accion, faltan: CASOS_NEGATIVOS.filter(c => !(registrados[t.accion] ?? []).includes(c)) }))
    .filter(x => x.faltan.length > 0);
}

/** Aplica transiciones sobre un almacén con escritura condicional por revisión. Un estado
 *  que no es el de partida es un salto; la misma clave devuelve el mismo resultado sin
 *  repetir el efecto; dos peticiones simultáneas: una gana y la otra recibe STALE_REVISION. */
export function crearMaquina(flujo) {
  const filas = new Map(), claves = new Map();
  return {
    crear(id) { filas.set(id, { estado: flujo.inicial, revision: 1, historia: [] }); return { ...filas.get(id) }; },
    leer: id => structuredClone(filas.get(id)),
    async aplicar(id, accion, { clave, actor, efecto = () => ({}) } = {}) {
      if (!clave) throw error('FLOW_KEY_REQUIRED', 'Cada paso lleva una clave de idempotencia');
      const previa = claves.get(`${id}:${accion}:${clave}`);
      if (previa) return { ...previa, repetida: true };
      const t = flujo.transicion(accion);
      if (!t) throw error('FLOW_ACTION_UNKNOWN', `La acción ${accion} no existe en ${flujo.nombre}`);
      const leida = filas.get(id);
      if (leida.estado === t.a) throw error('FLOW_STEP_REPEATED', `${id} ya pasó por ${accion}`, { estado: leida.estado });
      if (leida.estado !== t.de) throw error('FLOW_STEP_SKIPPED', `${accion} exige estar en ${t.de}; ${id} está en ${leida.estado}`, { estado: leida.estado });
      const revisionLeida = leida.revision;
      const resultado = await efecto(structuredClone(leida));
      await pausa();
      const actual = filas.get(id);
      if (actual.revision !== revisionLeida) throw error('STALE_REVISION', `Otra petición cambió ${id} mientras se aplicaba ${accion}`);
      filas.set(id, { estado: t.a, revision: revisionLeida + 1, historia: [...actual.historia, { accion, actor, clave }], ...resultado, });
      const salida = { id, estado: t.a, revision: revisionLeida + 1 };
      claves.set(`${id}:${accion}:${clave}`, salida);
      return salida;
    },
  };
}

/** El precio lo calcula el servidor con su catálogo. Lo que el cliente mande como precio,
 *  descuento o total se ignora y se informa; una cantidad inválida se rechaza. */
export function cotizar(catalogo, lineas) {
  const ignorados = [];
  const detalle = lineas.map(l => {
    const producto = catalogo[l.producto];
    if (!producto) throw error('FLOW_PRODUCT_UNKNOWN', `Producto desconocido: ${l.producto}`);
    if (!Number.isInteger(l.cantidad) || l.cantidad < 1 || l.cantidad > producto.maximo)
      throw error('FLOW_QUANTITY_INVALID', `Cantidad inválida para ${l.producto}`, { cantidad: l.cantidad });
    for (const campo of ['precio', 'total', 'descuento']) if (campo in l) ignorados.push(`${l.producto}.${campo}`);
    return { producto: l.producto, cantidad: l.cantidad, unitario: producto.precio, subtotal: producto.precio * l.cantidad };
  });
  return { detalle, total: detalle.reduce((s, d) => s + d.subtotal, 0), ignorados };
}

/** Cupones de un solo uso por persona, canjeados con una operación condicional. */
export function crearCupones(definiciones) {
  const cupones = new Map(Object.entries(definiciones).map(([c, d]) => [c, { ...d, usados: 0, porPersona: new Set() }]));
  return {
    async canjear(codigo, persona) {
      const c = cupones.get(codigo);
      if (!c) throw error('COUPON_UNKNOWN', 'Cupón desconocido');
      await pausa();
      // Comprobar y descontar en el mismo paso, sin await en medio: es la operación condicional.
      if (c.porPersona.has(persona)) throw error('COUPON_ALREADY_USED', 'Esta persona ya usó el cupón');
      if (c.usados >= c.usosMaximos) throw error('COUPON_EXHAUSTED', 'El cupón ya no tiene usos');
      c.usados++; c.porPersona.add(persona);
      return { codigo, descuento: c.descuento, restantes: c.usosMaximos - c.usados };
    },
    usados: codigo => cupones.get(codigo)?.usados ?? 0,
  };
}
