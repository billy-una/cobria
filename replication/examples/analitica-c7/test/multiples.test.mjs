// Prueba. Comparaciones múltiples: familia declarada antes de los datos, completa y sin
// extras; BH, Bonferroni y Holm lado a lado; simulación con semilla que muestra la tasa media
// de falsos descubrimientos con y sin corrección.
import test from 'node:test';
import assert from 'node:assert/strict';
import { declararFamilia, controlarFDR, compararCorrecciones, mulberry32, cdfNormal,
  pValorDosProporciones, simularSegmentos } from '../multiples.mjs';

const codigo = code => e => e.code === code;
const ids = ['tienda-norte', 'tienda-sur', 'visita-aves', 'visita-nocturna', 'visita-rio',
  'mapa-impreso', 'cafe-mirador', 'binoculares', 'guia-flora', 'postales'];
const pValores = { 'tienda-norte': 0.001, 'tienda-sur': 0.0052, 'visita-aves': 0.039, 'visita-nocturna': 0.041,
  'visita-rio': 0.042, 'mapa-impreso': 0.06, 'cafe-mirador': 0.074, binoculares: 0.205, 'guia-flora': 0.212, postales: 0.216 };
const familia = declararFamilia({ id: 'reserva-sur-segmentos-2026', hipotesis: ids, q: 0.05, registradaEn: '2026-03-01T00:00:00.000Z' });
const desde = { datosDesde: '2026-03-02T00:00:00.000Z' };

test('la familia queda congelada y valida q y repetidas', () => {
  assert.ok(Object.isFrozen(familia) && Object.isFrozen(familia.hipotesis));
  assert.throws(() => { familia.hipotesis.push('otra'); }, TypeError);
  for (const q of [0, 1, -0.1, NaN, '0.05']) assert.throws(() => declararFamilia({ id: 'f', hipotesis: ['a'], q, registradaEn: '2026-03-01T00:00:00.000Z' }), codigo('FAMILY_Q_INVALID'));
  assert.throws(() => declararFamilia({ id: 'f', hipotesis: ['a', 'b', 'a'], q: 0.1, registradaEn: '2026-03-01T00:00:00.000Z' }), e => e.code === 'FAMILY_DUPLICATED' && e.repetidas[0] === 'a');
  assert.throws(() => declararFamilia({ id: 'f', hipotesis: ['a'], q: 0.1, registradaEn: '2026-02-31T00:00:00.000Z' }), codigo('TIME_INVALID'));
});

test('BH toma el mayor k con p(k) <= k·q/m', () => {
  const r = controlarFDR(familia, pValores, desde);
  assert.deepEqual(r.descubrimientos, ['tienda-norte', 'tienda-sur']);
  assert.equal(r.m, 10); assert.equal(r.q, 0.05); assert.ok(Math.abs(r.umbral - 0.01) < 1e-12);
  // Un p tardío por debajo de su umbral arrastra a los anteriores (paso hacia arriba).
  const f = declararFamilia({ id: 'g', hipotesis: ['a', 'b', 'c'], q: 0.1, registradaEn: '2026-03-01T00:00:00.000Z' });
  assert.deepEqual(controlarFDR(f, { a: 0.09, b: 0.08, c: 0.07 }, desde).descubrimientos, ['c', 'b', 'a']);
  assert.deepEqual(controlarFDR(f, { a: 0.5, b: 0.6, c: 0.9 }, desde), { descubrimientos: [], umbral: 0, m: 3, q: 0.1 });
});

test('sin corrección, Bonferroni, Holm y BH lado a lado', () => {
  const c = compararCorrecciones(familia, pValores, { alfa: 0.05 });
  assert.deepEqual(c.sinCorreccion, ['tienda-norte', 'tienda-sur', 'visita-aves', 'visita-nocturna', 'visita-rio']);
  assert.deepEqual(c.bonferroni, ['tienda-norte']);
  assert.deepEqual(c.holm, ['tienda-norte', 'tienda-sur']); // 0,0052 <= 0,05/9
  assert.deepEqual(c.benjaminiHochberg, ['tienda-norte', 'tienda-sur']);
  assert.throws(() => compararCorrecciones(familia, pValores, { alfa: 1 }), codigo('ALPHA_INVALID'));
});

test('entregar parte de la familia o hipótesis extra falla', () => {
  const parcial = { ...pValores }; delete parcial['visita-rio']; delete parcial.postales;
  assert.throws(() => controlarFDR(familia, parcial, desde), e => e.code === 'FAMILY_INCOMPLETE' && e.faltantes.join() === 'visita-rio,postales');
  assert.throws(() => compararCorrecciones(familia, parcial), codigo('FAMILY_INCOMPLETE'));
  assert.throws(() => controlarFDR(familia, { ...pValores, 'kiosco-oculto': 0.0001 }, desde), e => e.code === 'FAMILY_UNKNOWN_HYPOTHESIS' && e.desconocidas[0] === 'kiosco-oculto');
});

test('p NaN, negativo o mayor que 1 falla', () => {
  for (const p of [NaN, -0.01, 1.01, '0.2', undefined])
    assert.throws(() => controlarFDR(familia, { ...pValores, postales: p }, desde), codigo('P_VALUE_INVALID'));
});

test('una familia registrada después de ver los datos falla', () => {
  assert.throws(() => controlarFDR(familia, pValores, { datosDesde: '2026-02-28T23:59:59.999Z' }), codigo('FAMILY_NOT_PREREGISTERED'));
  assert.throws(() => controlarFDR(familia, pValores, {}), codigo('TIME_INVALID'));
  assert.doesNotThrow(() => controlarFDR(familia, pValores, { datosDesde: familia.registradaEn }));
});

test('mulberry32 es determinista, la CDF normal y la prueba z son coherentes', () => {
  const a = mulberry32(7), b = mulberry32(7);
  const xs = Array.from({ length: 5 }, a);
  assert.deepEqual(xs, Array.from({ length: 5 }, b)); assert.ok(xs.every(x => x >= 0 && x < 1));
  assert.ok(Math.abs(cdfNormal(1.96) - 0.975) < 1e-4); assert.ok(Math.abs(cdfNormal(0) - 0.5) < 1e-7);
  assert.ok(Math.abs(cdfNormal(-1) + cdfNormal(1) - 1) < 1e-12);
  assert.ok(Math.abs(pValorDosProporciones({ exitosA: 40, nA: 400, exitosB: 40, nB: 400 }) - 1) < 1e-6); // error declarado de la aproximación
  assert.equal(pValorDosProporciones({ exitosA: 0, nA: 10, exitosB: 0, nB: 10 }), 1);
  assert.ok(pValorDosProporciones({ exitosA: 40, nA: 400, exitosB: 80, nB: 400 }) < 0.001);
  assert.throws(() => pValorDosProporciones({ exitosA: 5, nA: 4, exitosB: 1, nB: 4 }), codigo('COUNTS_INVALID'));
  assert.throws(() => mulberry32(1.5), codigo('SEED_INVALID'));
});

test('40 segmentos, 5 con efecto, 200 réplicas: BH controla la FDR; sin corrección aparecen falsos', () => {
  const q = 0.10, margen = 0.05; // margen declarado para el error de Monte Carlo
  const r = simularSegmentos({ semilla: 20261218, segmentos: 40, conEfecto: 5, replicas: 200, q, alfa: 0.05 });
  assert.ok(r.fdrMedioBH <= q + margen, `FDR media BH ${r.fdrMedioBH}`);
  assert.ok(r.replicasConFalsoSinCorreccion > 100, `réplicas con falso sin corrección ${r.replicasConFalsoSinCorreccion}`);
  assert.ok(r.fdrMedioSinCorreccion > r.fdrMedioBH);
  assert.ok(r.potenciaMediaBH > 0.2, `potencia ${r.potenciaMediaBH}`);
  assert.deepEqual(simularSegmentos({ semilla: 20261218, replicas: 5 }), simularSegmentos({ semilla: 20261218, replicas: 5 }));
  assert.throws(() => simularSegmentos({ semilla: 1, conEfecto: 41 }), codigo('SIMULATION_INVALID'));
});
