// Prueba. ENG-036, decidir bajo incertidumbre: costos y distribución declarados,
// simulación con semilla y escenarios comunes contra la regla actual, y una política que
// no la supera se rechaza.
import test from 'node:test';
import assert from 'node:assert/strict';
import { declararPolitica, compararConRegla, adoptar, sobreventa, escenarioLlegadas, costoEsperadoSobreventa, pedido, escenarioDemanda, cantidadCritica } from '../politica.mjs';

const visita = { cupos: 12, precio: 15000, compensacion: 60000, probabilidadLlegar: 0.88, fuente: 'supuesto del taller' };

test('una política declara costos y distribución con fuente', () => {
  assert.throws(() => declararPolitica({ nombre: 'x', costos: {}, distribucion: { tipo: 'binomial', fuente: 'f', supuesto: true }, decidir: () => 1, costo: () => 0 }), { code: 'POLICY_COSTS_REQUIRED' });
  assert.throws(() => sobreventa({ ...visita, limite: 13, fuente: undefined }), { code: 'POLICY_DISTRIBUTION_REQUIRED' });
  assert.throws(() => compararConRegla(sobreventa({ ...visita, limite: 13 }), sobreventa({ ...visita, limite: 12 }), escenarioLlegadas(20, 0.88), {}), { code: 'SEED_REQUIRED' });
});

test('la simulación coincide con el valor esperado exacto', () => {
  const c = compararConRegla(sobreventa({ ...visita, limite: 13 }), sobreventa({ ...visita, limite: 12 }), escenarioLlegadas(20, 0.88), { semilla: 21, escenarios: 20000 });
  for (const [sim, L] of [[c.costoMedioNueva, 13], [c.costoMedioActual, 12]]) {
    const exacto = costoEsperadoSobreventa({ ...visita, limite: L });
    assert.ok(Math.abs(sim - exacto) / exacto < 0.03, `${L}: ${sim} frente a ${exacto}`);
  }
});

test('caso adverso: sobrevender con una compensación cara no supera a la regla actual y se rechaza', () => {
  for (const limite of [13, 14, 16]) {
    const c = compararConRegla(sobreventa({ ...visita, limite }), sobreventa({ ...visita, limite: 12 }), escenarioLlegadas(20, 0.88), { semilla: 21 });
    assert.equal(c.adoptar, false, `aceptar ${limite}`);
    assert.throws(() => adoptar(c), { code: 'POLICY_NOT_BETTER_THAN_CURRENT' });
  }
  assert.deepEqual([12, 13, 14].map(L => Math.round(costoEsperadoSobreventa({ ...visita, limite: L }))), [21600, 22634, 44166]);
});

test('con más ausencias y un vale barato, sobrevender sí conviene', () => {
  const otra = { ...visita, compensacion: 20000, probabilidadLlegar: 0.8 };
  const exactos = [12, 13, 14, 15, 16].map(L => Math.round(costoEsperadoSobreventa({ ...otra, limite: L })));
  assert.equal(exactos.indexOf(Math.min(...exactos)) + 12, 14);
  const c = compararConRegla(sobreventa({ ...otra, limite: 14 }), sobreventa({ ...otra, limite: 12 }), escenarioLlegadas(20, 0.8), { semilla: 21 });
  assert.equal(adoptar(c), 'aceptar-14');
  assert.ok(c.intervalo[1] < 0);
});

test('reposición: la cantidad crítica sale de los costos y supera a «pedir lo de siempre»', () => {
  const capas = { costoSobrante: 2000, costoFaltante: 6000, demandaMedia: 20, fuente: 'supuesto del taller' };
  assert.deepEqual(cantidadCritica(capas), { cantidad: 23, fraccionCritica: 0.75 });
  const c = compararConRegla(pedido({ ...capas, cantidad: 23 }), pedido({ ...capas, cantidad: 20 }), escenarioDemanda(20), { semilla: 5 });
  assert.equal(adoptar(c), 'pedir-23');
  const mismo = compararConRegla(pedido({ ...capas, cantidad: 23 }), pedido({ ...capas, cantidad: 20 }), escenarioDemanda(20), { semilla: 5 });
  assert.equal(mismo.diferencia, c.diferencia, 'la misma semilla repite la simulación');
});
