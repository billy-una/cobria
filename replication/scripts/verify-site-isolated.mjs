import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';

// Diagnóstico local, no publicación ni declaración de doble construcción RC2.
const root = fileURLToPath(new URL('../../', import.meta.url));
const destination = await fs.mkdtemp(path.join(os.tmpdir(), 'cobria-site-check-'));
const excluded = new Set(['node_modules', 'dist', '.git', '.next', '.vinext', '.wrangler', '.DS_Store', '.dev.vars', '.npmrc', '.netrc']);
console.log(`Copia de diagnóstico conservada en: ${destination}`);

async function copy(relative) {
  const source = path.join(root, relative);
  const target = path.join(destination, relative);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.cp(source, target, {
    recursive: true,
    errorOnExist: true,
    force: false,
    filter: async entry => {
      const name = path.basename(entry);
      if (excluded.has(name) || name.startsWith('.env') || /\.(pem|key|p12|pfx)$/.test(name)) return false;
      const info = await fs.lstat(entry);
      if (info.isSymbolicLink()) throw new Error(`No se copia enlace simbólico: ${entry}`);
      return true;
    },
  });
}

function run(command, args, cwd) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd, stdio: 'inherit', env: process.env });
    child.once('error', reject);
    child.once('exit', (code, signal) => code === 0 ? resolve() : reject(new Error(`${command}: código ${code}, señal ${signal}`)));
  });
}

const report = {
  kind: 'diagnostico-local-no-release',
  destination,
  cleanGitClone: false,
  published: false,
  status: 'pendiente',
  lockSha256: createHash('sha256').update(await fs.readFile(path.join(root, 'sitio/package-lock.json'))).digest('hex'),
  limitations: ['No es clon Git limpio ni réplica externa.', 'La auditoría completa sigue siendo una puerta independiente.'],
};
try {
  for (const relative of ['sitio', 'editorial', 'replication/scripts/set_pdf_metadata.py', 'replication/examples/ecosistema-app/test', 'replication/examples/ecosistema-app/data']) await copy(relative);
  for (const name of [
    'COBRIA-ecosistema-manual-completo.pdf', 'COBRIA-cuaderno-de-trabajo.pdf',
    'COBRIA-anexo-tecnico.pdf', 'COBRIA-articulo-cientifico-actualizado.pdf',
    'COBRIA-documento-maestro-ecosistema.pdf', 'COBRIA-especificacion-ecosistema-1.0.pdf',
  ]) await copy(`output/pdf/${name}`);
  const site = path.join(destination, 'sitio');
  await run('npm', ['ci', '--no-audit', '--no-fund'], site);
  await run('npm', ['run', 'lint'], site);
  await run('npm', ['test'], site);
  report.status = 'aprobado';
} catch (error) {
  report.status = 'fallido';
  report.error = String(error);
  process.exitCode = 1;
} finally {
  // No limpiar automáticamente: la copia y sus logs permiten investigar fallos.
  await fs.writeFile(path.join(destination, 'VERIFICATION.json'), `${JSON.stringify(report, null, 2)}\n`);
  console.log(JSON.stringify(report, null, 2));
}
