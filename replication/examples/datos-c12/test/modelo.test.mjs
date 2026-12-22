// Prueba. ENG-026: regla simple como línea base, prueba apartada que se abre una sola vez,
// preparación ajustada solo con entrenamiento, validación cruzada, adopción solo si supera
// a la base, umbral que cambia con los costos y calidad por grupo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { particionar, ajustarPreparacion, reglaSimple, logistica, perdidaLog, validacionCruzada, elegirModelo, elegirUmbral, calidadPorGrupo } from '../modelo.mjs';
import { reservasSinteticas } from '../datos.mjs';

const datos = reservasSinteticas();

test('caso adverso: usar la partición de prueba dos veces falla', () => {
  const p = particionar(datos);
  assert.equal(p.entrenamiento.length, 960);
  assert.ok(p.entrenamiento.every(f => f.fecha < p.corte), 'la prueba es lo más reciente');
  assert.throws(() => p.prueba.abrir(), { code: 'MODEL_TEST_REASON_REQUIRED' });
  assert.equal(p.prueba.abrir('evaluación final').length, 240);
  assert.throws(() => p.prueba.abrir('una mirada más'), { code: 'MODEL_TEST_REUSED' });
});

test('la preparación se aprende solo con entrenamiento y trata faltantes y categorías nuevas', () => {
  const { entrenamiento } = particionar(datos);
  const prep = ajustarPreparacion(entrenamiento);
  // La mediana de faltantes sale del entrenamiento: cambiar la prueba no la mueve.
  assert.equal(ajustarPreparacion(entrenamiento).mediana.anticipacion, prep.mediana.anticipacion);
  const conFaltante = prep.transformar({ anticipacion: null, personas: 2, deposito: true, canal: 'web' });
  assert.equal(conFaltante[prep.nombres.indexOf('faltaAnticipacion')], 1);
  assert.equal(conFaltante[0], (prep.mediana.anticipacion - prep.media.anticipacion) / prep.desviacion.anticipacion);
  const nueva = { anticipacion: 10, personas: 2, deposito: false, canal: 'kiosco' };
  assert.equal(prep.categoriaNueva(nueva), true);
  assert.deepEqual(prep.transformar(nueva).slice(-prep.canales.length), prep.canales.map(() => 0));
});

test('el modelo se elige con validación cruzada y se adopta solo si supera a la regla simple', () => {
  const { entrenamiento } = particionar(datos);
  const r = elegirModelo(entrenamiento, [logistica(), logistica({ l2: 1 })]);
  assert.equal(r.elegido.nombre, 'logistica(l2=0.01)');
  assert.ok(r.resultados[0].perdida < r.lineaBase.perdida);
  // Un «modelo» que siempre dice 50 % no supera a la regla simple y se rechaza.
  const moneda = { nombre: 'moneda', ajustar: () => ({ probabilidad: () => 0.5 }) };
  assert.throws(() => elegirModelo(entrenamiento, [moneda]), { code: 'MODEL_NOT_BETTER_THAN_BASELINE' });
  assert.equal(validacionCruzada(entrenamiento, reglaSimple).perdidas.length, 5);
});

test('el modelo aprende la dirección de cada señal', () => {
  const { pesos } = logistica().ajustar(particionar(datos).entrenamiento);
  assert.ok(pesos.deposito < 0, 'el depósito baja la cancelación');
  assert.ok(pesos.anticipacion > 0, 'reservar con mucha anticipación la sube');
  assert.ok(pesos['canal=agencia'] > pesos['canal=web']);
});

test('el umbral cambia cuando cambian los costos', () => {
  const p = particionar(datos);
  const modelo = logistica().ajustar(p.entrenamiento);
  const prueba = p.prueba.abrir('evaluación final');
  const probs = prueba.map(modelo.probabilidad), y = prueba.map(f => f.cancela);
  const iguales = elegirUmbral(probs, y, { costoFalsoPositivo: 1, costoFalsoNegativo: 1 });
  const caroPerder = elegirUmbral(probs, y, { costoFalsoPositivo: 1, costoFalsoNegativo: 5 });
  assert.ok(caroPerder.umbral < iguales.umbral, `${caroPerder.umbral} < ${iguales.umbral}`);
  assert.ok(caroPerder.vp > iguales.vp);
  assert.throws(() => elegirUmbral(probs, y, {}), { code: 'MODEL_COSTS_REQUIRED' });
  assert.ok(perdidaLog(modelo, prueba) < perdidaLog(reglaSimple.ajustar(p.entrenamiento), prueba));
});

test('la calidad se publica por grupo y se señala el grupo que queda atrás', () => {
  const p = particionar(datos);
  const modelo = logistica().ajustar(p.entrenamiento);
  const prueba = p.prueba.abrir('evaluación final');
  const probs = prueba.map(modelo.probabilidad);
  const r = calidadPorGrupo(probs, prueba, { umbral: 0.3 });
  assert.deepEqual(Object.keys(r.grupos), ['agencia', 'telefono', 'web']);
  assert.equal(Object.values(r.grupos).reduce((s, g) => s + g.n, 0), 240);
  const estricta = calidadPorGrupo(probs, prueba, { umbral: 0.3, tolerancia: 0.05 });
  assert.ok(estricta.senalados.includes('telefono'));
});
