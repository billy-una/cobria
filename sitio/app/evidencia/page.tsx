import Link from "next/link";
import { evidenceR7 } from "../evidence-r7";

const motorNombre = { mongodb: "MongoDB", couchdb: "CouchDB", opensearch: "OpenSearch" } as const;
const numero = (valor: number, decimales = 3) =>
  new Intl.NumberFormat("es-CR", { minimumFractionDigits: decimales, maximumFractionDigits: decimales }).format(valor);

export const metadata = {
  title: "Evidencia y reproducibilidad · COBRIA",
  description:
    "Pruebas, experimentos, trazabilidad, límites y recursos reproducibles de COBRIA.",
};
export default function Evidencia() {
  return (
    <main className="manual-page">
      <header className="nav">
        <Link className="brand" href="/">
          COBRIA <span>guía de software</span>
        </Link>
        <nav aria-label="Navegación principal"><Link href="/">Inicio</Link><Link href="/fundamentos">Guía</Link><Link href="/explorar">Patrones</Link><Link href="/mapa">Mapa</Link><Link href="/laboratorio">Laboratorio</Link><Link href="/recursos">Recursos</Link></nav>
      </header>
      <div className="manual-shell">
        <aside>
          <b>13</b>
          <p>Evidencia</p>
          <nav>
            <a href="#estado">Estado</a>
            <a href="#experimentos">Experimentos</a>
            <a href="#trazabilidad">Trazabilidad</a>
            <a href="#limites">Límites</a>
          </nav>
        </aside>
        <article>
          <p className="eyebrow">Investigación reproducible</p>
          <h1>Evidencia, no promesas</h1>
          <p className="manual-intro">
            Esta página separa lo ejecutado, lo histórico y lo pendiente. Un
            resultado local no se convierte en una afirmación universal.
          </p>
          <div className="outcomes">
            <span>Core verificable</span>
            <span>Resultados descargables</span>
            <span>Amenazas visibles</span>
          </div>
          <section id="estado">
            <h2>Estado de la evidencia</h2>
            <p>
              R7 reúne <strong>{evidenceR7.observations} observaciones confirmatorias
              internas</strong> en tres motores y tres escalas. Las 90 observaciones
              de cada motor cumplieron P1, P2, R1, S1 y A1. Es evidencia de un nodo
              por motor, no una certificación ni una afirmación universal.
            </p>
            <div className="concept-grid">
              {evidenceR7.engines.map((motor) => (
                <article key={motor.id}>
                  <h3>{motorNombre[motor.id]}</h3>
                  <p>Versión {motor.version} · {motor.architecture} · {motor.observations} observaciones.</p>
                </article>
              ))}
            </div>
          </section>
          <section id="experimentos">
            <h2>P1, P2, R1, S1 y A1</h2>
            <p>
              P1 compara lectura; P2 mide amplificación; R1 destruye y
              reconstruye; S1 intenta cruzar ámbitos; A1 verifica productos
              analíticos y recuperación con evidencia.
            </p>
            <div className="manual-code">
              <div>
                <span>Repetición local</span>
              </div>
              <pre>
                <code>
                  make verificar-r7{`\n`}npm run statistics:r7{`\n`}npm run
                  traceability
                </code>
              </pre>
            </div>
            <h3>Comparación pareada de lectura</h3>
            <div className="table-scroll" role="region" aria-label="Resultados pareados R7">
              <table>
                <thead><tr><th>Motor</th><th>N</th><th>Razón mediana</th><th>Diferencia media (ms)</th><th>d<sub>z</sub></th><th>p de Holm</th></tr></thead>
                <tbody>
                  {evidenceR7.comparisons.map((fila) => (
                    <tr key={`${fila.motor}-${fila.n}`}>
                      <td>{motorNombre[fila.motor]}</td><td>{fila.n}</td>
                      <td>{numero(fila["razón_pareada_mediana"])}</td>
                      <td>{numero(fila["diferencia_pareada_media_ms"])}</td>
                      <td>{numero(fila["tamaño_efecto_dz"])}</td>
                      <td>{numero(fila.p_holm, 4)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="callout">
              <strong>Resultado no concluyente:</strong> OpenSearch con N=100 obtuvo
              una diferencia media cercana a cero y p de Holm 0,993. Se publica como
              resultado negativo; no se elimina ni se presenta como mejora.
            </p>
          </section>
          <section id="trazabilidad">
            <h2>Matriz integral</h2>
            <p>
              Cada requisito enlaza patrón, implementación, prueba, resultado,
              amenaza y documento. El archivo JSON puede ser consumido por
              personas, navegadores y herramientas automáticas.
            </p>
            <p>
              <a className="primary" href="/trazabilidad.json">
                Abrir trazabilidad JSON
              </a>
            </p>
          </section>
          <section id="limites">
            <h2>Qué todavía no demuestra</h2>
            <p>
              Las pruebas internas no certifican seguridad exhaustiva,
              productividad humana, rendimiento universal, topologías multinodo ni
              servicios administrados. Continúan pendientes: {evidenceR7.humanPending.join(", ")}.
              La microcomparación de {evidenceR7.alternatives.observations} observaciones
              ocurre en un único proceso Node.js y no demuestra superioridad distribuida.
            </p>
          </section>
        </article>
      </div>
      <footer>
        <b>COBRIA</b>
        <span>Resultados con alcance y versión</span>
        <nav aria-label="Enlaces editoriales"><Link href="/historia">Historia</Link><Link href="/privacidad">Privacidad y uso</Link></nav>
        <a href="/recursos">Descargas</a>
      </footer>
    </main>
  );
}
