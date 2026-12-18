// Libro mayor de partida doble. Cada asiento mueve dinero entre al menos dos cuentas y lo
// que entra por el debe sale por el haber: la suma de los débitos es igual a la de los
// créditos, en una sola moneda. Esa igualdad es la invariante del libro: si un asiento no
// cuadra, se rechaza antes de guardarlo, y si alguien lo altera después (un administrador
// que edita la tabla a mano), verificarIntegridad lo encuentra por su id.
// Un asiento nunca se edita ni se borra: se corrige anexando su espejo con un motivo.
// Los importes son enteros en la unidad mínima (dinero.mjs); el taller no es asesoría
// contable ni fiscal y el plan de cuentas es didáctico.
import { crearMonto } from './dinero.mjs';

const error = (code, message, extra = {}) => Object.assign(new Error(message), { code, ...extra });

export const TIPOS_DE_CUENTA = Object.freeze(['activo', 'pasivo', 'patrimonio', 'ingreso', 'gasto']);
// Las cuentas de activo y gasto crecen por el debe; las demás, por el haber.
const CRECE_POR_DEBE = new Set(['activo', 'gasto']);

// Cuentas que usan los asientos de pago de la tienda de la reserva.
export const CUENTAS_DE_PAGO = Object.freeze({
  cobrosPorLiquidar: 'cobros-por-liquidar', ventas: 'ventas', banco: 'banco', comisiones: 'comisiones',
});
export const PLAN_TIENDA = Object.freeze([
  { id: 'banco', nombre: 'Banco', tipo: 'activo' },
  { id: 'cobros-por-liquidar', nombre: 'Cobros con tarjeta por liquidar', tipo: 'activo' },
  { id: 'ventas', nombre: 'Ventas de la tienda y visitas guiadas', tipo: 'ingreso' },
  { id: 'comisiones', nombre: 'Comisiones del proveedor de pagos', tipo: 'gasto' },
  { id: 'capital', nombre: 'Capital de la reserva', tipo: 'patrimonio' },
].map(c => Object.freeze(c)));

/** Forma canónica de un asiento: sirve para validar, comparar repeticiones y guardar. */
function normalizar({ id, fecha, concepto, lineas, revierte, motivo }, cuentas) {
  if (!id || !fecha || !concepto) throw error('LEDGER_ENTRY_FIELDS_REQUIRED', 'El asiento necesita id, fecha y concepto');
  if (!Array.isArray(lineas) || lineas.length < 2)
    throw error('LEDGER_LINES_INSUFFICIENT', `El asiento ${id} necesita al menos dos líneas`, { id });
  const moneda = lineas[0]?.moneda;
  let debe = 0, haber = 0;
  const normales = lineas.map((l, i) => {
    const tieneDebe = l?.debe !== undefined, tieneHaber = l?.haber !== undefined;
    if (tieneDebe === tieneHaber)
      throw error('LEDGER_LINE_INVALID', `La línea ${i + 1} del asiento ${id} lleva debe o haber, no ambos ni ninguno`, { id });
    const valor = tieneDebe ? l.debe : l.haber;
    const monto = crearMonto(valor, l.moneda); // valida entero y moneda conocida
    if (monto.unidades <= 0)
      throw error('LEDGER_LINE_INVALID', `La línea ${i + 1} del asiento ${id} debe ser un entero positivo`, { id });
    if (l.moneda !== moneda)
      throw error('LEDGER_CURRENCY_MIXED', `El asiento ${id} mezcla ${moneda} y ${l.moneda}; convierta antes y asiente por separado`, { id });
    if (!cuentas.has(l.cuenta))
      throw error('LEDGER_UNKNOWN_ACCOUNT', `La cuenta ${l.cuenta} no está en el plan`, { id, cuenta: l.cuenta });
    if (tieneDebe) debe += valor; else haber += valor;
    return Object.freeze(tieneDebe ? { cuenta: l.cuenta, debe: valor, moneda } : { cuenta: l.cuenta, haber: valor, moneda });
  });
  if (!Number.isSafeInteger(debe) || !Number.isSafeInteger(haber))
    throw error('LEDGER_LINE_INVALID', `El asiento ${id} excede el entero seguro`, { id });
  if (debe !== haber)
    throw error('LEDGER_UNBALANCED', `El asiento ${id} no cuadra: debe ${debe}, haber ${haber}`, { id, debe, haber });
  return Object.freeze({ id, fecha, concepto, moneda, lineas: Object.freeze(normales),
    ...(revierte ? { revierte } : {}), ...(motivo ? { motivo } : {}) });
}

const huella = a => JSON.stringify([a.fecha, a.concepto, a.revierte ?? null, a.motivo ?? null,
  a.lineas.map(l => [l.cuenta, l.debe ?? null, l.haber ?? null, l.moneda])]);

/**
 * Crea un libro mayor. `almacen` es el arreglo donde quedan los asientos: se inyecta para
 * que una prueba pueda simular una alteración directa (lo que haría un administrador con
 * acceso a la tabla) y comprobar que verificarIntegridad la detecta. `ambito` (por ejemplo
 * «reserva-sur») se anota en cada asiento.
 */
export function crearLibroMayor({ plan, ambito = null, almacen = [] } = {}) {
  if (!Array.isArray(plan) || !plan.length) throw error('LEDGER_PLAN_INVALID', 'El libro necesita un plan de cuentas');
  if (!Array.isArray(almacen)) throw error('LEDGER_STORE_INVALID', 'El almacén debe ser un arreglo');
  const cuentas = new Map();
  for (const c of plan) {
    if (!c?.id || !c?.nombre) throw error('LEDGER_PLAN_INVALID', 'Cada cuenta necesita id y nombre');
    if (!TIPOS_DE_CUENTA.includes(c.tipo))
      throw error('LEDGER_ACCOUNT_TYPE_UNKNOWN', `Tipo de cuenta desconocido para ${c.id}: ${c.tipo}`, { cuenta: c.id });
    if (cuentas.has(c.id)) throw error('LEDGER_PLAN_INVALID', `Cuenta repetida en el plan: ${c.id}`, { cuenta: c.id });
    cuentas.set(c.id, Object.freeze({ id: c.id, nombre: c.nombre, tipo: c.tipo }));
  }

  const buscar = id => almacen.find(a => a?.id === id);

  function guardar(datos) {
    const nuevo = normalizar(datos, cuentas);
    const previo = buscar(nuevo.id);
    // El mismo id con el mismo contenido es un reintento: no se duplica.
    if (previo) {
      if (huella(previo) !== huella(nuevo)) throw error('LEDGER_ID_CONFLICT', `El asiento ${nuevo.id} ya existe con otro contenido`, { id: nuevo.id });
      return { asiento: previo, repetido: true };
    }
    const asiento = Object.freeze({ ...nuevo, ambito, orden: almacen.length + 1 });
    almacen.push(asiento);
    return { asiento, repetido: false };
  }

  const exigirCuenta = cuenta => {
    if (!cuentas.has(cuenta)) throw error('LEDGER_UNKNOWN_ACCOUNT', `La cuenta ${cuenta} no está en el plan`, { cuenta });
    return cuentas.get(cuenta);
  };

  // Suma de debe y haber de una cuenta en una moneda, recorriendo lo guardado.
  function movimientos(cuenta, moneda) {
    let debe = 0, haber = 0;
    for (const a of almacen) for (const l of a.lineas)
      if (l.cuenta === cuenta && l.moneda === moneda) { debe += l.debe ?? 0; haber += l.haber ?? 0; }
    return { debe, haber };
  }

  return {
    cuentas: () => [...cuentas.values()],

    /** Anexa un asiento cuadrado. Devuelve { asiento, repetido }. */
    asentar(datos) {
      if (datos?.revierte || datos?.motivo)
        throw error('LEDGER_ENTRY_FIELDS_REQUIRED', 'Use revertir para anexar un asiento espejo');
      return guardar({ id: datos?.id, fecha: datos?.fecha, concepto: datos?.concepto, lineas: datos?.lineas });
    },

    /** Corrige un asiento anexando su espejo (debe y haber intercambiados). Exige motivo y
     *  solo revierte una vez; repetir la misma reversión no la duplica. */
    revertir(id, { fecha, motivo } = {}) {
      if (!motivo) throw error('LEDGER_REVERSAL_REASON_REQUIRED', `Revertir ${id} exige un motivo`, { id });
      const original = buscar(id);
      if (!original) throw error('LEDGER_UNKNOWN_ENTRY', `No existe el asiento ${id}`, { id });
      if (original.revierte) throw error('LEDGER_REVERSAL_OF_REVERSAL', `${id} ya es una reversión`, { id });
      const idEspejo = `reversion:${id}`;
      const previo = buscar(idEspejo);
      if (previo && (previo.fecha !== fecha || previo.motivo !== motivo))
        throw error('LEDGER_ALREADY_REVERSED', `${id} ya fue revertido`, { id });
      return guardar({ id: idEspejo, fecha, concepto: `Reversión de ${id}`, revierte: id, motivo,
        lineas: original.lineas.map(l => (l.debe !== undefined
          ? { cuenta: l.cuenta, haber: l.debe, moneda: l.moneda }
          : { cuenta: l.cuenta, debe: l.haber, moneda: l.moneda })) });
    },

    asientos: () => [...almacen],

    /** Saldo con el signo natural de la cuenta: activo y gasto, debe − haber; pasivo,
     *  patrimonio e ingreso, haber − debe. */
    saldo(cuenta, moneda) {
      const { tipo } = exigirCuenta(cuenta);
      const { debe, haber } = movimientos(cuenta, moneda);
      return crearMonto(CRECE_POR_DEBE.has(tipo) ? debe - haber : haber - debe, moneda);
    },

    /** Balance de comprobación: total de debe y haber por cuenta. Si el libro está sano,
     *  los dos totales son iguales. */
    balanceDeComprobacion(moneda) {
      crearMonto(0, moneda);
      let totalDebe = 0, totalHaber = 0;
      const filas = [];
      for (const c of cuentas.values()) {
        const { debe, haber } = movimientos(c.id, moneda);
        if (!debe && !haber) continue;
        totalDebe += debe; totalHaber += haber;
        filas.push(Object.freeze({ cuenta: c.id, tipo: c.tipo, debe, haber,
          saldo: CRECE_POR_DEBE.has(c.tipo) ? debe - haber : haber - debe }));
      }
      return { moneda, ambito, cuentas: filas, totalDebe, totalHaber, cuadra: totalDebe === totalHaber };
    },

    /** Recorre lo que hay en el almacén, no lo que el libro cree haber guardado, y vuelve a
     *  comprobar la invariante de cada asiento. No corrige nada: informa. */
    verificarIntegridad() {
      const errores = [];
      for (const a of almacen) {
        let sano = Array.isArray(a?.lineas) && a.lineas.length >= 2;
        if (sano) {
          let debe = 0, haber = 0;
          for (const l of a.lineas) {
            const valor = l?.debe ?? l?.haber;
            if (!Number.isSafeInteger(valor) || valor <= 0 || (l.debe !== undefined) === (l.haber !== undefined)
              || l.moneda !== a.lineas[0].moneda) { sano = false; break; }
            if (l.debe !== undefined) debe += l.debe; else haber += l.haber;
          }
          sano &&= debe === haber;
        }
        if (!sano) errores.push(Object.freeze({ id: a?.id ?? null, code: 'LEDGER_OUT_OF_BALANCE' }));
      }
      return { ok: errores.length === 0, revisados: almacen.length, errores };
    },
  };
}

// ---------------------------------------------------------------- Asientos de pago

/** Traducen eventos de pagos (pagos.mjs) a asientos. No asientan: devuelven el asiento
 *  para que quien orquesta lo pase a libro.asentar y decida el id. */
export const asientosDePago = Object.freeze({
  /** Captura de una venta con tarjeta: el dinero se debe a la tienda, pero aún no llega. */
  captura({ id, fecha, referencia, monto }) {
    const m = crearMonto(monto?.unidades, monto?.moneda);
    return { id, fecha, concepto: `Captura ${referencia}`, lineas: [
      { cuenta: CUENTAS_DE_PAGO.cobrosPorLiquidar, debe: m.unidades, moneda: m.moneda },
      { cuenta: CUENTAS_DE_PAGO.ventas, haber: m.unidades, moneda: m.moneda },
    ] };
  },

  /** Liquidación del proveedor: deposita el neto en el banco y retiene su comisión. Lo
   *  liquidado (neto + comisión) sale de cobros por liquidar. */
  liquidacion({ id, fecha, referencia, neto, comision }) {
    const n = crearMonto(neto?.unidades, neto?.moneda), c = crearMonto(comision?.unidades ?? 0, comision?.moneda ?? n.moneda);
    const lineas = [{ cuenta: CUENTAS_DE_PAGO.banco, debe: n.unidades, moneda: n.moneda }];
    if (c.unidades) lineas.push({ cuenta: CUENTAS_DE_PAGO.comisiones, debe: c.unidades, moneda: c.moneda });
    lineas.push({ cuenta: CUENTAS_DE_PAGO.cobrosPorLiquidar, haber: n.unidades + c.unidades, moneda: n.moneda });
    return { id, fecha, concepto: `Liquidación ${referencia}`, lineas };
  },

  /** Concilia el corte: tras liquidar, cobros por liquidar debe quedar en cero. Si no,
   *  abre un caso con la diferencia; nada se ajusta solo. */
  conciliarCorte(libro, { moneda, corte }) {
    const saldo = libro.saldo(CUENTAS_DE_PAGO.cobrosPorLiquidar, moneda);
    if (saldo.unidades === 0) return { ok: true, casos: [] };
    return { ok: false, casos: [Object.freeze({ code: 'RECON_SETTLEMENT_DIFFERENCE', corte: corte ?? null,
      cuenta: CUENTAS_DE_PAGO.cobrosPorLiquidar, diferencia: saldo })] };
  },
});
