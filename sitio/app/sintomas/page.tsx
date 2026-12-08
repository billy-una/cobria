// Ruta /sintomas: problemas reconocibles y los patrones por los que conviene empezar.
// Datos: public/pattern-catalog.json (generado por replication/scripts/generate-pattern-catalog.mjs).
import type { Metadata } from "next";
import Link from "next/link";
import enriched from "../../public/pattern-catalog.json";
import { SiteFrame } from "../site-frame";

export const metadata: Metadata = {
  title: "Síntomas · COBRIA",
  description: "Problemas que se reconocen en un sistema documental y el patrón COBRIA por el que conviene empezar.",
  alternates: { canonical: "/sintomas" }
};

// Cada síntoma parte de algo que la persona reconoce y lleva a los patrones que lo resuelven.
export default function SintomasPage() {
  // Traduce el slug de un patrón a su nombre visible; si falta, muestra el slug.
  const nombre = (slug: string) => enriched.items.find(item => item.slug === slug)?.nombre ?? slug;
  return <SiteFrame><div className="page-shell symptoms-page">
    <nav className="breadcrumbs" aria-label="Ruta"><Link href="/">Inicio</Link><span>/</span><Link href="/patrones">Patrones</Link><span>/</span><strong>Síntomas</strong></nav>
    <header><p className="eyebrow">Empezar por el problema</p><h1>¿Qué le pasa a tu sistema?</h1><p className="lead">Busca el síntoma que reconoces, responde la pregunta y empieza por el primer patrón de la lista. Cada patrón tiene un ejemplo «antes y después» con pruebas.</p></header>
    <ul className="symptom-index">{enriched.sintomas.map(x => <li key={x.slug}><a href={`#${x.slug}`}>{x.sintoma}</a></li>)}</ul>
    {enriched.sintomas.map(x => <section className="symptom-card" id={x.slug} key={x.slug}>
      <h2>{x.sintoma}</h2>
      <p>{x.comoSeVe}</p>
      <p className="symptom-question"><strong>¿Es tu caso?</strong> {x.pregunta}</p>
      <ol>{x.patrones.map(p => <li key={p.slug}><Link href={`/patrones/${p.slug}`}>{nombre(p.slug)}</Link>: {p.porque}</li>)}</ol>
      <p className="symptom-start">Empieza por <Link href={`/patrones/${x.patrones[0].slug}`}>{nombre(x.patrones[0].slug)}</Link>.</p>
    </section>)}
    <p><Link className="primary pattern-return" href="/patrones">Ver los patrones</Link></p>
  </div></SiteFrame>;
}
