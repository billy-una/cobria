// Ruta /patrones/<slug>: ficha completa de un patrón. Se genera una página estática por patrón.
// La misma ficha existe en HTML puro (public/patrones/<slug>/index.html), generada por
// scripts/generate-search-pages.mjs para lectores sin JavaScript.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import catalog from "../../../public/catalogo.json";
import enriched from "../../../public/pattern-catalog.json";
import { CopyCode } from "../../copy-code";
import { SiteFrame } from "../../site-frame";

// En el App Router los parámetros de la ruta llegan como promesa.
type Props = { params: Promise<{ slug: string }> };
const findPattern = (slug: string) => catalog.items.find(item => item.slug === slug);

/** Título, descripción y URL canónica de la ficha; si el patrón no existe, un título de error. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const pattern = findPattern((await params).slug);
  if (!pattern) return { title: "Patrón no encontrado · COBRIA" };
  return { title: `${pattern.nombre} · Patrón COBRIA`, description: pattern.proposito, alternates: { canonical: `/patrones/${pattern.slug}` } };
}

// Ficha en orden fijo: para qué sirve, problema (antes), solución (después y diagrama), analogía,
// cuándo usarlo, pasos, pros y contras, cómo comprobarlo, relacionados y límites.
export default async function PatternPage({ params }: Props) {
  const pattern = findPattern((await params).slug);
  if (!pattern) notFound();
  const detail = enriched.items.find(item => item.id === pattern.id)!;
  const d = detail.didactica;
  // Une pros y contras en filas de tabla; la lista más corta se completa con celdas vacías.
  const filas = Array.from({ length: Math.max(d.pros.length, d.contras.length) }, (_, i) => [d.pros[i] ?? "", d.contras[i] ?? ""]);
  return <SiteFrame><div className="page-shell pattern-detail"><nav className="breadcrumbs" aria-label="Ruta"><Link href="/">Inicio</Link><span>/</span><Link href="/patrones">Patrones</Link><span>/</span><strong>{pattern.nombre}</strong></nav><article>
    <header><p className="eyebrow">{pattern.familia} · Patrón {String(pattern.id).padStart(2,"0")}</p><h1>{pattern.nombre}</h1><p className="lead">{d.paraQueSirve}</p><p className="pattern-plain"><strong>En palabras simples:</strong> {d.enPalabrasSimples}</p><p className="pattern-type"><strong>Tipo: {detail.tipo}.</strong> {detail.tipoDescripcion}</p></header>
    {d.terminos.length > 0 && <aside className="pattern-terms" aria-label="Palabras de esta ficha"><h2>Palabras de esta ficha</h2><dl>{d.terminos.map(t => <div key={t.termino}><dt>{t.termino}</dt><dd>{t.significado}</dd></div>)}</dl></aside>}
    <section><h2>El problema</h2><p>{d.problema}</p><h3>Antes</h3><CopyCode code={d.codigoAntes}/><p className="pattern-result"><strong>Resultado:</strong> {d.resultadoAntes}</p></section>
    <section><h2>La solución</h2><p>{d.solucion}</p><h3>Después</h3><CopyCode code={d.codigoDespues}/><figure className="pattern-diagram">
      {/* eslint-disable-next-line @next/next/no-img-element -- SVG estático generado; no requiere optimización. */}
      <img src={d.diagrama} alt={d.diagramaDescripcion} loading="lazy"/><figcaption>Estructura del patrón: los números siguen el recorrido de un cambio.</figcaption></figure><h3>Contrato</h3><CopyCode code={pattern.contrato}/></section>
    <section className="pattern-analogy"><h2>Analogía</h2><p>{pattern.analogia}</p></section>
    <section><h2>Cuándo usarlo</h2><p>{detail.cuandoUsar}</p><h3>Cuándo no usarlo</h3><p>{detail.cuandoEvitar}</p><h3>Alternativa más sencilla</h3><p>{detail.decision.alternativa}. {detail.decision.criterio}</p></section>
    <section><h2>Cómo aplicarlo, paso a paso</h2><ol>{d.pasos.map(paso => <li key={paso}>{paso}</li>)}</ol></section>
    <section><h2>Pros y contras</h2><table className="pattern-tradeoffs"><thead><tr><th scope="col">A favor</th><th scope="col">En contra</th></tr></thead><tbody>{filas.map(([pro, contra]) => <tr key={pro + contra}><td>{pro}</td><td>{contra}</td></tr>)}</tbody></table><p><strong>Qué medir:</strong> {d.medir}</p></section>
    <section aria-label="Evidencia ejecutable del patrón"><h2>Cómo comprobarlo</h2><p>Desde la raíz del repositorio, con Node.js 22.13 o superior y sin instalar dependencias, ejecuta solo las pruebas de este patrón. Debe terminar con <code>fail 0</code>: la prueba «antes» muestra el problema y las pruebas «después», la solución.</p><h3>Solo este patrón</h3><CopyCode code={d.comandoPrueba}/><h3>Practica</h3><p>{pattern.ejercicio}</p>
      <details className="pattern-evidence"><summary>Ver la evidencia completa del proyecto</summary><h3>Ejemplo ejecutable del proyecto completo</h3><p>{detail.autoridad}</p><p>{detail.ejemplo.escena}: {detail.ejemplo.problema}</p><p>La instalación requiere acceso al registro de paquetes. Resultado esperado: casos conformes y adversos de los treinta patrones y regresiones PC1 aprobados; el comando indica el conteo vigente. Los fragmentos usan tipos y ayudantes del proyecto completo.</p><CopyCode code={"npm ci --prefix replication\nnpm test --prefix replication/examples/patterns-r4"}/>{Object.entries(detail.codigo).map(([language, code]) => <section key={language}><h4>{language}</h4><CopyCode code={code}/></section>)}
      <h3>Entrada conforme y resultado esperado</h3><CopyCode code={JSON.stringify(detail.ejemplo.pruebaPositiva, null, 2)}/><h3>Entrada adversa y rechazo o abstención esperados</h3><CopyCode code={JSON.stringify(detail.ejemplo.pruebaNegativa, null, 2)}/></details></section>
    <section><h2>Síntomas que llevan aquí</h2><ul>{d.sintomas.map(x => <li key={x.slug}><Link href={`/sintomas#${x.slug}`}>{x.sintoma}</Link></li>)}</ul></section>
    <section><h2>Relacionados, y en qué se diferencian</h2><ul>{d.relacionados.map(r => { const match = catalog.items.find(item => item.nombre === r.nombre); return <li key={r.nombre}>{match ? <Link href={`/patrones/${match.slug}`}>{r.nombre}</Link> : r.nombre}: {r.diferencia}</li>; })}</ul></section>
    <section><h2>Límites</h2><p>{d.limites}</p><h3>Límite de esta demostración</h3><p>{detail.decision.limite}</p></section>
    <p><Link className="primary pattern-return" href="/patrones">Volver a los patrones</Link></p></article></div></SiteFrame>;
}
