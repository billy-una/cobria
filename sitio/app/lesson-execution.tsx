/**
 * «Práctica verificable» de una lección: carpeta, requisitos, comando (o atajo),
 * resultado esperado, qué hacer si no coincide y pruebas relacionadas.
 * Los datos llegan dentro de cada lección de editorial/curriculum.json.
 */
import Link from 'next/link';
import { CopyCode } from './copy-code';

// cwd: carpeta desde la que se ejecuta ('.' es la raíz); shortCommand: atajo npm opcional.
export type LessonExecutionData = {
  cwd: string; command: string; shortCommand?: string; expected: string;
  prerequisites: string[]; tests: string[]; troubleshooting: string[];
};

/** Si la lección no tiene comando ejecutable (execution vacío), no dibuja nada. */
export function LessonExecution({execution}: {execution?: LessonExecutionData | null}) {
  if (!execution) return null;
  return <section className="lesson-execution">
    <h2>Práctica verificable</h2>
    <p>El fragmento anterior sirve para leer la idea. Este comando ejecuta su comprobación en la aplicación de referencia.</p>
    <p><strong>Directorio:</strong> {execution.cwd === '.' ? 'raíz de COBRIA' : execution.cwd}</p>
    <h3>Antes de ejecutar</h3><ul>{execution.prerequisites.map(value=><li key={value}>{value}</li>)}</ul>
    <p className="execution-setup">¿Aún no tienes Node.js o el código en tu equipo? Sigue primero <Link href="/comenzar/preparar">Prepara tu equipo</Link>.</p>
    {execution.shortCommand ? <>
      <CopyCode code={execution.shortCommand}/>
      <details className="execution-full"><summary>Ver el comando completo que ejecuta el atajo</summary><CopyCode code={execution.command}/></details>
    </> : <CopyCode code={execution.command}/>}
    <h3>Resultado esperado</h3><p className="execution-expected" style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{execution.expected}</p>
    <h3>Si no coincide</h3><ul>{execution.troubleshooting.map(value=><li key={value}>{value}</li>)}</ul>
    <p><strong>Pruebas relacionadas:</strong> {execution.tests.join(' · ')}</p>
  </section>;
}
