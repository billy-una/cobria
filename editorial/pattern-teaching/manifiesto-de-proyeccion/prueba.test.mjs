// Manifiesto de proyección: el «antes» muestra el problema y el «después» lo resuelve.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as antes from './antes.mjs';
import * as despues from './despues.mjs';

const huella = 'a'.repeat(64);

test('antes: el mapa publicado no dice de qué datos salió', () => {
  assert.deepEqual(Object.keys(antes.publicarMapa('corredores-12')), ['version']);
});

test('después: el manifiesto guarda versión, fuentes, huellas y responsable', () => {
  const m = despues.crearManifiesto({ version: 'corredores-12', fuentes: ['bosque-v7'], huellas: { 'bosque-v7': huella }, responsable: 'equipo-cartografia' });
  assert.deepEqual([m.version, m.responsable, m.fuentes, m.huellas['bosque-v7']], ['corredores-12', 'equipo-cartografia', ['bosque-v7'], huella]);
});

test('después: rechaza una fuente sin huella válida', () => {
  assert.throws(() => despues.crearManifiesto({ version: 'corredores-12', fuentes: ['bosque-v7'], huellas: { 'bosque-v7': 'sin-huella' }, responsable: 'equipo-cartografia' }), /PROVENANCE_INCOMPLETE/);
});

test('después: rechaza un manifiesto sin responsable', () => {
  assert.throws(() => despues.crearManifiesto({ version: 'corredores-12', fuentes: ['bosque-v7'], huellas: { 'bosque-v7': huella }, responsable: '' }), /PROVENANCE_INCOMPLETE/);
});
