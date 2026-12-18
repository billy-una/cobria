// Equidad entre inquilinos en el trabajo en segundo plano (complemento de ENG-019). La cola
// de `trabajos.mjs` toma el trabajo más antiguo: si la reserva-sur encola mil miniaturas de
// fotos, la reserva-norte espera detrás de todas aunque solo pida tres. Este módulo no
// reimplementa leases ni reintentos: decide solo el ORDEN en que se entregan los trabajos
// de varios inquilinos, y quien despacha los pasa después a la cola con leases.
//
// Algoritmo: round-robin por déficit (DRR). Los inquilinos con trabajo pendiente forman una
// ronda. Al visitar uno se suma `cuanto × peso` a su déficit y se despachan sus trabajos
// mientras el costo del primero quepa en el déficit; luego pasa el turno al siguiente. Un
// inquilino que se vacía pierde su déficit (no ahorra crédito mientras no pide nada). Un
// trabajo más caro que el cuanto acumula déficit en varias visitas y acaba saliendo: nadie
// pasa hambre. Todo es determinista: sin reloj ni azar.
//
// Contrato:
// - crearColaJusta({ pesos, pesoPorOmision, cuanto, maxAtrasoPorInquilino })
// - encolar({ inquilino, id, costo }) → { inquilino, id, repetido }
// - siguiente() → { inquilino, id, costo } o null si no hay pendientes
// - atraso() → { [inquilino]: pendientes } (solo inquilinos con pendientes)
// - deficits() → { [inquilino]: déficit } de los inquilinos en la ronda (inspección)

const error = (code, message, extra = {}) => Object.assign(new Error(message), { code, ...extra });
const enteroPositivo = n => Number.isSafeInteger(n) && n > 0;

export function crearColaJusta({ pesos = {}, pesoPorOmision = 1, cuanto = 1, maxAtrasoPorInquilino = Infinity } = {}) {
  if (!enteroPositivo(cuanto)) throw error('QUEUE_QUANTUM_INVALID', 'El cuanto debe ser un entero positivo');
  if (!enteroPositivo(pesoPorOmision)) throw error('QUEUE_WEIGHT_INVALID', 'El peso por omisión debe ser un entero positivo');
  for (const [inquilino, peso] of Object.entries(pesos))
    if (!enteroPositivo(peso)) throw error('QUEUE_WEIGHT_INVALID', `El peso de ${inquilino} debe ser un entero positivo`, { inquilino });
  if (maxAtrasoPorInquilino !== Infinity && !enteroPositivo(maxAtrasoPorInquilino))
    throw error('QUEUE_BACKLOG_LIMIT_INVALID', 'El tope de atraso debe ser un entero positivo');

  const peso = inquilino => (Object.hasOwn(pesos, inquilino) ? pesos[inquilino] : pesoPorOmision);
  const colas = new Map();     // inquilino → trabajos pendientes en orden de llegada
  const vistos = new Map();    // inquilino → ids ya aceptados (idempotencia)
  const deficit = new Map();   // inquilino → déficit acumulado mientras está en la ronda
  const ronda = [];            // inquilinos con pendientes, en orden de llegada a la ronda
  let turno = 0, turnoAbierto = false;

  const salirDeRonda = inquilino => {
    const i = ronda.indexOf(inquilino);
    ronda.splice(i, 1);
    deficit.delete(inquilino);   // quien se vacía pierde su déficit
    colas.delete(inquilino);
    if (i < turno) turno--;
    if (turno >= ronda.length) turno = 0;
    turnoAbierto = false;
  };

  return {
    /** Encolar dos veces el mismo id del mismo inquilino no crea dos trabajos. */
    encolar({ inquilino, id, costo = 1 } = {}) {
      if (typeof inquilino !== 'string' || !inquilino)
        throw error('QUEUE_SCOPE_REQUIRED', 'Todo trabajo declara su inquilino (ámbito), por ejemplo reserva-sur');
      if (!id) throw error('QUEUE_ID_REQUIRED', 'El trabajo necesita un id');
      if (!enteroPositivo(costo)) throw error('QUEUE_COST_INVALID', `El costo de ${id} debe ser un entero positivo`, { inquilino, id });
      const ids = vistos.get(inquilino) ?? new Set();
      if (ids.has(id)) return { inquilino, id, repetido: true };
      const cola = colas.get(inquilino) ?? [];
      if (cola.length >= maxAtrasoPorInquilino)
        throw error('QUEUE_TENANT_BACKLOG_EXCEEDED', `${inquilino} ya tiene ${cola.length} trabajos pendientes`, { inquilino, limite: maxAtrasoPorInquilino });
      ids.add(id); vistos.set(inquilino, ids);
      cola.push(Object.freeze({ inquilino, id, costo }));
      if (!colas.has(inquilino)) { colas.set(inquilino, cola); deficit.set(inquilino, 0); ronda.push(inquilino); }
      return { inquilino, id, repetido: false };
    },

    /** Siguiente trabajo según DRR. Termina siempre: cada visita sin despacho suma déficit. */
    siguiente() {
      if (ronda.length === 0) return null;
      for (;;) {
        const inquilino = ronda[turno];
        if (!turnoAbierto) { deficit.set(inquilino, deficit.get(inquilino) + cuanto * peso(inquilino)); turnoAbierto = true; }
        const cola = colas.get(inquilino);
        if (cola[0].costo <= deficit.get(inquilino)) {
          const trabajo = cola.shift();
          deficit.set(inquilino, deficit.get(inquilino) - trabajo.costo);
          if (cola.length === 0) salirDeRonda(inquilino);
          return trabajo;
        }
        turnoAbierto = false;
        turno = (turno + 1) % ronda.length;
      }
    },

    atraso: () => Object.fromEntries([...colas].map(([inquilino, cola]) => [inquilino, cola.length])),
    deficits: () => Object.fromEntries(deficit),
  };
}
