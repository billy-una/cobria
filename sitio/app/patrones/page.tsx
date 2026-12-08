// Ruta /patrones: índice de patrones agrupados por familia.
// catalogo.json da nombre, familia y tipo; pattern-catalog.json añade la frase «para qué sirve».
import type { Metadata } from "next";
import Link from "next/link";
import catalog from "../../public/catalogo.json";
import enriched from "../../public/pattern-catalog.json";
import { SiteFrame } from "../site-frame";

export const metadata: Metadata = {
  title: "Patrones · COBRIA",
  description: "Los patrones de COBRIA agrupados por familia, cada uno explicado en una frase.",
  alternates: { canonical: "/patrones" },
};

// Índice de lectura: agrupa las fichas por familia en el orden del catálogo y muestra
// para qué sirve cada una. La búsqueda libre sigue en /explorar.
const familias = [...new Set(catalog.items.map(item => item.familia))].map(familia => ({
  familia,
  patrones: catalog.items.filter(item => item.familia === familia).map(item => ({
    ...item,
    paraQueSirve: enriched.items.find(detalle => detalle.id === item.id)?.didactica.paraQueSirve ?? item.proposito,
  })),
}));

export default function Patrones() {
  return <SiteFrame><div className="page-shell patrones-indice">
    <header><p className="eyebrow">Catálogo</p><h1>Los {catalog.items.length} patrones</h1><p className="lead">Cada patrón resuelve un problema que aparece una y otra vez al guardar, leer y reconstruir datos. Están agrupados por familia; abre uno para ver el problema, la solución y cómo comprobarla.</p>
      <p className="patrones-atajos"><Link className="secondary" href="/sintomas">¿No sabes cuál? Empieza por el síntoma</Link><Link className="secondary" href="/explorar">Buscar por palabra</Link></p></header>
    <nav className="patrones-familias" aria-label="Familias de patrones"><ul>{familias.map(({ familia, patrones }, i) => <li key={familia}><a href={`#familia-${i + 1}`}>{familia} <span>{patrones.length}</span></a></li>)}</ul></nav>
    {familias.map(({ familia, patrones }, i) => <section key={familia} id={`familia-${i + 1}`} aria-labelledby={`titulo-familia-${i + 1}`}>
      <h2 id={`titulo-familia-${i + 1}`}>{familia}</h2>
      <ul className="patrones-tarjetas">{patrones.map(patron => <li key={patron.slug}><Link className="search-card patron-tarjeta" href={`/patrones/${patron.slug}`}>
        <span className="patron-numero">{String(patron.id).padStart(2, "0")}</span>
        <span className="patron-tipo">{patron.tipo}</span>
        <strong>{patron.nombre}</strong>
        <span className="patron-frase">{patron.paraQueSirve}</span>
      </Link></li>)}</ul>
    </section>)}
  </div></SiteFrame>;
}
