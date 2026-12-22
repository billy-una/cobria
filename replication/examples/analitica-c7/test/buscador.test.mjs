// Prueba. ENG-034: normalización, índice y orden declarados; evaluación con juicios fijados
// antes; mejora solo si la comparación pareada la sostiene; y los falsos positivo y negativo
// del recuperador actual medidos antes y después, sin borrarlos.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { normalizar, distancia, crearBuscador, crearBuscadorIngenuo, evaluarBuscador, compararPareado, ndcgEnK, precisionEnK, contarCitas } from '../buscador.mjs';
import { crearAsistente } from '../taller.mjs';

const leer = f => JSON.parse(fs.readFileSync(new URL(`../${f}`, import.meta.url)));
const corpus = leer('corpus-busqueda.json'), fixtures = leer('fixtures.json');

test('la normalización y el índice se declaran y se comportan como dicen', () => {
  assert.deepEqual(normalizar('Los Colibríes del río'), ['colibri', 'rio']);
  assert.equal(distancia('tukan', 'tucan'), 1);
  assert.equal(distancia('llueve', 'lleve'), 1);
  const b = crearBuscador(corpus.documentos);
  assert.equal(b.declaracion.orden, 'BM25 k1=1.2 b=0.75');
  assert.equal(b.buscar('tukan').resultados[0].id, 'g02');
  assert.equal(crearBuscador(corpus.documentos, { tolerancia: false }).buscar('tukan').estado, 'abstencion');
});

test('las métricas se calculan a mano', () => {
  assert.equal(precisionEnK(['a', 'x', 'b'], { a: 2, b: 1 }, 3), 2 / 3);
  assert.equal(ndcgEnK(['a', 'b'], { a: 2, b: 1 }, 3), 1);
  assert.ok(ndcgEnK(['b', 'a'], { a: 2, b: 1 }, 3) < 1);
  assert.throws(() => evaluarBuscador(crearBuscador(corpus.documentos), [{ id: 'x', consulta: 'a' }]), { code: 'SEARCH_JUDGMENTS_REQUIRED' });
});

test('caso adverso: BM25 sube el promedio, pero la comparación pareada no sostiene una mejora', () => {
  const antes = evaluarBuscador(crearBuscadorIngenuo(corpus.documentos), corpus.consultas);
  const despues = evaluarBuscador(crearBuscador(corpus.documentos), corpus.consultas);
  assert.deepEqual([+antes.ndcg.toFixed(3), +despues.ndcg.toFixed(3)], [0.786, 0.847]);
  const c = compararPareado(antes, despues);
  assert.deepEqual([c.mejoran, c.empeoran, c.iguales, c.p, c.declararMejora], [2, 1, 5, 0.75, false]);
  // La consulta que empeora: la tolerancia confunde «llueve» con «lleve».
  const b4 = despues.porConsulta.find(x => x.id === 'b4');
  assert.deepEqual(b4.ids, ['g02', 'g04']);
});

test('los falsos positivo y negativo actuales se miden antes y después, sin borrarlos', async () => {
  assert.ok(fixtures.queries.some(q => q.id === 'q9') && fixtures.queries.some(q => q.id === 'q10'), 'los casos difíciles siguen en los datos');
  const contexto = { actorId: 'evaluador', finalidad: 'aprendizaje-c7', permisos: ['observaciones:leer'], ambitos: ['reserva-sur'] };
  const asistente = crearAsistente({ repositorio: { listar: async a => structuredClone(fixtures.retrievalDocuments.filter(d => d.ambito === a)) }, umbral: 0.5 });
  const antesCitas = new Map();
  for (const q of fixtures.queries) antesCitas.set(q.id, (await asistente({ consulta: q.query, ambito: 'reserva-sur' }, contexto)).citas.map(c => c.id));
  const antes = contarCitas(q => antesCitas.get(fixtures.queries.find(x => x.query === q).id), fixtures.queries);
  const evidencia = crearBuscador(fixtures.retrievalDocuments, { exigirCadaTermino: true, campos: d => `especie ${d.especie} cantidad ${d.cantidad}` });
  const despues = contarCitas(q => evidencia.buscar(q).resultados.map(r => r.id), fixtures.queries);
  assert.deepEqual([antes.tp, antes.fp, antes.fn], [6, 1, 1]);
  assert.deepEqual(antes.fallos.map(f => f.id), ['q9', 'q10']);
  assert.deepEqual([despues.tp, despues.fp, despues.fn], [6, 0, 1]);
  assert.deepEqual(despues.fallos, [{ id: 'q10', consulta: 'ave pequeña que poliniza', falsosPositivos: [], falsosNegativos: ['guia-colibri'] }]);
  assert.deepEqual(evidencia.buscar('colibri enfermo').sinEvidencia, ['enfermo']);
});
