// Datos sintéticos de la reserva natural: ventas de la tienda y visitas guiadas. Se generan
// con semilla; no describen a ninguna persona ni a ningún negocio real.
import { crearAzar } from './azar.mjs';

/** Ventas de la tienda: la mayoría son compras pequeñas y unas pocas, muy grandes (cola
 *  larga). Montos en colones enteros. `faltantes` marca ventas cuyo monto no llegó del
 *  datáfono: se guardan como null, no como 0. */
export function ventasTienda({ semilla = 2026, cantidad = 400, faltantes = 0.03 } = {}) {
  const azar = crearAzar(semilla);
  return Array.from({ length: cantidad }, (_, i) => ({
    id: `venta-${i + 1}`,
    monto: azar.siguiente() < faltantes ? null : Math.round(azar.lognormal(8.3, 0.9) / 50) * 50,
  }));
}

/** Visitas guiadas por día: personas por día con estacionalidad semanal (más el fin de
 *  semana) y una tendencia opcional de crecimiento por día. */
export function visitasDiarias({ semilla = 7, dias = 56, base = 30, tendencia = 0 } = {}) {
  const azar = crearAzar(semilla);
  return Array.from({ length: dias }, (_, d) => {
    const finDeSemana = d % 7 >= 5;
    const nivel = base + tendencia * d;
    return { dia: d + 1, finDeSemana, personas: azar.poisson(finDeSemana ? nivel * 1.6 : nivel) };
  });
}

/** Reservas con su resultado: ¿se canceló? La probabilidad real de cancelar sube con la
 *  anticipación y baja con el depósito; el canal agencia cancela algo más. Un 4 % de las
 *  reservas no tiene anticipación registrada (null). `cambio` desplaza la mezcla de canales
 *  y la anticipación para simular que el mundo cambió después de entrenar. */
export function reservasSinteticas({ semilla = 31, cantidad = 1200, desde = 0, cambio = false } = {}) {
  const azar = crearAzar(semilla);
  const canales = cambio ? ['web', 'web', 'agencia', 'agencia', 'agencia', 'telefono'] : ['web', 'web', 'web', 'agencia', 'telefono', 'telefono'];
  return Array.from({ length: cantidad }, (_, i) => {
    const canal = azar.elegir(canales);
    const anticipacion = Math.round(azar.lognormal(cambio ? 3.6 : 3.0, 0.7));
    const personas = azar.entero(1, 6);
    const deposito = azar.siguiente() < 0.55;
    const z = -1.6 + 0.025 * anticipacion - 1.3 * (deposito ? 1 : 0) + 0.12 * personas + (canal === 'agencia' ? 0.6 : 0);
    const cancela = azar.siguiente() < 1 / (1 + Math.exp(-z));
    return { id: `res-${desde + i + 1}`, fecha: desde + i, canal, anticipacion: azar.siguiente() < 0.04 ? null : anticipacion, personas, deposito, cancela };
  });
}
