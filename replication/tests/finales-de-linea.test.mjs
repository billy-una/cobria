// Prueba. La evidencia sellada se verifica por huella, así que Git no debe convertir finales de
// línea al clonar (core.autocrlf=true en Windows). .gitattributes fija LF para todo texto y
// conserva byte a byte los archivos que se versionaron con CRLF.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('../../', import.meta.url));
const atributos = readFileSync(new URL('../../.gitattributes', import.meta.url), 'utf8');
const git = (...args) => execFileSync('git', args, { cwd: raiz, encoding: 'utf8' });
const dentroDeGit = (() => { try { git('rev-parse', '--git-dir'); return true; } catch { return false; } })();

test('todo texto se extrae con LF', () => {
  assert.match(atributos, /^\* text=auto eol=lf$/m);
  for (const ext of ['pdf', 'png', 'ttf', 'woff2', 'zip']) assert.match(atributos, new RegExp(`^\\*\\.${ext} binary$`, 'm'));
});

test('ningún archivo versionado cambia de bytes al extraerse', { skip: !dentroDeGit && 'sin repositorio git' }, () => {
  const lineas = git('ls-files', '--eol').trim().split('\n');
  const conCrlf = lineas.filter(l => l.startsWith('i/crlf')).map(l => l.split('\t').pop());
  for (const archivo of conCrlf) assert.equal(git('check-attr', 'text', '--', archivo).trim().endsWith('unset'), true, `${archivo} debe llevar -text`);
  const convertidos = lineas.filter(l => /^i\/lf\s+w\/crlf/.test(l));
  assert.deepEqual(convertidos, []);
});
