// Prueba. Atajos de lección: cada práctica apunta a su propia prueba y rechaza números mal escritos.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { buscarPractica } from '../examples/ecosistema-app/scripts/leccion.mjs';

const curriculo = JSON.parse(readFileSync(new URL('../../editorial/curriculum.json', import.meta.url), 'utf8'));
const raiz = new URL('../..', import.meta.url);
// Sin esta variable, la prueba anidada informaría al ejecutor externo en lugar de imprimir su salida TAP.
const { NODE_TEST_CONTEXT: _contexto, ...sinContextoDePrueba } = process.env;

test('cada práctica del ejemplo publica un atajo que apunta a su propia lección', () => {
  let total = 0;
  curriculo.modules.forEach((modulo, m) => modulo.lessons.forEach((leccion, l) => {
    if (!leccion.execution) return;
    total += 1;
    const numero = `${String(m + 1).padStart(2, '0')}.${l + 1}`;
    assert.equal(leccion.execution.shortCommand, `npm --prefix replication/examples/ecosistema-app run leccion ${numero}`);
    assert.deepEqual(buscarPractica(curriculo, numero).ejecucion.argv, leccion.execution.argv, numero);
  }));
  assert.ok(total >= 25);
});

test('el atajo rechaza números mal escritos, lecciones ausentes y tareas sin comando', () => {
  assert.equal(buscarPractica(curriculo, 'hola').error, 'FORMATO');
  assert.equal(buscarPractica(curriculo, '99.1').error, 'NO_EXISTE');
  assert.equal(buscarPractica(curriculo, '05.1').error, 'SIN_PRACTICA');
  assert.equal(buscarPractica(curriculo, '1.1').titulo, buscarPractica(curriculo, '01.1').titulo);
});

test('el atajo de la lección 01.1 ejecuta la misma prueba y termina con pass 1 y fail 0', () => {
  const salida = spawnSync('npm', ['--prefix', 'replication/examples/ecosistema-app', 'run', '--silent', 'leccion', '01.1'],
    { cwd: raiz, encoding: 'utf8', env: sinContextoDePrueba, shell: process.platform === 'win32' });
  assert.equal(salida.status, 0, salida.stderr);
  assert.match(salida.stdout, /# pass 1\n# fail 0/);
});
