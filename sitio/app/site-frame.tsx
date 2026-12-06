import { PiePagina } from "./pie-pagina";
import Link from "next/link";

export function SiteFrame({ children }: { children: React.ReactNode }) {
  return <main id="contenido"><header className="nav"><Link className="brand" href="/">COBRIA <span>guía de software</span></Link><nav aria-label="Navegación principal"><Link href="/">Inicio</Link><Link href="/comenzar">Guía</Link><Link href="/sintomas">Síntomas</Link><Link href="/patrones">Patrones</Link><Link href="/laboratorio">Laboratorio</Link><Link href="/recursos">Recursos</Link><Link className="nav-buscar" href="/explorar" aria-label="Buscar en todo COBRIA" title="Buscar"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.2"/><path d="M15.5 15.5L21 21" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/></svg></Link></nav></header>{children}<PiePagina/></main>;
}
