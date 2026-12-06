// Atajo para ejecutar la práctica de una lección por su número, por ejemplo 01.1.
// Lee el currículo construido y lanza exactamente el mismo comando que publica la lección,
// desde la raíz de COBRIA. No cambia la prueba ni su criterio de éxito.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const curriculo = path.join(raiz, 'editorial/curriculum.json');

export function buscarPractica(datos, numero) {
  const partes = /^(\d{1,2})\.(\d{1,2})$/.exec(String(numero ?? '').trim());
  if (!partes) return { error: 'FORMATO' };
  const modulo = datos.modules[Number(partes[1]) - 1];
  const leccion = modulo?.lessons[Number(partes[2]) - 1];
  if (!leccion) return { error: 'NO_EXISTE' };
  if (!leccion.execution) return { error: 'SIN_PRACTICA', titulo: leccion.title };
  return { titulo: leccion.title, ejecucion: leccion.execution };
}

function principal(numero) {
  if (!existsSync(curriculo)) {
    console.error('No encuentro editorial/curriculum.json. Ejecuta el atajo desde tu copia completa de COBRIA.');
    return 2;
  }
  const resultado = buscarPractica(JSON.parse(readFileSync(curriculo, 'utf8')), numero);
  if (resultado.error === 'FORMATO') {
    console.error('Indica la lección con su número, por ejemplo: npm --prefix replication/examples/ecosistema-app run leccion 01.1');
    return 2;
  }
  if (resultado.error === 'NO_EXISTE') { console.error(`La lección ${numero} no existe.`); return 2; }
  if (resultado.error === 'SIN_PRACTICA') {
    console.error(`La lección ${numero} («${resultado.titulo}») no tiene una práctica ejecutable: su tarea es una nota o un esquema.`);
    return 2;
  }
  const { binary, argv } = resultado.ejecucion;
  console.log(`Lección ${numero}: ${resultado.titulo}\n`);
  const programa = binary === 'node' ? process.execPath : binary;
  const salida = spawnSync(programa, argv, { cwd: raiz, stdio: 'inherit', shell: binary !== 'node' && process.platform === 'win32' });
  return salida.status ?? 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = principal(process.argv[2]);
