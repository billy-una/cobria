// Prueba de la puerta mínima en un repositorio temporal: lo limpio pasa; un archivo .env,
// una clave privada, un error de sintaxis o una prueba que falla no pasan.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { revisarPreparados } from './puerta-minima.mjs';

function repositorio(archivos) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cobria-puerta-'));
  spawnSync('git', ['init', '-q'], { cwd: dir });
  for (const [nombre, texto] of Object.entries(archivos)) {
    fs.mkdirSync(path.dirname(path.join(dir, nombre)), { recursive: true });
    fs.writeFileSync(path.join(dir, nombre), texto);
  }
  spawnSync('git', ['add', '-A'], { cwd: dir });
  return dir;
}

test('lo limpio pasa y lo sospechoso no', () => {
  const limpio = repositorio({ 'a.mjs': 'export const x = 1;\n', 'a.test.mjs': "import test from 'node:test';\ntest('ok', () => {});\n" });
  assert.deepEqual(revisarPreparados(limpio).problemas, []);
  const clave = ['-----BEGIN', 'RSA PRIVATE KEY-----'].join(' ');
  const sucio = repositorio({ '.env': 'CLAVE=1\n', 'config.txt': `${clave}\nabc\n`, 'roto.mjs': 'export const = ;\n', 'falla.test.mjs': "import test from 'node:test';\ntest('no', () => { throw new Error('x'); });\n" });
  const { problemas } = revisarPreparados(sucio);
  assert.equal(problemas.length, 4, problemas.join('\n'));
  assert.ok(problemas.some(p => p.startsWith('.env: archivo de secretos')));
  assert.ok(problemas.some(p => p.includes('clave privada')));
  assert.ok(problemas.some(p => p.startsWith('roto.mjs: error de sintaxis')));
  assert.ok(problemas.some(p => p.startsWith('pruebas preparadas fallan')));
  for (const d of [limpio, sucio]) fs.rmSync(d, { recursive: true });
});

test('el hook versionado ejecuta la puerta mínima', () => {
  const hook = fs.readFileSync(path.join(import.meta.dirname, '../../.githooks/pre-commit'), 'utf8');
  assert.match(hook, /node replication\/scripts\/puerta-minima\.mjs/);
  assert.ok(fs.statSync(path.join(import.meta.dirname, '../../.githooks/pre-commit')).mode & 0o100, 'es ejecutable');
});
