// Recorrido del taller de decisiones: sobreventa, reposición, asignación de guías e índice.
import { compararConRegla, sobreventa, escenarioLlegadas, costoEsperadoSobreventa, pedido, escenarioDemanda, cantidadCritica } from './politica.mjs';
import { asignar, precioSombra } from './asignacion.mjs';
import { dia } from './problema.mjs';

const visita = { cupos: 12, precio: 15000, compensacion: 60000, probabilidadLlegar: 0.88, fuente: 'supuesto del taller' };
const capas = { costoSobrante: 2000, costoFaltante: 6000, demandaMedia: 20, fuente: 'supuesto del taller' };
const r = Math.round;
const comparar = (a, b, e, semilla) => { const c = compararConRegla(a, b, e, { semilla }); return { nueva: c.nueva, actual: c.actual, costoMedioNueva: r(c.costoMedioNueva), costoMedioActual: r(c.costoMedioActual), intervalo: c.intervalo.map(r), adoptar: c.adoptar }; };
const asignacion = asignar(dia);
console.log(JSON.stringify({
  sobreventaCostoEsperado: Object.fromEntries([12, 13, 14, 15, 16].map(L => [L, r(costoEsperadoSobreventa({ ...visita, limite: L }))])),
  sobreventa13: comparar(sobreventa({ ...visita, limite: 13 }), sobreventa({ ...visita, limite: 12 }), escenarioLlegadas(20, 0.88), 21),
  sobreventaValeBarato: comparar(sobreventa({ ...visita, compensacion: 20000, probabilidadLlegar: 0.8, limite: 14 }), sobreventa({ ...visita, compensacion: 20000, probabilidadLlegar: 0.8, limite: 12 }), escenarioLlegadas(20, 0.8), 21),
  reposicion: { critica: cantidadCritica(capas), comparacion: comparar(pedido({ ...capas, cantidad: 23 }), pedido({ ...capas, cantidad: 20 }), escenarioDemanda(20), 5) },
  asignacion,
  precioSombra: Object.fromEntries(dia.guias.map(g => [g.id, precioSombra(dia, g.id)])),
}, null, 2));
