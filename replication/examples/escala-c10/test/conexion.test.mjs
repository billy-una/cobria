// Pruebas del contrato ENG-011: región y presupuesto por zona, reutilización de
// conexiones, caché local con vencimiento y estado real de la conexión a la base.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  distanciaKm, idaYVueltaMinimaMs, evaluarZonas, elegirRegion,
  crearGrupoConexiones, crearCacheLocal, crearMonitorConexion,
} from '../conexion.mjs';

const alcance = JSON.parse(await readFile(new URL('../alcance.json', import.meta.url), 'utf8'));
const opciones = { factorRuta: alcance.factorRuta.valor };

test('la distancia y la ida y vuelta mínima siguen la física', () => {
  const ecuador = { lat: 0, lon: 0 }, cuartoDeVuelta = { lat: 0, lon: 90 };
  assert.ok(Math.abs(distanciaKm(ecuador, cuartoDeVuelta) - 10_007.5) < 1);
  // 10 007 km ida y vuelta a 200 km/ms es unos 100 ms en línea recta.
  assert.equal(Math.round(idaYVueltaMinimaMs(ecuador, cuartoDeVuelta, 1)), 100);
  assert.throws(() => idaYVueltaMinimaMs(ecuador, cuartoDeVuelta, 0.5), { code: 'LATENCY_ROUTE_FACTOR_INVALID' });
});

test('con tres consultas en serie ninguna región cubre todas las zonas', () => {
  const r = elegirRegion({ candidatas: alcance.candidatas, zonas: alcance.zonas, consultasEnSerie: 3, ...opciones });
  assert.equal(r.elegida, 'region-norteamerica-este');
  assert.equal(r.candidatas[0].cubiertos, 0.6);
  assert.deepEqual(r.candidatas[0].evaluacion.filter(e => !e.cumple).map(e => e.zona), ['sudamerica-andina', 'europa', 'asia-oriental']);
});

test('juntar las consultas y reutilizar la conexión vale más que mudar la región', () => {
  const region = alcance.candidatas[0];
  const unaConsulta = evaluarZonas({ region, zonas: alcance.zonas, consultasEnSerie: 1, ...opciones });
  assert.ok(unaConsulta.every(e => e.cumple && e.idasYVueltas === 1));
  const sinReutilizar = evaluarZonas({ region, zonas: alcance.zonas, consultasEnSerie: 3, reutiliza: false, ...opciones });
  assert.ok(sinReutilizar.every(e => !e.cumple && e.idasYVueltas === 5));
  assert.throws(() => evaluarZonas({ region, zonas: [{ nombre: 'x', lat: 0, lon: 0 }] }), { code: 'LATENCY_BUDGET_REQUIRED' });
  assert.throws(() => elegirRegion({ candidatas: [], zonas: alcance.zonas }), { code: 'LATENCY_REGIONS_REQUIRED' });
});

test('el grupo reutiliza conexiones y hace esperar en vez de abrir de más', async () => {
  let abiertas = 0;
  const grupo = crearGrupoConexiones({ abrir: async () => ({ id: ++abiertas }), maximo: 2 });
  const usadas = await Promise.all(Array.from({ length: 10 }, () => grupo.usar(async c => { await new Promise(r => setImmediate(r)); return c.id; })));
  assert.deepEqual(new Set(usadas), new Set([1, 2]));
  assert.deepEqual(grupo.estadisticas(), { abiertas: 2, aperturas: 2, libres: 2, esperando: 0 });
  // Un error dentro del uso devuelve la conexión al grupo.
  await assert.rejects(grupo.usar(async () => { throw new Error('consulta fallida'); }));
  assert.equal(grupo.estadisticas().libres, 2);
  grupo.cerrar();
  await assert.rejects(grupo.usar(async () => 1), { code: 'POOL_CLOSED' });
  assert.throws(() => crearGrupoConexiones({ abrir: () => ({}), maximo: 0 }), { code: 'POOL_CONFIG_INVALID' });
});

function almacenMemoria() {
  const m = new Map();
  return { get: async k => m.get(k), set: async (k, v) => { m.set(k, v); }, m };
}

test('la caché sirve lo fresco, recarga lo viejo y marca lo vencido cuando no hay red', async () => {
  let ahora = 0, red = true, cargas = 0;
  const cache = crearCacheLocal({ almacen: almacenMemoria(), frescoMs: 60_000, maximoVencidoMs: 3_600_000, reloj: () => ahora });
  const cargar = async () => { if (!red) throw new Error('sin red'); cargas++; return { patrullas: cargas }; };
  const llave = { ambito: 'reserva-sur', clave: 'patrullas' };
  assert.equal((await cache.obtener(llave, cargar)).origen, 'red');
  ahora = 30_000;
  assert.deepEqual(await cache.obtener(llave, cargar), { valor: { patrullas: 1 }, origen: 'cache', edadMs: 30_000 });
  ahora = 120_000; red = false;
  assert.deepEqual(await cache.obtener(llave, cargar), { valor: { patrullas: 1 }, origen: 'cache-vencida', edadMs: 120_000, code: 'CACHE_SERVED_STALE' });
  ahora = 4_000_000;
  await assert.rejects(cache.obtener(llave, cargar), { code: 'CACHE_UNAVAILABLE' });
  ahora = 4_000_001; red = true;
  assert.deepEqual(await cache.obtener(llave, cargar), { valor: { patrullas: 2 }, origen: 'red', edadMs: 0 });
});

test('la caché separa reservas que comparten equipo y exige ámbito', async () => {
  const almacen = almacenMemoria();
  const cache = crearCacheLocal({ almacen, frescoMs: 1000, maximoVencidoMs: 1000, reloj: () => 0 });
  await cache.obtener({ ambito: 'reserva-sur', clave: 'patrullas' }, async () => 'sur');
  const norte = await cache.obtener({ ambito: 'reserva-norte', clave: 'patrullas' }, async () => 'norte');
  assert.equal(norte.valor, 'norte');
  assert.equal(almacen.m.size, 2);
  await assert.rejects(cache.obtener({ clave: 'patrullas' }, async () => 1), { code: 'CACHE_SCOPE_REQUIRED' });
  assert.throws(() => crearCacheLocal({ almacen, frescoMs: 10, maximoVencidoMs: 5 }), { code: 'CACHE_CONFIG_INVALID' });
});

test('«en línea» no basta: el monitor sondea la base y exige fallas seguidas', async () => {
  let ahora = 0, base = 'arriba';
  const monitor = crearMonitorConexion({
    sondear: async () => { if (base === 'caida') throw new Error('sin respuesta'); if (base === 'lenta') await new Promise(r => setTimeout(r, 50)); },
    tiempoMaximoMs: 10, fallasParaCaida: 2, reloj: () => ahora,
  });
  assert.equal((await monitor.actualizar({ navegadorEnLinea: true })).estado, 'conectado');
  base = 'caida'; ahora = 5;
  assert.equal((await monitor.actualizar({ navegadorEnLinea: true })).estado, 'degradado');
  ahora = 10;
  assert.deepEqual(await monitor.actualizar({ navegadorEnLinea: true }), { estado: 'base-caida', desde: 10, fallasSeguidas: 2 });
  base = 'arriba';
  assert.equal((await monitor.actualizar({ navegadorEnLinea: true })).estado, 'conectado');
  base = 'lenta';
  assert.equal((await monitor.actualizar({ navegadorEnLinea: true })).estado, 'degradado'); // tiempo máximo superado
  assert.equal((await monitor.actualizar({ navegadorEnLinea: false })).estado, 'sin-red');
  assert.throws(() => crearMonitorConexion({ sondear: null }), { code: 'MONITOR_CONFIG_INVALID' });
});
