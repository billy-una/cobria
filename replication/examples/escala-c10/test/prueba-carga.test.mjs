// Prueba. El arnés de carga es reproducible con su semilla, respeta la concurrencia,
// cuenta errores por escenario y rechaza configuraciones inválidas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ejecutarPruebaCarga, percentil } from '../prueba-carga.mjs';

const espera = ms => new Promise(r => setTimeout(r, ms));
// Reloj de prueba: avanza solo cuando la operación lo pide, así las latencias son exactas.
function escenarios() {
  let t = 0;
  const reloj = () => t;
  const op = ms => async () => { await espera(0); t += ms; };
  return { reloj, escenarios: [
    { nombre: 'leer', peso: 8, operacion: op(5) },
    { nombre: 'escribir', peso: 2, operacion: op(20) },
  ] };
}

test('la misma semilla produce el mismo reparto de escenarios', async () => {
  const a = await ejecutarPruebaCarga({ ...escenarios(), solicitudes: 200, concurrencia: 1, semilla: 42 });
  const b = await ejecutarPruebaCarga({ ...escenarios(), solicitudes: 200, concurrencia: 1, semilla: 42 });
  assert.deepEqual(a.escenarios, b.escenarios);
  assert.equal(a.escenarios.leer.solicitudes + a.escenarios.escribir.solicitudes, 200);
  assert.ok(a.escenarios.leer.solicitudes > a.escenarios.escribir.solicitudes);
  assert.equal(a.escenarios.leer.p95, 5);
  assert.equal(a.escenarios.escribir.p99, 20);
  assert.match(a.limite, /no predice/);
});

test('nunca supera la concurrencia pedida', async () => {
  const r = await ejecutarPruebaCarga({ ...escenarios(), solicitudes: 50, concurrencia: 4, semilla: 1 });
  assert.equal(r.maxEnVuelo, 4);
});

test('los errores se cuentan aparte y no entran en los percentiles', async () => {
  const r = await ejecutarPruebaCarga({
    escenarios: [{ nombre: 'falla', peso: 1, operacion: async () => { throw new Error('caída'); } }],
    solicitudes: 3, concurrencia: 2, semilla: 7,
  });
  assert.deepEqual(r.escenarios.falla, { solicitudes: 3, errores: 3, p50: null, p95: null, p99: null });
});

test('rechaza escenarios y configuraciones inválidas', async () => {
  await assert.rejects(ejecutarPruebaCarga({ escenarios: [], solicitudes: 1, concurrencia: 1, semilla: 1 }), { code: 'LOADTEST_SCENARIO_INVALID' });
  await assert.rejects(ejecutarPruebaCarga({ ...escenarios(), solicitudes: 0, concurrencia: 1, semilla: 1 }), { code: 'LOADTEST_CONFIG_INVALID' });
  assert.equal(percentil([3, 1, 2], 0.5), 2);
});
