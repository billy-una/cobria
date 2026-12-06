import Link from "next/link";
import { SiteFrame } from "./site-frame";
import { cobria } from "./cobria-canonical";
import pedagogy from "../../editorial/curriculum.json";
import enriched from "../public/pattern-catalog.json";
import { EntryPoints } from "./entry-points";
import { AntesDespuesVivo } from "./antes-despues-vivo";

// Portada «Bosque» (6-12-2026): habla primero a quien empieza y muestra el antes y el después de un patrón real.
const modules = pedagogy.modules;
const ejemploSlug = "procesamiento-idempotente";
const patron = enriched.items.find(item => item.slug === ejemploSlug)!;
const sintoma = enriched.sintomas.find(s => s.patrones[0].slug === ejemploSlug)!;
const ejemplo = {
  sintoma: sintoma.sintoma, nombre: patron.nombre, problema: patron.didactica.problema,
  enPalabrasSimples: patron.didactica.enPalabrasSimples, resultadoAntes: patron.didactica.resultadoAntes,
  antes: patron.didactica.codigoAntes.split("\n"), despues: patron.didactica.codigoDespues.split("\n"),
  comando: patron.didactica.comandoPrueba, href: `/patrones/${patron.slug}`
};
const columnas = [
  ["01", "Empieza por lo que te pasa", `${enriched.sintomas.length} síntomas que reconoces, como «se duplicó un registro», te llevan al patrón que lo resuelve.`, "/sintomas"],
  ["02", "Mira el antes y el después", `Cada uno de los ${enriched.items.length} patrones muestra el código que falla y el que funciona, cortos y completos.`, "/explorar"],
  ["03", "Compruébalo tú", "Cada patrón se prueba solo con un comando, sin instalar nada más que Node.js.", "/patrones/procesamiento-idempotente"],
  ["04", "En palabras simples", "Cada patrón cabe en una frase sin jerga, y las palabras técnicas se explican donde aparecen.", "/explorar"],
];
const cifras = [[String(pedagogy.lessonCount), "lecciones"], [String(enriched.items.length), "patrones con antes y después"], [String(enriched.sintomas.length), "síntomas"], [String(pedagogy.labs.length), "laboratorios"]];

export default function Home() {
  return <SiteFrame>
    <section className="inicio-portada" id="home">
      <div className="inicio-portada-texto">
        <p className="eyebrow">De cero a software que se entiende</p>
        <h1 className="inicio-frase"><span>Antes se rompía</span> <span>en silencio.</span> <span className="inicio-resalte">Ahora se prueba.</span></h1>
        <p className="lead">No necesitas ser ingeniero en sistemas. COBRIA te enseña a construir programas que se entienden, se prueban y se recuperan, con un proyecto real: una reserva natural de Coto Brus que registra colibríes.</p>
        <div className="actions"><Link className="primary" href="/comenzar">Empezar desde cero</Link><Link className="secondary" href="/sintomas">Tengo un problema</Link></div>
      </div>
      <figure className="inicio-portada-imagen">
        {/* eslint-disable-next-line @next/next/no-img-element -- Imagen estática con srcset propio; no se usa el optimizador. */}
        <img src="/images/ecosistema-panoramico-1200.webp" srcSet="/images/ecosistema-panoramico-800.webp 800w, /images/ecosistema-panoramico-1200.webp 1200w" sizes="(max-width: 860px) 92vw, 46vw" width={1200} height={800} alt="Ilustración del libro: un árbol del bosque documental con nidos de documentos en sus ramas, un colibrí que lleva un cambio y una persona que lo observa." fetchPriority="high" />
        <figcaption>El bosque documental: las raíces guardan los documentos oficiales; los nidos, las copias para leer.</figcaption>
      </figure>
    </section>

    <AntesDespuesVivo ejemplo={ejemplo} />

    <section className="inicio-columnas" aria-label="Cómo enseña COBRIA">
      {columnas.map(([n, t, d, h]) => <Link className="inicio-columna" href={h} key={n}><span className="inicio-numero">{n}</span><h3>{t}</h3><p>{d}</p></Link>)}
    </section>

    <EntryPoints />

    <section className="inicio-oscuro" aria-labelledby="inicio-verdad">
      <h2 id="inicio-verdad"><span>Un dato.</span> <span>Una verdad.</span> <span>Todo lo demás se lee de ella.</span></h2>
      <p>Es la idea del primer patrón, Objeto canónico, y del resto del libro: que tu programa tenga claro qué copia manda.</p>
      <Link className="inicio-boton-ambar" href="/patrones/objeto-canonico">Ver el primer patrón</Link>
    </section>

    <section className="inicio-cifras" aria-label="COBRIA en cifras">{cifras.map(([n, t]) => <div key={t}><strong>{n}</strong><span>{t}</span></div>)}</section>

    <section className="modules" id="modules"><div className="section-head"><div><p className="eyebrow">El recorrido completo</p><h2>Diecisiete partes, un proyecto conductor.</h2></div><span>{cobria.ecosystem.moduleCount} partes conectadas</span></div><div className="module-grid">{modules.map((item) => <Link className="module-card" href={item.route} key={item.number}><b>{item.number}</b><div><h3>{item.title}</h3><p>{item.intro}</p></div><span aria-hidden="true">→</span></Link>)}</div></section>

    <section className="inicio-cierre"><h2>Empieza con una observación, una regla y una prueba.</h2><Link className="primary" href="/comenzar">Empezar desde cero</Link></section>
  </SiteFrame>;
}
