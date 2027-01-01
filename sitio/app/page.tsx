// Ruta /: portada. Presenta el método con un ejemplo real «antes y después»,
// cómo se aprende aquí, cifras del curso y las entradas por necesidad.
import { cobria } from "./cobria-canonical";
import Link from "next/link";
import { SiteFrame } from "./site-frame";
import pedagogy from "../../editorial/curriculum.json";
import enriched from "../public/pattern-catalog.json";
import { EntryPoints } from "./entry-points";
import { AntesDespuesVivo } from "./antes-despues-vivo";

// Portada «Bosque» (6-12-2026): habla primero a quien empieza y muestra el antes y el después de un patrón real.
const modules = pedagogy.modules;
// Patrón que protagoniza la portada. Debe existir en pattern-catalog.json y ser el
// primer patrón de algún síntoma; si no, el «!» hace fallar la construcción.
const ejemploSlug = "procesamiento-idempotente";
const patron = enriched.items.find(item => item.slug === ejemploSlug)!;
const sintoma = enriched.sintomas.find(s => s.patrones[0].slug === ejemploSlug)!;
// Datos que necesita AntesDespuesVivo; el código se parte en líneas para animarlo.
const ejemplo = {
  sintoma: sintoma.sintoma, nombre: patron.nombre, problema: patron.didactica.problema,
  enPalabrasSimples: patron.didactica.enPalabrasSimples, resultadoAntes: patron.didactica.resultadoAntes,
  antes: patron.didactica.codigoAntes.split("\n"), despues: patron.didactica.codigoDespues.split("\n"),
  comando: patron.didactica.comandoPrueba, href: `/patrones/${patron.slug}`
};
// Formas de aprender de la portada: [título, texto, ruta]. No son pasos en orden, por eso no llevan número.
const maneras = [
  ["Empieza por lo que te pasa", `${enriched.sintomas.length} síntomas que reconoces, como «se duplicó un registro», te llevan al patrón que lo resuelve.`, "/sintomas"],
  ["Mira el antes y el después", `Cada uno de los ${enriched.items.length} patrones muestra el código que falla y el que funciona, cortos y completos.`, "/explorar"],
  ["Compruébalo tú", "Cada patrón se prueba solo con un comando, sin instalar nada más que Node.js.", "/patrones/procesamiento-idempotente"],
  ["En palabras simples", "Cada patrón cabe en una frase sin jerga, y las palabras técnicas se explican donde aparecen.", "/explorar"],
];
// Cifras calculadas desde los datos: nunca se escriben a mano.
const cifras = [[cobria.ecosystem.moduleCount, "partes"], [String(pedagogy.lessonCount), "lecciones"], [String(enriched.items.length), "patrones con antes y después"], [String(enriched.sintomas.length), "síntomas"], [String(pedagogy.labs.length), "laboratorios"]];

export default function Home() {
  return <SiteFrame>
    <section className="inicio-portada" id="home">
      <div className="inicio-portada-texto">
        <p className="eyebrow">De cero a software que se entiende</p>
        <h1 className="inicio-frase"><span className="inicio-tachada">Antes se rompía</span> <span className="inicio-tachada">en silencio.</span> <span>Ahora se prueba.</span></h1>
        <p className="lead">No necesitas ser ingeniero en sistemas. COBRIA te enseña a construir programas que se entienden, se prueban y se recuperan, con un proyecto real: una reserva natural de Coto Brus que registra colibríes.</p>
        <div className="actions"><Link className="primary" href="/comenzar">Empezar desde cero</Link><Link className="secondary" href="/sintomas">Tengo un problema</Link></div>
      </div>
    </section>

    <AntesDespuesVivo ejemplo={ejemplo} />

    <section className="inicio-maneras" aria-labelledby="inicio-maneras-titulo">
      <h2 id="inicio-maneras-titulo">Cómo se aprende aquí</h2>
      <ul className="renglones">{maneras.map(([t, d, h]) => <li key={t}><Link href={h}><strong>{t}</strong><span>{d}</span></Link></li>)}</ul>
    </section>

    <EntryPoints />

    <section className="inicio-oscuro" aria-labelledby="inicio-verdad">
      <h2 id="inicio-verdad"><span>Un dato.</span> <span>Una verdad.</span> <span>Todo lo demás se lee de ella.</span></h2>
      <p>Es la idea del primer patrón, Objeto canónico, y del resto del libro: que tu programa tenga claro qué copia manda.</p>
      <Link className="inicio-boton-ambar" href="/patrones/objeto-canonico">Ver el primer patrón</Link>
      <ul className="inicio-cifras" aria-label="COBRIA en cifras">{cifras.map(([n, t]) => <li key={t}><strong>{n}</strong> {t}</li>)}</ul>
    </section>

    <section className="recorrido" id="modules" aria-labelledby="recorrido-titulo">
      <div className="recorrido-cabeza"><h2 id="recorrido-titulo">Diecisiete partes, un solo proyecto.</h2><p>La senda va de tu primera terminal a una entrega con evidencia. Puedes entrar por cualquier parte.</p></div>
      <ol className="senda">{modules.map((item) => <li key={item.number}><Link href={item.route}><span className="senda-numero">{item.number}</span><strong>{item.title}</strong><span className="senda-texto">{item.intro}</span></Link></li>)}</ol>
    </section>

    <section className="inicio-cierre"><h2>Empieza con una observación, una regla y una prueba.</h2><Link className="primary" href="/comenzar">Empezar desde cero</Link></section>
  </SiteFrame>;
}
