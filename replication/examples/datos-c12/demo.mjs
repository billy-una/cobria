// Recorrido del taller datos-c12 con datos sintéticos y semilla fija. No usa red ni escribe
// archivos. Uso: npm start --prefix replication/examples/datos-c12
import { ventasTienda } from './datos.mjs';
import { describir, publicarMetrica, total } from './describir.mjs';
import { bootstrap, compararPeriodos, mediana, simularRegresionALaMedia } from './incertidumbre.mjs';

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

console.log(JSON.stringify({
  describir: Object.fromEntries(Object.entries(d).map(([k, v]) => [k, redondear(v)])),
  total: total(montos),
  publicada: { principal: { ...metrica.principal, valor: redondear(metrica.principal.valor) },
    intervalo: { inferior: redondear(intervalo.inferior), superior: redondear(intervalo.superior), nivel: intervalo.nivel } },
  comparacion: { diferencia: redondear(c.diferencia), inferior: redondear(c.intervalo.inferior), superior: redondear(c.intervalo.superior), anunciable: c.anunciable },
  regresionALaMedia: { antes: +r.antes.toFixed(1), despues: +r.despues.toFixed(1), poblacion: +r.poblacion.toFixed(1) },
}, null, 2));
