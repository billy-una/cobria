// Recorrido del taller datos-c12 con datos sintéticos y semilla fija. No usa red ni escribe
// archivos. Uso: npm start --prefix replication/examples/datos-c12
import { ventasTienda } from './datos.mjs';
import { describir, publicarMetrica, total } from './describir.mjs';
import { bootstrap, compararPeriodos, mediana, simularRegresionALaMedia } from './incertidumbre.mjs';
import { registrarExperimento, asignar, analizar, simularMirarAntes } from './experimento.mjs';
import { crearAzar } from './azar.mjs';
import { visitasDiarias } from './datos.mjs';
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
  regresionALaMedia: { antes: +r.antes.toFixed(1), despues: +r.despues.toFixed(1), poblacion: +r.poblacion.toFixed(1) },
}, null, 2));
