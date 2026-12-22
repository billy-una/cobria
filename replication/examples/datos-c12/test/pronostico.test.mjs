// Prueba. ENG-025: un modelo que no supera la línea base ingenua se rechaza; la validación
// es en el tiempo; el pronóstico lleva intervalo y pedir fuera del horizonte falla; el
// error real se registra cuando llega el dato.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ingenuo, estacional, mediaGlobal, regresion, validarEnElTiempo, compararConBase, pronosticar, crearBitacoraPronostico } from '../pronostico.mjs';
import { visitasDiarias } from '../datos.mjs';

const serie = visitasDiarias({ dias: 84, tendencia: 0.15 });

test('la regresión recupera la forma de los datos sintéticos', () => {
  const { coeficientes } = regresion.ajustar(serie);
  assert.ok(coeficientes.tendencia > 0, 'la serie crece');
  assert.ok(coeficientes.finDeSemana > 12 && coeficientes.finDeSemana < 28, `fin de semana: ${coeficientes.finDeSemana}`);
  // Datos exactos: 2·día entre semana y 2·día + 8 el fin de semana.
  const exacta = regresion.ajustar([{ dia: 1, personas: 2 }, { dia: 2, personas: 4 }, { dia: 3, personas: 6 }, { dia: 6, personas: 20 }, { dia: 7, personas: 22 }]);
  assert.ok(Math.abs(exacta.predecir(4) - 8) < 1e-9);
});

test('caso adverso: un modelo que no supera la línea base estacional se rechaza', () => {
  assert.throws(() => compararConBase(serie, mediaGlobal), e => e.code === 'FORECAST_NOT_BETTER_THAN_BASELINE' && e.mae > e.maeBase);
  // El ingenuo puro es peor todavía: copia el viernes al sábado.
  assert.ok(validarEnElTiempo(serie, ingenuo).mae > validarEnElTiempo(serie, estacional).mae);
  const r = compararConBase(serie, regresion);
  assert.ok(r.mejora > 0.1, `mejora: ${r.mejora}`);
});

test('la validación usa solo el pasado: cada origen entrena con los días anteriores', () => {
  const vistos = [];
  const espia = { nombre: 'espia', ajustar: s => { vistos.push(s.at(-1).dia); return { predecir: () => 0 }; } };
  validarEnElTiempo(serie, espia, { inicio: 28, horizonte: 7 });
  assert.deepEqual(vistos, [28, 35, 42, 49, 56, 63, 70, 77]);
  assert.throws(() => validarEnElTiempo(serie.slice(0, 30), regresion), { code: 'FORECAST_SERIES_TOO_SHORT' });
});

test('el pronóstico lleva intervalo y se niega a extrapolar fuera del horizonte validado', () => {
  const [lunes] = pronosticar(serie, regresion, { dias: [85] });
  assert.ok(lunes.inferior < lunes.valor && lunes.valor < lunes.superior);
  assert.throws(() => pronosticar(serie, regresion, { dias: [92] }), e => e.code === 'FORECAST_OUT_OF_RANGE' && e.fuera[0] === 92);
  assert.throws(() => pronosticar(serie, regresion, { dias: [80] }), { code: 'FORECAST_OUT_OF_RANGE' });
});

test('cuando llega el dato real se registra el error y la cobertura', () => {
  const futuro = visitasDiarias({ dias: 91, tendencia: 0.15 }).slice(84);
  const b = crearBitacoraPronostico();
  b.registrar(pronosticar(serie, regresion, { dias: futuro.map(o => o.dia) }));
  for (const o of futuro) b.llegaDato(o.dia, o.personas);
  const r = b.resumen();
  assert.equal(r.conDato, 7);
  assert.ok(r.mae > 0 && r.cobertura > 0);
  assert.throws(() => b.llegaDato(120, 30), { code: 'FORECAST_NOT_REGISTERED' });
});
