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
