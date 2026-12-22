// Pagos con un proveedor (contrato ENG-016). El sistema nunca «cobra» de un golpe: crea
// una intención, el proveedor la autoriza, después se captura y quizá se reembolsa. Los
// avisos del proveedor llegan repetidos, tarde o en otro orden, así que cada transición
// es idempotente, ningún aviso hace retroceder un pago y uno que llega antes de tiempo
// espera su turno. El proveedor aquí es simulado: el taller no certifica ninguna pasarela.
import { crearMonto, sumar, negar } from './dinero.mjs';
import { esVerificado } from './webhook.mjs';

const error = (code, message) => Object.assign(new Error(message), { code });

// Orden de avance. «cancelado» solo se alcanza desde intención o autorizado.
const RANGO = { intencion: 0, autorizado: 1, capturado: 2, 'reembolsado-parcial': 3, reembolsado: 4, cancelado: 5 };
const TIPOS = new Set(['autorizado', 'capturado', 'cancelado', 'reembolsado']);
const mismaMoneda = (a, b) => a.moneda === b.moneda;
const mismoEvento = (a, b) => a.pagoId === b.pagoId && a.tipo === b.tipo
  && a.monto?.unidades === b.monto?.unidades && a.monto?.moneda === b.monto?.moneda;

// Un aviso solo entra por el verificador de webhook.mjs (ENG-030): sin firma válida sobre el
// cuerpo crudo no hay transición. `recibirAviso` verifica e interpreta; `registrarEvento`
// acepta únicamente un evento que un verificador devolvió.
export function crearPagos({ libro, cuenta = 'cobros-con-tarjeta', verificador } = {}) {
  if (typeof verificador?.verificar !== 'function') throw error('PAYMENT_VERIFIER_REQUIRED', 'Los pagos necesitan un verificador de avisos firmados');
  const pagos = new Map(), eventos = new Map(), pendientes = [], incidentes = [];

  const incidente = (code, datos) => { incidentes.push(Object.freeze({ code, ...datos })); return code; };

  // Intenta aplicar un evento. Devuelve un código si no corresponde todavía o ya pasó.
  function aplicar(e) {
    const p = pagos.get(e.pagoId);
    const actual = p.estado;
    if (e.tipo === 'autorizado') {
      if (actual !== 'intencion') return RANGO[actual] > RANGO.autorizado ? 'PAYMENT_EVENT_STALE' : null;
      if (!mismaMoneda(e.monto, p.monto) || e.monto.unidades > p.monto.unidades)
        return incidente('PAYMENT_AUTHORIZATION_MISMATCH', { pagoId: p.id, eventoId: e.eventoId });
      p.autorizado = e.monto; p.estado = 'autorizado';
    } else if (e.tipo === 'capturado') {
      if (actual === 'intencion') return 'PAYMENT_EVENT_EARLY';
      if (actual !== 'autorizado') return actual === 'cancelado'
        ? incidente('PAYMENT_CAPTURE_AFTER_CANCEL', { pagoId: p.id, eventoId: e.eventoId }) : 'PAYMENT_EVENT_STALE';
      if (!mismaMoneda(e.monto, p.autorizado) || e.monto.unidades > p.autorizado.unidades)
        return incidente('PAYMENT_CAPTURE_EXCEEDS_AUTHORIZATION', { pagoId: p.id, eventoId: e.eventoId });
      p.capturado = e.monto; p.estado = 'capturado';
      libro?.anexar({ id: `captura:${p.id}`, cuenta, monto: e.monto, concepto: `Captura ${p.referencia}` });
    } else if (e.tipo === 'cancelado') {
      if (actual === 'intencion' || actual === 'autorizado') { p.estado = 'cancelado'; return null; }
      return actual === 'cancelado' ? 'PAYMENT_EVENT_STALE'
        : incidente('PAYMENT_CANCEL_AFTER_CAPTURE', { pagoId: p.id, eventoId: e.eventoId });
    } else {
      if (actual === 'intencion' || actual === 'autorizado') return 'PAYMENT_EVENT_EARLY';
      if (actual === 'cancelado' || actual === 'reembolsado')
        return incidente('PAYMENT_REFUND_NOT_ALLOWED', { pagoId: p.id, eventoId: e.eventoId });
      // Un reembolso, parcial o total, nunca supera lo capturado.
      const total = sumar(p.reembolsado, e.monto);
      if (!mismaMoneda(e.monto, p.capturado) || total.unidades > p.capturado.unidades)
        return incidente('PAYMENT_REFUND_EXCEEDS_CAPTURE', { pagoId: p.id, eventoId: e.eventoId });
      p.reembolsado = total;
      p.estado = total.unidades === p.capturado.unidades ? 'reembolsado' : 'reembolsado-parcial';
      libro?.anexar({ id: `reembolso:${e.eventoId}`, cuenta, monto: negar(e.monto), concepto: `Reembolso ${p.referencia}` });
    }
    return null;
  }

  // Un evento que llegó antes de tiempo se reintenta cada vez que otro cambia el estado.
  function drenar() {
    let avanzo = true;
    while (avanzo) {
      avanzo = false;
      for (const [i, e] of pendientes.entries()) {
        const code = aplicar(e);
        if (code === 'PAYMENT_EVENT_EARLY') continue;
        pendientes.splice(i, 1); eventos.get(e.eventoId).resultado = code ?? 'aplicado';
        avanzo = true; break;
      }
    }
  }

  const foto = p => Object.freeze({ ...p });

  return {
    /** Registra la intención de cobro antes de llamar al proveedor. Repetirla con los mismos
     *  datos devuelve la misma intención; con otros datos es un conflicto. */
    crearIntencion({ id, referencia, monto }) {
      if (!id || !referencia) throw error('PAYMENT_FIELDS_REQUIRED', 'La intención necesita id y referencia');
      const m = crearMonto(monto?.unidades, monto?.moneda);
      if (m.unidades <= 0) throw error('PAYMENT_AMOUNT_INVALID', 'El monto de un pago debe ser positivo');
      const previo = pagos.get(id);
      if (previo) {
        if (previo.referencia !== referencia || previo.monto.unidades !== m.unidades || previo.monto.moneda !== m.moneda)
          throw error('PAYMENT_INTENT_CONFLICT', `La intención ${id} ya existe con otros datos`);
        return foto(previo);
      }
      const p = { id, referencia, monto: m, estado: 'intencion', autorizado: null, capturado: null, reembolsado: crearMonto(0, m.moneda) };
      pagos.set(id, p);
      return foto(p);
    },

    /** Recibe un aviso tal como llegó: verifica la firma sobre el cuerpo crudo y lo aplica. */
    recibirAviso(cuerpoCrudo, cabecera) { return this.registrarEvento(verificador.verificar(cuerpoCrudo, cabecera)); },

    /** Aplica un aviso que un verificador ya comprobó; cualquier otro objeto se rechaza. */
    registrarEvento(verificado) {
      if (!esVerificado(verificado)) throw error('PAYMENT_EVENT_UNVERIFIED', 'El aviso no pasó por el verificador de firmas');
      const { eventoId, pagoId, tipo, monto } = verificado;
      if (!eventoId || !TIPOS.has(tipo)) throw error('PAYMENT_EVENT_INVALID', 'El aviso necesita eventoId y un tipo conocido');
      if (!pagos.has(pagoId)) throw error('PAYMENT_UNKNOWN', `No hay intención ${pagoId}`);
      const e = { eventoId, pagoId, tipo, monto: monto ? crearMonto(monto.unidades, monto.moneda) : undefined };
      if (tipo !== 'cancelado' && !e.monto) throw error('PAYMENT_EVENT_INVALID', `El aviso ${tipo} necesita monto`);
      // El mismo aviso repetido no se aplica dos veces.
      const visto = eventos.get(eventoId);
      if (visto) {
        if (!mismoEvento(visto.evento, e)) throw error('PAYMENT_EVENT_CONFLICT', `El aviso ${eventoId} ya llegó con otro contenido`);
        return { aplicado: false, code: 'PAYMENT_EVENT_DUPLICATE', estado: pagos.get(pagoId).estado };
      }
      const code = aplicar(e);
      eventos.set(eventoId, { evento: e, resultado: code ?? 'aplicado' });
      if (code === 'PAYMENT_EVENT_EARLY') pendientes.push(e);
      else if (!code) drenar();
      return { aplicado: !code, ...(code ? { code } : {}), estado: pagos.get(pagoId).estado };
    },

    estado: id => { const p = pagos.get(id); return p ? foto(p) : undefined; },
    pendientes: () => pendientes.map(e => e.eventoId),
    incidentes: () => [...incidentes],

    /** Compara lo que dice el sistema con el corte del proveedor, por referencia y tipo
     *  (captura o reembolso). Cada diferencia abre un caso; nada se corrige solo. */
    conciliar(corte) {
      const clave = (referencia, tipo) => `${referencia}|${tipo}`;
      const nuestro = new Map(), suyo = new Map();
      for (const p of pagos.values()) {
        if (p.capturado) nuestro.set(clave(p.referencia, 'captura'), p.capturado);
        if (p.reembolsado.unidades) nuestro.set(clave(p.referencia, 'reembolso'), p.reembolsado);
      }
      for (const fila of corte) {
        const k = clave(fila.referencia, fila.tipo), m = crearMonto(fila.monto?.unidades, fila.monto?.moneda);
        suyo.set(k, suyo.has(k) ? sumar(suyo.get(k), m) : m);
      }
      const casos = [];
      let conciliados = 0;
      for (const k of new Set([...nuestro.keys(), ...suyo.keys()])) {
        const [referencia, tipo] = k.split('|'), a = nuestro.get(k), b = suyo.get(k);
        if (!b) casos.push({ code: 'RECON_MISSING_IN_PROVIDER', referencia, tipo, sistema: a });
        else if (!a) casos.push({ code: 'RECON_MISSING_IN_SYSTEM', referencia, tipo, proveedor: b });
        else if (a.moneda !== b.moneda) casos.push({ code: 'RECON_CURRENCY_MISMATCH', referencia, tipo, sistema: a, proveedor: b });
        else if (a.unidades !== b.unidades) casos.push({ code: 'RECON_AMOUNT_MISMATCH', referencia, tipo, sistema: a, proveedor: b });
        else conciliados++;
      }
      return { conciliados, casos, ok: casos.length === 0 };
    },
  };
}
