// Migrar datos con la operación en marcha (contrato ENG-017). Caso: el inventario de las
// tiendas de la red de reservas pasa de un contador que se sobrescribe («existencias: 12»)
// a un libro de movimientos que solo se anexa. Ninguna tienda cierra para migrar.
//
// Pasos: plan determinista con huella → simulacro → lotes reanudables → conciliación →
// activación por inquilino (una reserva a la vez) → reversión por compensación si algo
// sale mal. Los datos viejos no se borran y lo escrito no se edita.
import { createHash } from 'node:crypto';

const error = (code, message, extra = {}) => Object.assign(new Error(message), { code, ...extra });

// JSON con las claves ordenadas: el mismo contenido da siempre la misma huella.
const canonico = valor => Array.isArray(valor) ? `[${valor.map(canonico).join(',')}]`
  : valor && typeof valor === 'object' ? `{${Object.keys(valor).sort().map(k => `${JSON.stringify(k)}:${canonico(valor[k])}`).join(',')}}`
  : JSON.stringify(valor);
export const huella = valor => createHash('sha256').update(canonico(valor)).digest('hex');

/** Tienda en memoria. Antes de activar, una reserva lee el contador viejo; después, el
 *  saldo de sus movimientos. Una instalación real usaría su base; la interfaz es la misma. */
export function crearTienda(legado) {
  const viejo = structuredClone(legado);
  const movimientos = new Map(), activadas = new Set(), escrituras = [];
  return {
    /** Copia del origen de una reserva para planificar. */
    exportar: inquilino => structuredClone(viejo[inquilino]?.productos ?? {}),
    existencias(inquilino, productoId) {
      if (!activadas.has(inquilino)) return viejo[inquilino]?.productos?.[productoId]?.existencias;
      return [...movimientos.values()].filter(m => m.inquilino === inquilino && m.productoId === productoId)
        .reduce((total, m) => total + m.cantidad, 0);
    },
    /** Anexa un movimiento. Si el id ya existe con el mismo contenido no hace nada: así un
     *  lote interrumpido se puede repetir sin duplicar. */
    anexar(m) {
      const previo = movimientos.get(m.id);
      if (previo) {
        if (huella(previo) !== huella(m)) throw error('MIGRATION_MOVEMENT_CONFLICT', `El movimiento ${m.id} ya existe con otro contenido`);
        return false;
      }
      movimientos.set(m.id, Object.freeze({ ...m })); escrituras.push(m.id);
      return true;
    },
    movimiento: id => movimientos.get(id),
    movimientos: inquilino => [...movimientos.values()].filter(m => m.inquilino === inquilino),
    escrituras: () => [...escrituras],
    activar: inquilino => activadas.add(inquilino),
    desactivar: inquilino => activadas.delete(inquilino),
    activada: inquilino => activadas.has(inquilino),
    legado: () => structuredClone(viejo),
  };
}

/** Plan determinista. Mismos argumentos y mismo origen: mismo plan y misma huella. Un dato
 *  de origen inválido es un hallazgo bloqueante: se corrige en el origen, no en el plan. */
export function planificar({ runId, inquilino, asOf, origen, tamanoLote = 50 }) {
  if (!runId || !inquilino || !asOf) throw error('MIGRATION_PLAN_FIELDS', 'El plan necesita runId, inquilino y asOf');
  if (!Number.isSafeInteger(tamanoLote) || tamanoLote < 1 || tamanoLote > 100)
    throw error('MIGRATION_BATCH_SIZE_INVALID', 'El lote debe tener entre 1 y 100 operaciones');
  const hallazgos = [], operaciones = [];
  for (const productoId of Object.keys(origen).sort()) {
    const { existencias, nombre } = origen[productoId];
    if (!Number.isSafeInteger(existencias) || existencias < 0)
      hallazgos.push({ code: 'MIGRATION_SOURCE_INVALID', productoId, valor: existencias ?? null, bloqueante: true });
    else if (!nombre)
      hallazgos.push({ code: 'MIGRATION_SOURCE_NAMELESS', productoId, bloqueante: true });
    else if (existencias === 0)
      hallazgos.push({ code: 'MIGRATION_SOURCE_EMPTY', productoId, bloqueante: false });
    else operaciones.push({ id: `${runId}:${productoId}`, productoId, cantidad: existencias });
  }
  const lotes = [];
  for (let i = 0; i < operaciones.length; i += tamanoLote) lotes.push(operaciones.slice(i, i + tamanoLote));
  const cuerpo = { schemaVersion: '1.0.0', runId, inquilino, asOf, huellaOrigen: huella(origen), lotes, hallazgos };
  return Object.freeze({ ...cuerpo, huellaPlan: huella(cuerpo), bloqueado: hallazgos.some(h => h.bloqueante) });
}

/** Datos maestros: lo que una reserva necesita antes de operar. Un campo vacío falta; un
 *  valor de relleno («pendiente», «0000», «ejemplo») se trata como inventado. */
const RELLENO = /^(pendiente|por definir|tbd|todo|n\/?a|x+|0+|-+|ejemplo|prueba|test)$/i;
export function revisarDatosMaestros(datos, requeridos) {
  const faltantes = requeridos.filter(campo => datos[campo] === undefined || datos[campo] === null || String(datos[campo]).trim() === '');
  const inventados = requeridos.filter(campo => !faltantes.includes(campo) && RELLENO.test(String(datos[campo]).trim()));
  return { ok: !faltantes.length && !inventados.length, faltantes, inventados };
}

export function crearMigrador(tienda) {
  const progreso = new Map(); // runId → { huellaPlan, siguiente, compensado }

  const estado = plan => {
    const p = progreso.get(plan.runId);
    if (p && p.huellaPlan !== plan.huellaPlan)
      throw error('MIGRATION_PLAN_CHANGED', `El run ${plan.runId} ya avanzó con otro plan; cree un runId nuevo`);
    return p ?? { huellaPlan: plan.huellaPlan, siguiente: 0, compensado: false };
  };

  const confirmacionDe = plan => `${plan.inquilino}:${plan.runId}:${plan.huellaPlan.slice(0, 12)}`;

  return {
    confirmacionDe,

    /** Muestra qué escribiría todo el plan sin escribir nada. */
    simulacro(plan) {
      if (plan.bloqueado) throw error('MIGRATION_PLAN_BLOCKED', 'El plan tiene hallazgos bloqueantes', { hallazgos: plan.hallazgos });
      const ops = plan.lotes.flat();
      return { lotes: plan.lotes.length, operaciones: ops.length, nuevas: ops.filter(o => !tienda.movimiento(o.id)).length,
        unidades: ops.reduce((t, o) => t + o.cantidad, 0), escribio: false };
    },

    /** Aplica un lote. Exige la confirmación exacta, el plan del run y el lote que sigue.
     *  `interrumpirDespuesDe` simula que el proceso muere a mitad del lote. */
    aplicarLote(plan, { lote, confirmacion, interrumpirDespuesDe }) {
      if (plan.bloqueado) throw error('MIGRATION_PLAN_BLOCKED', 'El plan tiene hallazgos bloqueantes');
      if (confirmacion !== confirmacionDe(plan)) throw error('MIGRATION_CONFIRMATION_REQUIRED', 'Falta la confirmación exacta del plan');
      const p = estado(plan);
      if (p.compensado) throw error('MIGRATION_COMPENSATED', 'Este run se revirtió; planifique uno nuevo');
      if (lote !== p.siguiente) throw error('MIGRATION_BATCH_OUT_OF_ORDER', `Toca el lote ${p.siguiente}, no el ${lote}`);
      if (lote >= plan.lotes.length) throw error('MIGRATION_DONE', 'No quedan lotes');
      let escritas = 0;
      for (const [i, op] of plan.lotes[lote].entries()) {
        if (interrumpirDespuesDe !== undefined && i === interrumpirDespuesDe)
          throw error('MIGRATION_INTERRUPTED', `Proceso detenido en el lote ${lote}`);
        if (tienda.anexar({ id: op.id, inquilino: plan.inquilino, productoId: op.productoId, cantidad: op.cantidad, tipo: 'entrada-inicial', runId: plan.runId })) escritas++;
      }
      // El avance se guarda solo al terminar el lote: si se interrumpe, se repite entero.
      progreso.set(plan.runId, { ...p, siguiente: lote + 1 });
      return { lote, escritas, repetidas: plan.lotes[lote].length - escritas, siguiente: lote + 1, quedan: plan.lotes.length - lote - 1 };
    },

    /** Compara lo escrito con el plan y con el origen, sin escribir. */
    conciliar(plan) {
      const p = estado(plan), diferencias = [];
      for (const op of plan.lotes.slice(0, p.siguiente).flat()) {
        const m = tienda.movimiento(op.id);
        if (!m) diferencias.push({ code: 'RECON_MOVEMENT_MISSING', productoId: op.productoId });
        else if (m.cantidad !== op.cantidad) diferencias.push({ code: 'RECON_QUANTITY_MISMATCH', productoId: op.productoId });
      }
      const saldo = productoId => tienda.movimientos(plan.inquilino).filter(m => m.productoId === productoId).reduce((t, m) => t + m.cantidad, 0);
      for (const op of plan.lotes.flat()) if (saldo(op.productoId) < 0) diferencias.push({ code: 'RECON_NEGATIVE_STOCK', productoId: op.productoId });
      // El origen no se toca durante la migración: si cambió, la huella lo delata.
      if (huella(tienda.exportar(plan.inquilino)) !== plan.huellaOrigen) diferencias.push({ code: 'RECON_SOURCE_CHANGED' });
      return { completo: p.siguiente === plan.lotes.length, lotesAplicados: p.siguiente, diferencias, ok: diferencias.length === 0 };
    },

    /** Cambia una reserva a la lectura nueva solo si el plan terminó, concilia y la
     *  reserva tiene sus datos maestros completos. Las demás siguen con el contador viejo. */
    activar(plan, { datosMaestros }) {
      const c = this.conciliar(plan);
      if (!c.completo || !c.ok) throw error('MIGRATION_NOT_RECONCILED', 'No se activa una migración incompleta o con diferencias', { conciliacion: c });
      if (!datosMaestros?.ok) throw error('MASTER_DATA_INCOMPLETE', 'Faltan datos maestros reales', { datosMaestros });
      tienda.activar(plan.inquilino);
      return { inquilino: plan.inquilino, activa: true };
    },

    /** Revierte por compensación: desactiva la reserva y anexa una salida por cada entrada
     *  aplicada. No borra ni edita nada, y repetirla es seguro. */
    compensar(plan, { motivo }) {
      if (!motivo) throw error('MIGRATION_REASON_REQUIRED', 'La compensación necesita un motivo');
      const p = estado(plan);
      tienda.desactivar(plan.inquilino);
      let escritas = 0;
      for (const op of plan.lotes.flat()) {
        if (!tienda.movimiento(op.id)) continue;
        if (tienda.anexar({ id: `${op.id}:compensa`, inquilino: plan.inquilino, productoId: op.productoId, cantidad: -op.cantidad, tipo: 'salida-compensatoria', runId: plan.runId, motivo })) escritas++;
      }
      progreso.set(plan.runId, { ...p, compensado: true });
      return { inquilino: plan.inquilino, activa: false, escritas };
    },
  };
}
