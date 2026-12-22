// Puerta mínima local (manual 61). La ejecuta el hook versionado .githooks/pre-commit
// antes de cada commit; sin CI remota, es la primera barrera. Revisa solo lo preparado
// (staged): ningún archivo de secretos, ningún secreto con forma conocida dentro del
// texto, sintaxis válida de JavaScript y que pasen las pruebas preparadas. Rápida a
// propósito: `make verificar` sigue siendo el cierre de cada cambio.
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const NOMBRES_PROHIBIDOS = [/(^|\/)\.env(\.|$)/, /\.pem$/, /\.key$/, /(^|\/)id_(rsa|ed25519)$/];
const FORMAS_DE_SECRETO = [
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'clave privada'],
  [/AKIA[0-9A-Z]{16}/, 'clave de acceso de nube'],
  [/gh[pousr]_[A-Za-z0-9]{36,}/, 'token de repositorio'],
  [/sk_live_[A-Za-z0-9]{16,}/, 'clave de pagos en vivo'],
];

export function revisarPreparados(cwd = process.cwd()) {
  const git = (...args) => spawnSync('git', args, { cwd, encoding: 'utf8' });
  const archivos = git('diff', '--cached', '--name-only', '--diff-filter=ACM', '-z').stdout.split('\0').filter(Boolean);
  const problemas = [];
  for (const archivo of archivos) {
    if (NOMBRES_PROHIBIDOS.some(r => r.test(archivo))) { problemas.push(`${archivo}: archivo de secretos`); continue; }
    const contenido = git('show', `:${archivo}`).stdout;
    for (const [forma, nombre] of FORMAS_DE_SECRETO) if (forma.test(contenido)) problemas.push(`${archivo}: parece contener una ${nombre}`);
    if (/\.(mjs|js)$/.test(archivo)) {
      const r = spawnSync(process.execPath, ['--check', '--input-type=module'], { input: contenido, encoding: 'utf8' });
      if (r.status !== 0) problemas.push(`${archivo}: error de sintaxis`);
    }
  }
  const pruebas = archivos.filter(a => /\.test\.mjs$/.test(a)).map(a => path.join(cwd, a));
  if (pruebas.length) {
    // Sin NODE_TEST_CONTEXT: si la puerta corre dentro de otra prueba, el hijo informa su propio resultado.
    const { NODE_TEST_CONTEXT, ...env } = process.env;
    const r = spawnSync(process.execPath, ['--test', ...pruebas], { cwd, env, encoding: 'utf8', timeout: 120000 });
    if (r.status !== 0) problemas.push(`pruebas preparadas fallan: ${pruebas.length} archivo(s)`);
  }
  return { archivos: archivos.length, problemas };
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const { archivos, problemas } = revisarPreparados();
  if (problemas.length) {
    console.error(`Puerta mínima: ${problemas.length} problema(s) en ${archivos} archivo(s) preparados.`);
    for (const p of problemas) console.error(`  - ${p}`);
    console.error('Corrija y vuelva a preparar. Si subió un secreto antes, rótelo: borrarlo del historial no basta (manual 61).');
    process.exitCode = 1;
  } else console.log(`Puerta mínima: ${archivos} archivo(s) preparados sin problemas.`);
}
