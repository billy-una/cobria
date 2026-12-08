// Prueba. ENG-009: el modelo de carga distingue cuentas de usuarios simultáneos, marca
// los supuestos y rechaza datos sin fuente o niveles que no crecen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { proyectarCarga } from '../modelo-carga.mjs';

const escenario = () => JSON.parse(readFileSync(new URL('../escenario.json', import.meta.url), 'utf8'));

test('proyecta cada nivel y marca la proyección como sintética', () => {
  const r = proyectarCarga(escenario());
  assert.equal(r.marca, 'PROYECCION_SINTETICA');
  const n1 = r.niveles[0];
  // 20 reservas × 25 guardaparques × 0,3 = 150; 20 × 300 visitas × 0,05 = 300.
  assert.equal(n1.roles.guardaparque.simultaneos, 150);
  assert.equal(n1.roles.visitante.simultaneos, 300);
  assert.equal(n1.total.simultaneos, 450);
  // Las cuentas registradas son muchas más que los usuarios simultáneos.
  assert.equal(n1.roles.visitante.cuentas, 6000);
  assert.deepEqual(r.niveles.map(n => n.total.escriturasPorSegundo), [3.95, 29.63, 237]);
});

test('con todos los datos medidos deja de ser proyección sintética', () => {
  const e = escenario();
  for (const r of Object.values(e.roles)) for (const d of Object.values(r)) d.fuente = 'medido';
  e.bytesPorUnidad.fuente = 'medido';
  assert.equal(proyectarCarga(e).marca, 'MODELO_MEDIDO');
});

test('un dato sin fuente se rechaza', () => {
  const e = escenario();
  delete e.roles.visitante.simultaneosPico.fuente;
  assert.throws(() => proyectarCarga(e), { code: 'LOAD_SOURCE_REQUIRED' });
});

test('una fracción mayor que 1 o un valor negativo se rechazan', () => {
  const e = escenario();
  e.roles.guardaparque.simultaneosPico.valor = 1.5;
  assert.throws(() => proyectarCarga(e), { code: 'LOAD_VALUE_INVALID' });
  const f = escenario();
  f.roles.guardaparque.operacionesPorMinuto.valor = -1;
  assert.throws(() => proyectarCarga(f), { code: 'LOAD_VALUE_INVALID' });
});

test('los niveles deben crecer', () => {
  const e = escenario();
  e.niveles[2].unidades = 100;
  assert.throws(() => proyectarCarga(e), { code: 'LOAD_LEVELS_NOT_INCREASING' });
  assert.throws(() => proyectarCarga({ ...escenario(), niveles: [] }), { code: 'LOAD_LEVELS_REQUIRED' });
});
