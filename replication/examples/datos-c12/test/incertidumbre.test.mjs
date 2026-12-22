// Prueba. ENG-023: una cifra de muestra lleva su intervalo; un cambio que el intervalo
// explica no se anuncia; la regresión a la media aparece sin hacer nada.
import test from 'node:test';
import assert from 'node:assert/strict';
import { bootstrap, compararPeriodos, anunciarCambio, errorEstandar, mediana, simularRegresionALaMedia } from '../incertidumbre.mjs';
import { publicarMetrica } from '../describir.mjs';
import { ventasTienda } from '../datos.mjs';

test('error estándar contra un valor calculado a mano', () => {
  // Desviación muestral de [2, 4, 4, 4, 5, 5, 7, 9] = √(32/7); EE = esa / √8.
  assert.ok(Math.abs(errorEstandar([2, 4, 4, 4, 5, 5, 7, 9]) - Math.sqrt(32 / 7) / Math.sqrt(8)) < 1e-12);
});

test('el bootstrap con semilla se repite y su intervalo contiene el estimado', () => {
  const montos = ventasTienda().map(v => v.monto);
  const a = bootstrap(montos, { estadistico: mediana, semilla: 3 });
  assert.deepEqual(a, bootstrap(montos, { estadistico: mediana, semilla: 3 }));
  assert.ok(a.inferior <= a.estimado && a.estimado <= a.superior);
  const m = publicarMetrica({ nombre: 'Mediana por venta', unidad: 'colones', poblacion: 'muestra de ventas', periodo: 'diciembre de 2026',
    tratamientoFaltantes: 'se excluyen', tratamientoAtipicos: 'se conservan', esMuestra: true }, montos, { intervalo: a });
  assert.equal(m.intervalo.nivel, 0.95);
});

test('caso adverso: un cambio dentro del intervalo no se anuncia', () => {
  // Dos semanas del mismo proceso: la diferencia es solo azar.
  const antes = ventasTienda({ semilla: 101, cantidad: 150 }).map(v => v.monto);
  const despues = ventasTienda({ semilla: 202, cantidad: 150 }).map(v => v.monto);
  const c = compararPeriodos(antes, despues, { estadistico: mediana, semilla: 9 });
  assert.equal(c.anunciable, false);
  assert.throws(() => anunciarCambio(c), { code: 'METRIC_CHANGE_WITHIN_NOISE' });
});

test('un cambio real y grande sí se anuncia', () => {
  const antes = ventasTienda({ semilla: 101, cantidad: 150 }).map(v => v.monto);
  const despues = ventasTienda({ semilla: 202, cantidad: 150 }).map(v => v.monto === null ? null : v.monto * 1.6);
  const r = anunciarCambio(compararPeriodos(antes, despues, { estadistico: mediana, semilla: 9 }));
  assert.equal(r.sube, true); assert.ok(r.intervalo.inferior > 0);
});

test('regresión a la media: los peores días mejoran sin intervenir', () => {
  const r = simularRegresionALaMedia();
  assert.ok(r.antes < r.despues && r.despues < r.poblacion + 1);
  assert.ok(r.despues - r.antes > 3, 'la «mejora» aparece sin hacer nada');
});
