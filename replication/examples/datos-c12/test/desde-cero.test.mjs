// Prueba. Algoritmos desde cero (manual 54): cada uno con datos cuya respuesta se conoce.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ajustarRecta, r2, descensoDeGradiente } from '../desde-cero/regresion.mjs';
import { clasificar as vecino, estandarizar } from '../desde-cero/vecinos.mjs';
import { entrenar, clasificar as bayes, puntuar, palabras } from '../desde-cero/bayes.mjs';
import { kmedias } from '../desde-cero/kmedias.mjs';
import { entropia, construir, predecir } from '../desde-cero/arbol.mjs';
import { crearAzar } from '../azar.mjs';

test('regresión: la fórmula y el descenso de gradiente encuentran y = 1 + 2x', () => {
  const xs = [0, 1, 2, 3, 4, 5], ys = xs.map(x => 1 + 2 * x);
  assert.deepEqual(ajustarRecta(xs, ys), { a: 1, b: 2 });
  assert.equal(r2(xs, ys, { a: 1, b: 2 }), 1);
  const g = descensoDeGradiente(xs, ys);
  assert.ok(Math.abs(g.a - 1) < 1e-3 && Math.abs(g.b - 2) < 1e-3, `${g.a}, ${g.b}`);
  assert.ok(g.historia.every((e, i) => i === 0 || e < g.historia[i - 1]), 'el error baja en cada tramo');
  assert.throws(() => ajustarRecta([3, 3], [1, 2]), { code: 'SCRATCH_NO_VARIANCE' });
});

test('vecinos: votan los k más cercanos y la escala cambia la respuesta', () => {
  // Aves: [ala en cm, peso en gramos].
  const aves = [
    { x: [10, 900], clase: 'colibrí grande' }, { x: [11, 950], clase: 'colibrí grande' },
    { x: [30, 1000], clase: 'tucán' }, { x: [31, 980], clase: 'tucán' }, { x: [29, 1020], clase: 'tucán' },
  ];
  assert.equal(vecino(aves, [11, 1000], 1), 'tucán', 'sin escalar, el peso decide solo');
  const e = estandarizar(aves);
  assert.equal(vecino(e.conocidos, e.aplicar([11, 1000]), 1), 'colibrí grande');
  assert.equal(vecino(e.conocidos, e.aplicar([30, 990]), 3), 'tucán');
});

test('Bayes ingenuo: aprende de pocos comentarios y no se anula con una palabra nueva', () => {
  const m = entrenar([
    { texto: 'El sendero estaba sucio y el guía llegó tarde', clase: 'queja' },
    { texto: 'Baños sucios, nadie atendió', clase: 'queja' },
    { texto: 'Precioso sendero, el guía sabía muchísimo', clase: 'elogio' },
    { texto: 'Vimos tucanes, una visita preciosa', clase: 'elogio' },
  ]);
  assert.deepEqual(palabras('Llegó TARDE, sí'), ['llego', 'tarde', 'si']);
  assert.equal(bayes(m, 'muy sucio y tarde'), 'queja');
  assert.equal(bayes(m, 'visita preciosa con tucanes'), 'elogio');
  const p = puntuar(m, 'murciélagos');
  assert.ok(Number.isFinite(p.queja) && Number.isFinite(p.elogio), 'el suavizado evita log(0)');
});

test('k-medias: encuentra tres grupos separados y la inercia nunca sube', () => {
  const azar = crearAzar(5), centrosReales = [[0, 0], [10, 0], [5, 9]];
  const puntos = centrosReales.flatMap(([cx, cy]) => Array.from({ length: 40 }, () => [azar.normal(cx, 0.8), azar.normal(cy, 0.8)]));
  const r = kmedias(puntos, 3, { semilla: 3 });
  for (const real of centrosReales) assert.ok(r.centros.some(c => Math.hypot(c[0] - real[0], c[1] - real[1]) < 0.5), `centro cerca de ${real}`);
  assert.ok(r.inercias.every((x, i) => i === 0 || x <= r.inercias[i - 1] + 1e-9));
  assert.deepEqual(kmedias(puntos, 3, { semilla: 3 }).asignacion, r.asignacion, 'la misma semilla, el mismo resultado');
});

test('árbol: la entropía se calcula a mano y la profundidad limita lo que aprende', () => {
  assert.equal(entropia(['a', 'a']), 0);
  assert.equal(entropia(['a', 'b']), 1);
  assert.equal(entropia(['a', 'b', 'c', 'd']), 2);
  // ¿Cancela? Depende de dos cosas a la vez: sin depósito Y con mucha anticipación.
  const filas = [];
  for (const anticipacion of [5, 10, 60, 90]) for (const deposito of [0, 1]) filas.push({ x: [anticipacion, deposito], clase: anticipacion >= 60 && deposito === 0 ? 'cancela' : 'llega' });
  const acierto = arbol => filas.filter(f => predecir(arbol, f.x) === f.clase).length / filas.length;
  assert.equal(acierto(construir(filas, { profundidad: 2 })), 1);
  assert.equal(acierto(construir(filas, { profundidad: 1 })), 0.75);
  assert.equal(predecir(construir(filas), [120, 0]), 'cancela');
});
