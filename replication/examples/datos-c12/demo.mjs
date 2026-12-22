// Recorrido del taller datos-c12 con datos sintéticos y semilla fija. No usa red ni escribe
// archivos. Uso: npm start --prefix replication/examples/datos-c12
import { ventasTienda } from './datos.mjs';
import { describir, publicarMetrica, total } from './describir.mjs';
import { bootstrap, compararPeriodos, mediana, simularRegresionALaMedia } from './incertidumbre.mjs';
import { registrarExperimento, asignar, analizar, simularMirarAntes } from './experimento.mjs';
import { crearAzar } from './azar.mjs';
import { visitasDiarias, reservasSinteticas } from './datos.mjs';
import { particionar, logistica, reglaSimple, perdidaLog, elegirModelo, elegirUmbral, calidadPorGrupo } from './modelo.mjs';
import { crearVigilancia } from './vigilancia.mjs';
import { ingenuo, estacional, mediaGlobal, regresion, validarEnElTiempo, pronosticar, crearBitacoraPronostico } from './pronostico.mjs';

const redondear = x => (typeof x === 'number' ? Math.round(x) : x);
const montos = ventasTienda().map(v => v.monto);
const d = describir(montos);
const intervalo = bootstrap(montos, { estadistico: mediana, semilla: 3 });
const metrica = publicarMetrica({ nombre: 'Monto por venta', unidad: 'colones', poblacion: 'ventas sintéticas de la tienda',
  periodo: 'diciembre de 2026', tratamientoFaltantes: 'se excluyen y se cuentan aparte', tratamientoAtipicos: 'se conservan y se cuentan',
  esMuestra: true }, montos, { intervalo });
const antes = ventasTienda({ semilla: 101, cantidad: 150 }).map(v => v.monto);
const despues = ventasTienda({ semilla: 202, cantidad: 150 }).map(v => v.monto);
const c = compararPeriodos(antes, despues, { estadistico: mediana, semilla: 9 });
const r = simularRegresionALaMedia();

// Experimento A/B sintético: botón de reservar visible; el tratamiento reserva al 13 %.
const exp = registrarExperimento({ id: 'boton-reservar-2026-12', hipotesis: 'Un botón visible sin desplazarse sube la tasa de reserva',
  metricaPrincipal: 'reservas / visitantes', metricasProteccion: ['cancelaciones', 'tiempo de carga'], unidad: 'visitante',
  tasaBase: 0.10, efectoMinimo: 0.02, duracionDias: 14, reglaParada: 'fija' }, { reloj: () => Date.UTC(2026, 11, 1) });
const azarExp = crearAzar(4), grupos = { control: [], tratamiento: [] };
for (let i = 1; i <= 9000; i++) { const g = asignar(exp, `visitante-${i}`); grupos[g].push(azarExp.siguiente() < (g === 'control' ? 0.10 : 0.13) ? 1 : 0); }
const resultadoExp = analizar(exp, { ...grupos, diaActual: 14 }, { semilla: 2 });
const mirar = simularMirarAntes();

// Pronóstico de visitantes: 12 semanas sintéticas con tendencia y fin de semana.
const serieVisitas = visitasDiarias({ dias: 84, tendencia: 0.15 });
const errores = Object.fromEntries([ingenuo, estacional, mediaGlobal, regresion].map(m => [m.nombre, +validarEnElTiempo(serieVisitas, m).mae.toFixed(2)]));
const semana = pronosticar(serieVisitas, regresion, { dias: [85, 86, 87, 88, 89, 90, 91] });
const bitacora = crearBitacoraPronostico(); bitacora.registrar(semana);
for (const o of visitasDiarias({ dias: 91, tendencia: 0.15 }).slice(84)) bitacora.llegaDato(o.dia, o.personas);

// Modelo de cancelaciones: regla simple, validación cruzada, prueba apartada y umbral por costo.
const reservas = particionar(reservasSinteticas());
const eleccion = elegirModelo(reservas.entrenamiento, [logistica(), logistica({ l2: 1 })]);
const modeloRes = eleccion.elegido.ajustar(reservas.entrenamiento), baseRes = reglaSimple.ajustar(reservas.entrenamiento);
const pruebaRes = reservas.prueba.abrir('evaluación final del taller');
const probsRes = pruebaRes.map(modeloRes.probabilidad), yRes = pruebaRes.map(f => f.cancela);
const vigilancia = crearVigilancia({ modelo: modeloRes, lineaBase: baseRes, referencia: reservas.entrenamiento, umbralPerdida: 0.6, reloj: () => Date.UTC(2026, 11, 22) });
const estable = vigilancia.revisarEntradas(reservasSinteticas({ semilla: 77, cantidad: 300, desde: 5000 }));
const deriva = vigilancia.revisarEntradas(reservasSinteticas({ semilla: 78, cantidad: 300, desde: 6000, cambio: true }));
const r4 = x => +x.toFixed(4);

console.log(JSON.stringify({
  describir: Object.fromEntries(Object.entries(d).map(([k, v]) => [k, redondear(v)])),
  total: total(montos),
  publicada: { principal: { ...metrica.principal, valor: redondear(metrica.principal.valor) },
    intervalo: { inferior: redondear(intervalo.inferior), superior: redondear(intervalo.superior), nivel: intervalo.nivel } },
  comparacion: { diferencia: redondear(c.diferencia), inferior: redondear(c.intervalo.inferior), superior: redondear(c.intervalo.superior), anunciable: c.anunciable },
  experimento: { tamanoPorGrupo: exp.tamanoPorGrupo, control: grupos.control.length, tratamiento: grupos.tratamiento.length,
    diferencia: +resultadoExp.diferencia.toFixed(4), p: +resultadoExp.p.toFixed(4), significativo: resultadoExp.significativo },
  mirarAntes: mirar,
  pronostico: { errorAbsolutoMedio: errores, lunes: semana.slice(0, 1).map(p => ({ dia: p.dia, valor: +p.valor.toFixed(1), inferior: +p.inferior.toFixed(1), superior: +p.superior.toFixed(1) }))[0],
    sabado: semana.slice(5, 6).map(p => ({ dia: p.dia, valor: +p.valor.toFixed(1), inferior: +p.inferior.toFixed(1), superior: +p.superior.toFixed(1) }))[0],
    real: bitacora.resumen() },
  modelo: {
    tasaCancelacion: r4(reservasSinteticas().filter(f => f.cancela).length / 1200),
    validacionCruzada: Object.fromEntries([eleccion.lineaBase, ...eleccion.resultados].map(r => [r.algoritmo, r4(r.perdida)])),
    prueba: { modelo: r4(perdidaLog(modeloRes, pruebaRes)), reglaSimple: r4(perdidaLog(baseRes, pruebaRes)) },
    pesos: Object.fromEntries(Object.entries(modeloRes.pesos).map(([k, v]) => [k, +v.toFixed(2)])),
    umbralCostosIguales: elegirUmbral(probsRes, yRes, { costoFalsoPositivo: 1, costoFalsoNegativo: 1 }),
    umbralPerderCuestaCinco: elegirUmbral(probsRes, yRes, { costoFalsoPositivo: 1, costoFalsoNegativo: 5 }),
    porGrupo: Object.fromEntries(Object.entries(calidadPorGrupo(probsRes, pruebaRes, { umbral: 0.3 }).grupos).map(([g, x]) => [g, { n: x.n, recuperacion: r4(x.recuperacion) }])),
  },
  vigilancia: { estable: Object.fromEntries(Object.entries(estable.psi).map(([k, v]) => [k, r4(v)])), deriva: Object.fromEntries(Object.entries(deriva.psi).map(([k, v]) => [k, r4(v)])), revision: deriva.revision?.accion ?? null },
  regresionALaMedia: { antes: +r.antes.toFixed(1), despues: +r.despues.toFixed(1), poblacion: +r.poblacion.toFixed(1) },
}, null, 2));
