/**
 * Pie de página común: marca, tres grupos de enlaces y la línea con autor,
 * lugar y etiqueta de la versión publicada (desde cobria-canonical.ts).
 */
import Link from "next/link";
import { cobria } from "./cobria-canonical";

// Cada grupo es [título, [[ruta, texto], …]]. Para añadir un enlace, agréguelo aquí.
const grupos: [string, [string, string][]][] = [
  ["Aprender", [["/comenzar", "Guía desde cero"], ["/sintomas", "Síntomas"], ["/explorar", "Patrones"], ["/laboratorio", "Laboratorio"]]],
  ["Material", [["/recursos", "Libro y descargas"], ["/mapa", "Mapa del recorrido"], ["/evidencia", "Evidencia"]]],
  ["El proyecto", [["/historia", "Historia"], ["/privacidad", "Privacidad y uso"]]],
];

/** Dibuja el pie. El grupo «El proyecto» recibe una etiqueta propia para que los
 *  lectores de pantalla distingan las tres regiones de navegación. */
export function PiePagina() {
  return <footer className="pie">
    <div className="pie-marca">
      <b>COBRIA</b>
      <p>Aprende a construir programas que se entienden, se prueban y se recuperan, con un proyecto real de Coto Brus.</p>
    </div>
    {grupos.map(([titulo, enlaces]) => <nav className="pie-grupo" key={titulo} aria-label={titulo === "El proyecto" ? "Enlaces editoriales" : titulo}>
      <p className="pie-titulo">{titulo}</p>
      <ul>{enlaces.map(([href, texto]) => <li key={href}><Link href={href}>{texto}</Link></li>)}</ul>
    </nav>)}
    <p className="pie-base"><span>{cobria.identity.author} · {cobria.identity.place}</span><span>{cobria.release.label}</span></p>
  </footer>;
}
