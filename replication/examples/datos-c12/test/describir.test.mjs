// Prueba. ENG-023: un promedio de cola larga sin mediana se rechaza; un faltante no suma
// cero; una métrica sin declaración completa no se publica.
import test from 'node:test';
import assert from 'node:assert/strict';
import { describir, percentil, publicarMetrica, soloPromedio, total } from '../describir.mjs';
import { ventasTienda } from '../datos.mjs';
import { crearAzar } from '../azar.mjs';

const DECL = { nombre: 'Monto por venta', unidad: 'colones', poblacion: 'ventas de la tienda', periodo: 'semana 51 de 2026',
  tratamientoFaltantes: 'se excluyen y se cuentan aparte', tratamientoAtipicos: 'se conservan y se cuentan' };

test('la misma semilla da los mismos datos; otra semilla, otros', () => {
  assert.deepEqual(ventasTienda({ semilla: 5 }), ventasTienda({ semilla: 5 }));
  assert.notDeepEqual(ventasTienda({ semilla: 5 }), ventasTienda({ semilla: 6 }));
  assert.throws(() => crearAzar(), { code: 'SEED_REQUIRED' });
});

test('percentiles y mediana contra valores calculados a mano', () => {
  assert.equal(percentil([1, 2, 3, 4], 0.5), 2.5);
  assert.equal(percentil([10, 20, 30, 40, 50], 0.9), 46);
  const d = describir([3000, 3000, 3500, 4000, 300000]);
  assert.equal(d.mediana, 3500); assert.equal(d.media, 62700);
  assert.equal(d.colaLarga, true); assert.equal(d.atipicos, 1);
});

test('caso adverso: publicar solo el promedio de una métrica con cola larga se rechaza', () => {
  const montos = ventasTienda().map(v => v.monto);
  const d = describir(montos);
  assert.ok(d.media > 1.2 * d.mediana, 'los datos sintéticos deben tener cola larga');
  assert.throws(() => soloPromedio(montos), { code: 'METRIC_TAIL_WITHOUT_MEDIAN' });
  const m = publicarMetrica(DECL, montos);
  assert.equal(m.principal.nombre, 'mediana');
  assert.ok(m.cifras.p90 > m.cifras.mediana);
  assert.equal(soloPromedio([10, 11, 12, 13]), 11.5);
});

test('un faltante no suma cero ni baja el promedio', () => {
  assert.equal(describir([10, null, 20]).media, 15);
  assert.deepEqual(total([10, null, 20]), { suma: 30, n: 2, faltantes: 1, completo: false });
  const m = publicarMetrica(DECL, ventasTienda().map(v => v.monto));
  assert.ok(m.faltantes > 0);
  assert.throws(() => describir([1, '2']), { code: 'METRIC_VALUE_INVALID' });
});

test('una métrica sin unidad, población o período no se publica; una muestra exige intervalo', () => {
  const { unidad, ...sinUnidad } = DECL;
  assert.throws(() => publicarMetrica(sinUnidad, [1, 2, 3]), e => e.code === 'METRIC_DECLARATION_INCOMPLETE' && e.falta.includes('unidad'));
  assert.throws(() => publicarMetrica({ ...DECL, esMuestra: true }, [1, 2, 3]), { code: 'METRIC_INTERVAL_REQUIRED' });
  assert.throws(() => publicarMetrica(DECL, [null, null]), { code: 'METRIC_NO_DATA' });
});
