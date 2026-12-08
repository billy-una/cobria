// Prueba. ENG-010: qué límite llega primero, cuántas instancias hacen falta, enrutado
// estable por ámbito, claves calientes, inquilinos demasiado grandes y tareas por lotes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { proyectarCarga } from '../modelo-carga.mjs';
import { evaluarLimites, instanciasNecesarias, verificarInquilino, crearEnrutador, clavesCalientes } from '../particion.mjs';
import { recorrerPorLotes } from '../lotes.mjs';

const escenario = JSON.parse(readFileSync(new URL('../escenario.json', import.meta.url), 'utf8'));
const limites = escenario.limitesPorInstancia;
const [n1, , n3] = proyectarCarga(escenario).niveles;

test('en el nivel de diseño el primer límite es el tamaño, no las conexiones', () => {
  const uso = evaluarLimites(n3.total, limites);
  assert.equal(uso.primero, 'bytes');
  assert.equal(uso.excedido, true);
  assert.ok(uso.usos.conexiones < 1);
  assert.equal(evaluarLimites(n1.total, limites).excedido, false);
});

test('calcula las instancias mínimas para el uso objetivo', () => {
  // 48 GB / (10 GB × 0,7) = 6,86 → 7 instancias.
  assert.equal(instanciasNecesarias(n3.total, limites, 0.7), 7);
  assert.equal(evaluarLimites(n3.total, limites, 7).excedido, false);
  assert.throws(() => instanciasNecesarias(n3.total, limites, 0), { code: 'PARTITION_TARGET_INVALID' });
});

test('un inquilino demasiado grande no se resuelve con más instancias', () => {
  assert.throws(() => verificarInquilino({ conexiones: 10, escriturasPorSegundo: 900, bytes: 1 }, limites),
    { code: 'PARTITION_TENANT_TOO_LARGE', recurso: 'escriturasPorSegundo' });
  assert.equal(verificarInquilino({ conexiones: 10, escriturasPorSegundo: 1, bytes: 1 }, limites).excedido, false);
});

test('el enrutador es estable, reparte y respeta reubicaciones', () => {
  const r = crearEnrutador({ instancias: 7 });
  const ambitos = Array.from({ length: 1200 }, (_, i) => `reserva-${i}`);
  assert.equal(r.instancia('reserva-5'), r.instancia('reserva-5'));
  const porInstancia = Array(7).fill(0);
  for (const a of ambitos) porInstancia[r.instancia(a)]++;
  // Ninguna instancia recibe más del doble de la media (171).
  assert.ok(Math.max(...porInstancia) < 2 * 1200 / 7);
  assert.equal(crearEnrutador({ instancias: 7, reubicados: { 'reserva-5': 6 } }).instancia('reserva-5'), 6);
});

test('una operación sin ámbito se rechaza', () => {
  const r = crearEnrutador({ instancias: 3 });
  assert.throws(() => r.instancia(''), { code: 'PARTITION_SCOPE_REQUIRED' });
  assert.throws(() => r.instancia(undefined), { code: 'PARTITION_SCOPE_REQUIRED' });
  assert.throws(() => crearEnrutador({ instancias: 3, reubicados: { x: 3 } }), { code: 'PARTITION_INSTANCES_INVALID' });
});

test('detecta las claves que concentran demasiadas operaciones', () => {
  assert.deepEqual(clavesCalientes({ 'reserva-1': 70, 'reserva-2': 20, 'reserva-3': 10 }, 0.25), [{ clave: 'reserva-1', cuota: 0.7 }]);
  assert.deepEqual(clavesCalientes({}, 0.25), []);
});

test('la tarea nocturna avanza por lotes y se reanuda donde quedó', async () => {
  const ambitos = Array.from({ length: 7 }, (_, i) => `r${i}`);
  const vistos = [];
  let falla = true;
  const procesar = async lote => { if (lote.includes('r4') && falla) { falla = false; throw Object.assign(new Error('x'), { code: 'TEMPORAL' }); } vistos.push(...lote); };
  const primera = await recorrerPorLotes({ ambitos, tamano: 2, procesar });
  assert.deepEqual(primera, { completo: false, lotes: 2, procesados: 4, cursor: 'r3', error: 'TEMPORAL' });
  const segunda = await recorrerPorLotes({ ambitos, tamano: 2, procesar, cursor: primera.cursor });
  assert.equal(segunda.completo, true);
  // Ningún ámbito se procesó dos veces.
  assert.deepEqual(vistos, ambitos);
  assert.equal((await recorrerPorLotes({ ambitos, tamano: 2, procesar: async () => {}, maxLotes: 1 })).completo, false);
  await assert.rejects(recorrerPorLotes({ ambitos, tamano: 0, procesar }), { code: 'BATCH_SIZE_INVALID' });
});
