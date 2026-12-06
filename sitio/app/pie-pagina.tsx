import Link from "next/link";
import { cobria } from "./cobria-canonical";

const grupos: [string, [string, string][]][] = [
  ["Aprender", [["/comenzar", "Guía desde cero"], ["/sintomas", "Síntomas"], ["/explorar", "Patrones"], ["/laboratorio", "Laboratorio"]]],
  ["Material", [["/recursos", "Libro y descargas"], ["/mapa", "Mapa del recorrido"], ["/evidencia", "Evidencia"]]],
  ["El proyecto", [["/historia", "Historia"], ["/privacidad", "Privacidad y uso"]]],
];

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
