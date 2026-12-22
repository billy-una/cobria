// Prueba. ENG-036, asignación: restricciones, objetivo, verificador independiente,
// explicación cuando no hay solución y precio sombra.
import test from 'node:test';
import assert from 'node:assert/strict';
import { asignar, verificar, explicarInfactible, precioSombra, costoDe } from '../asignacion.mjs';
import { dia } from '../problema.mjs';

test('la asignación óptima cumple todo y el verificador independiente lo confirma', () => {
  const r = asignar(dia);
  assert.equal(r.costo, 6);
  assert.deepEqual(verificar(dia, r.asignacion), []);
  assert.equal(costoDe(dia, r.asignacion), 6);
});

test('el verificador encuentra cada violación de una asignación hecha a mano', () => {
  const mala = { s1: ['ana', 'beto'], s2: ['beto'], s3: ['ana', 'carla'], s4: ['ana'], s5: ['dario'] };
  const v = verificar(dia, mala);
  assert.ok(v.includes('s2: beto no habla en'));
  assert.ok(v.includes('s3: necesita 1 y tiene 2'));
  assert.ok(v.includes('s5: necesita 2 y tiene 1'));
  assert.ok(v.includes('ana: 3 salidas y su máximo es 2'));
  assert.ok(v.includes('beto: dos salidas a la misma hora'));
});

test('caso adverso: sin solución, se explica por qué', () => {
  const frances = { ...dia, salidas: dia.salidas.map(s => (s.id === 's2' ? { ...s, idioma: 'fr' } : s)) };
  assert.throws(() => asignar(frances), err => err.code === 'ASSIGNMENT_INFEASIBLE' && err.motivos.includes('s2 necesita 1 guía con fr y solo hay 0'));
  const simultaneo = { ...dia, salidas: [...dia.salidas, { id: 's6', hora: '07:00', idioma: 'en', necesita: 3 }] };
  assert.ok(explicarInfactible(simultaneo).includes('a las 07:00 se necesitan 4 guías con en a la vez y solo hay 3'));
  assert.throws(() => asignar(simultaneo), { code: 'ASSIGNMENT_INFEASIBLE' });
});

test('el precio sombra dice qué restricción conviene relajar', () => {
  // Una salida más para un guía de planta ahorra un guía de fuera; para uno de fuera, nada.
  assert.equal(precioSombra(dia, 'ana'), 3);
  assert.equal(precioSombra(dia, 'dario'), 0);
});
