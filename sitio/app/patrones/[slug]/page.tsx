import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import catalog from "../../../public/catalogo.json";
import { CopyCode } from "../../copy-code";
import { SiteFrame } from "../../site-frame";

type Props = { params: Promise<{ slug: string }> };
const findPattern = (slug: string) => catalog.items.find(item => item.slug === slug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const pattern = findPattern((await params).slug);
  if (!pattern) return { title: "Patrón no encontrado · COBRIA" };
  return { title: `${pattern.nombre} · Patrón COBRIA`, description: pattern.proposito, alternates: { canonical: `/patrones/${pattern.slug}` } };
}

export default async function PatternPage({ params }: Props) {
  const pattern = findPattern((await params).slug);
  if (!pattern) notFound();
  return <SiteFrame><div className="page-shell pattern-detail"><nav className="breadcrumbs" aria-label="Ruta"><Link href="/">Inicio</Link><span>/</span><Link href="/explorar">Patrones</Link><span>/</span><strong>{pattern.nombre}</strong></nav><article><header><p className="eyebrow">{pattern.familia} · Patrón {String(pattern.id).padStart(2,"0")}</p><h1>{pattern.nombre}</h1><p className="lead">{pattern.proposito}</p></header><section><h2>Problema que resuelve</h2><p>{pattern.problema}</p></section><section className="pattern-analogy"><h2>Analogía</h2><p>{pattern.analogia}</p></section><section><h2>Solución y contrato</h2><p>{pattern.solucion}</p><CopyCode code={pattern.contrato}/></section><section><h2>Cuándo aplicarlo</h2><p>{pattern.aplicacion}</p></section><section><h2>Práctica guiada</h2><p>{pattern.ejercicio}</p><ol><li>Prepare un caso válido.</li><li>Provoque un fallo controlado.</li><li>Conserve la evidencia.</li></ol></section><section><h2>Métricas y relaciones</h2><p>{pattern.metricas}</p><h3>Patrones relacionados</h3><ul>{pattern.relaciones.map(name=><li key={name}>{name}</li>)}</ul></section><p><Link className="primary pattern-return" href="/explorar">Volver al catálogo interactivo</Link></p></article></div></SiteFrame>;
}
