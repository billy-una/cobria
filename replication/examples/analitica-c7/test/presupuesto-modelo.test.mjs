// Prueba. ENG-035: versión fijada, conjunto propio, costo y latencia con tope, conformidad
// repetida al cambiar de proveedor, juez validado contra personas y búsqueda aproximada
// medida contra la exacta. Ningún modelo real: dobles de prueba deterministas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { declararFuncion, costoSolicitud, revisarPresupuesto, crearModeloSimulado, pruebaDeConformidad, cambiarModelo, validarJuez, coseno, buscarExacto, crearIndiceAproximado } from '../presupuesto-modelo.mjs';

const evidencia = [{ id: 'g05', texto: 'El sendero del río se cierra con lluvia fuerte.' }, { id: 'g07', texto: 'Puede cancelar una reserva hasta veinticuatro horas antes.' }];
const conjunto = [
  { id: 'c1', pregunta: 'cuándo se cierra el sendero', evidencia },
  { id: 'c2', pregunta: 'puedo cancelar mi reserva', evidencia },
  { id: 'c3', pregunta: 'hay jaguares', evidencia, debeAbstenerse: true },
  { id: 'c4', pregunta: 'sendero con lluvia', evidencia },
  { id: 'c5', pregunta: 'precio del parqueo', evidencia, debeAbstenerse: true },
];
const base = { nombre: 'responder-preguntas-de-visitantes', modelo: 'proveedor-a@2026-11-01', tokenizador: 'tok-a@3', conjuntoDePrueba: conjunto,
  precios: { entradaPorMillon: 3, salidaPorMillon: 15, factorCache: 0.1, fuente: 'supuesto del taller', fecha: '2026-12-22', supuesto: true },
  topeCostoPorSolicitud: 0.01, topeLatenciaP95Ms: 3000 };

test('la función fija versión, trae su conjunto y declara precios con fuente', () => {
  assert.throws(() => declararFuncion({ ...base, modelo: 'proveedor-a@latest' }), { code: 'LLM_VERSION_NOT_PINNED' });
  assert.throws(() => declararFuncion({ ...base, tokenizador: 'tok-a' }), { code: 'LLM_VERSION_NOT_PINNED' });
  assert.throws(() => declararFuncion({ ...base, conjuntoDePrueba: conjunto.slice(0, 2) }), { code: 'LLM_TEST_SET_REQUIRED' });
  assert.throws(() => declararFuncion({ ...base, precios: { entradaPorMillon: 3, salidaPorMillon: 15 } }), { code: 'LLM_PRICE_UNSOURCED' });
  assert.equal(declararFuncion(base).modelo, 'proveedor-a@2026-11-01');
});

test('costo con caché de prefijo y presupuesto con p95', () => {
  // 2000 de entrada (1500 en caché) y 300 de salida: (500·3 + 1500·0,3 + 300·15) / 1e6.
  assert.equal(+costoSolicitud({ tokensEntrada: 2000, tokensSalida: 300, tokensEnCache: 1500 }, base.precios).toFixed(6), 0.00645);
  assert.equal(+costoSolicitud({ tokensEntrada: 2000, tokensSalida: 300 }, base.precios).toFixed(6), 0.0105);
  const f = declararFuncion(base);
  const registros = Array.from({ length: 20 }, (_, i) => ({ tokensEntrada: 2000, tokensSalida: 300, tokensEnCache: 1500, latenciaMs: 800 + i * 50, primerTokenMs: 200 + i * 10 }));
  const ok = revisarPresupuesto(f, registros);
  assert.deepEqual([ok.latenciaP95, ok.primerTokenP95, ok.dentro], [1700, 380, true]);
  const sinCache = revisarPresupuesto(f, registros.map(r => ({ ...r, tokensEnCache: 0, latenciaMs: r.latenciaMs * 2 })));
  assert.deepEqual(sinCache.alertas, ['costo-p95-sobre-tope', 'latencia-p95-sobre-tope']);
});

test('caso adverso: el proveedor nuevo inventa citas y el cambio se rechaza', async () => {
  const f = declararFuncion(base);
  const actual = await pruebaDeConformidad(crearModeloSimulado({ nombre: 'A' }), conjunto);
  assert.equal(actual.conforme, true);
  const nuevo = crearModeloSimulado({ nombre: 'B', inventaCita: 0.3, semilla: 4 });
  await assert.rejects(cambiarModelo(f, nuevo, { version: 'proveedor-b@2026-12-01' }), err => {
    assert.equal(err.code, 'LLM_CONFORMANCE_FAILED');
    assert.ok(err.resultado.porCaso.some(c => c.fallos.includes('cita-fuera-de-evidencia')));
    assert.ok(err.resultado.tasa < 1 && err.resultado.tasa > 0, 'la variación entre ejecuciones se ve en la tasa');
    return true;
  });
  const bueno = await cambiarModelo(f, crearModeloSimulado({ nombre: 'C' }), { version: 'proveedor-c@2026-12-01' });
  assert.equal(bueno.modelo, 'proveedor-c@2026-12-01');
  const formato = await pruebaDeConformidad(crearModeloSimulado({ nombre: 'D', rompeFormato: 0.5, semilla: 2 }), conjunto);
  assert.ok(formato.porCaso.some(c => c.fallos.includes('formato')));
});

test('un juez automático se valida contra personas antes de usarse', () => {
  const ids = Array.from({ length: 20 }, (_, i) => `r${i}`);
  const humanos = { origen: 'ejercicio', juicios: Object.fromEntries(ids.map((id, i) => [id, i % 2 ? 'buena' : 'mala'])) };
  const coincide = Object.fromEntries(ids.map((id, i) => [id, i === 3 ? 'mala' : humanos.juicios[id]]));
  const siempreBuena = Object.fromEntries(ids.map(id => [id, 'buena']));
  const v = validarJuez(coincide, humanos);
  assert.deepEqual([v.acuerdo, +v.kappa.toFixed(2), v.usable, v.soloEjercicio], [0.95, 0.9, true, true]);
  const malo = validarJuez(siempreBuena, humanos);
  assert.deepEqual([malo.acuerdo, malo.kappa, malo.usable], [0.5, 0, false]);
  assert.throws(() => validarJuez(coincide, { juicios: humanos.juicios }), { code: 'LLM_HUMAN_ORIGIN_REQUIRED' });
});

test('la búsqueda aproximada revisa menos y su recall se mide contra la exacta', () => {
  let s = 9; const azar = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648 - 0.5; };
  const vectores = Array.from({ length: 400 }, () => Array.from({ length: 16 }, azar));
  assert.equal(+coseno([1, 0], [0, 1]).toFixed(6), 0);
  assert.equal(coseno([1, 2], [2, 4]), 1);
  const indice = crearIndiceAproximado(vectores, { planos: 6 });
  let encontrados = 0, revisados = 0;
  for (let q = 0; q < 30; q++) {
    const consulta = vectores[q].map(x => x + azar() * 0.1);
    const exacto = buscarExacto(vectores, consulta, 5), aprox = indice.buscar(consulta, 5);
    encontrados += aprox.ids.filter(i => exacto.includes(i)).length; revisados += aprox.revisados;
  }
  const recall = encontrados / 150;
  assert.ok(revisados / 30 < 100, `revisa ${revisados / 30} de 400 por consulta`);
  assert.ok(recall > 0.3 && recall < 1, `recall ${recall}`);
});
