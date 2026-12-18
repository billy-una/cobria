// Prueba. ENG-022: el costo por cliente sale de precios con fuente, se compara con un tope,
// marca los supuestos y se corrige con la medición.
import test from 'node:test';
import assert from 'node:assert/strict';
import { declararPrecios, costoPorPlan, alertas, compararConMedicion, conDefecto } from '../costo.mjs';

const codigo = code => e => e.code === code;
const lista = declararPrecios({ moneda: 'USD', precios: {
  lecturas: { centimosPorMillon: 6, unidad: 'lectura', fuente: 'página de precios del proveedor', fecha: '2026-12-01', supuesto: false },
  escrituras: { centimosPorMillon: 18, unidad: 'escritura', fuente: 'página de precios del proveedor', fecha: '2026-12-01', supuesto: false },
  almacenamientoGbMes: { centimosPorMillon: 18_000_000, unidad: 'GB-mes', fuente: 'estimación del equipo', fecha: '2026-12-01', supuesto: true },
} });
const consumoBasico = { lecturas: 300_000, escrituras: 40_000, almacenamientoGbMes: 0.5 };
const planes = { basico: { precioCentimos: 1500, topeCentimosPorCliente: 300, consumoPorCliente: consumoBasico } };

test('el costo por cliente se calcula y marca sus supuestos', () => {
  const [r] = costoPorPlan(lista, planes);
  // 300 000 × 6/1e6 = 1,8 → 2; 40 000 × 18/1e6 = 0,72 → 1; 0,5 × 18 = 9.
  assert.equal(r.costoPorCliente, 12);
  assert.equal(r.margenPorCliente, 1488);
  assert.deepEqual(r.supuestos, ['almacenamientoGbMes']);
  assert.equal(r.estado, 'estimado-con-supuestos');
  assert.deepEqual(alertas([r]), []);
});

test('caso adverso: un bucle de reintentos dispara el costo sobre el tope', () => {
  const roto = conDefecto(consumoBasico, { recurso: 'escrituras', factor: 1000, causa: 'Listener que reescribe el documento en cada cambio' });
  const [r] = costoPorPlan(lista, { basico: { ...planes.basico, consumoPorCliente: roto } });
  assert.equal(r.superaTope, true);
  const [a] = alertas([r]);
  assert.deepEqual([a.code, a.plan, a.conSupuestos], ['COST_OVER_CAP', 'basico', true]);
  assert.throws(() => conDefecto(consumoBasico, { recurso: 'escrituras', factor: 2 }), codigo('COST_DEFECT_CAUSE_REQUIRED'));
});

test('el modelo se corrige con la medición', () => {
  const desvios = compararConMedicion(consumoBasico, { lecturas: 310_000, escrituras: 90_000 });
  assert.deepEqual(desvios.map(d => d.recurso).sort(), ['almacenamientoGbMes', 'escrituras']);
  assert.equal(desvios.find(d => d.recurso === 'almacenamientoGbMes').motivo, 'sin-medicion');
});

test('un precio sin fuente o sin decir si es supuesto se rechaza', () => {
  assert.throws(() => declararPrecios({ moneda: 'USD', precios: { x: { centimosPorMillon: 1, unidad: 'u', fecha: '2026-12-01', supuesto: false } } }), codigo('COST_PRICE_UNSOURCED'));
  assert.throws(() => declararPrecios({ moneda: 'USD', precios: { x: { centimosPorMillon: 1, unidad: 'u', fuente: 'f', fecha: 'f' } } }), codigo('COST_PRICE_UNSOURCED'));
  assert.throws(() => costoPorPlan(lista, { p: { consumoPorCliente: {} } }), codigo('COST_CAP_REQUIRED'));
  assert.throws(() => costoPorPlan(lista, { p: { topeCentimosPorCliente: 1, consumoPorCliente: { gpu: 1 } } }), codigo('COST_RESOURCE_UNKNOWN'));
});
