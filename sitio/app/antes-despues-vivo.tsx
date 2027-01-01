"use client";
// Sección fijada de la portada: al bajar, el código «antes» se tacha y el «después» se escribe línea a línea.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { avanceSeccion, estadoTransicion } from "./transicion-codigo.mjs";

// Datos del patrón de ejemplo ya preparados por la portada (app/page.tsx).
type Ejemplo = { sintoma: string; nombre: string; problema: string; enPalabrasSimples: string; resultadoAntes: string; antes: string[]; despues: string[]; comando: string; href: string };

/** Dibuja la sección fijada. Qué se ve en cada momento lo decide la función pura
 *  estadoTransicion (transicion-codigo.mjs); aquí solo se mide el scroll. */
export function AntesDespuesVivo({ ejemplo }: { ejemplo: Ejemplo }) {
  const seccion = useRef<HTMLElement>(null);
  const panel = useRef<HTMLElement>(null);
  const [estado, setEstado] = useState(() => estadoTransicion(0, ejemplo.despues.length));
  // pausado: la persona detuvo el movimiento; reducido: el sistema pide menos movimiento.
  const [pausado, setPausado] = useState(false);
  const [reducido, setReducido] = useState(false);
  // Escucha la preferencia «reducir movimiento» del sistema y sus cambios en vivo.
  useEffect(() => {
    const consulta = matchMedia("(prefers-reduced-motion: reduce)");
    const actualizar = () => setReducido(consulta.matches);
    actualizar(); consulta.addEventListener("change", actualizar);
    return () => consulta.removeEventListener("change", actualizar);
  }, []);
  // Solo se anima si nadie pidió quietud.
  const animar = !reducido && !pausado;
  // Mide la posición de la sección como máximo una vez por cuadro
  // (requestAnimationFrame) mientras se desplaza o cambia el tamaño de la ventana.
  useEffect(() => {
    if (!animar) return;
    let pedido = 0;
    const medir = () => {
      pedido = 0;
      const r = seccion.current?.getBoundingClientRect();
      if (r) setEstado(estadoTransicion(avanceSeccion(r.top, r.height, innerHeight), ejemplo.despues.length));
    };
    const alDesplazar = () => { if (!pedido) pedido = requestAnimationFrame(medir); };
    pedido = requestAnimationFrame(medir);
    addEventListener("scroll", alDesplazar, { passive: true }); addEventListener("resize", alDesplazar);
    return () => { removeEventListener("scroll", alDesplazar); removeEventListener("resize", alDesplazar); cancelAnimationFrame(pedido); };
  }, [animar, ejemplo.despues.length]);
  // Sin movimiento se muestra el resultado final completo.
  const visible = animar ? estado : estadoTransicion(1, ejemplo.despues.length);
  // fase: «antes», «tachando» o «despues»; --tachado (0 a 1) lo usa el CSS para tachar.
  const fase = visible.fase;
  // --tachado se escribe desde JavaScript (CSSOM) y no como atributo style: la CSP del
  // sitio no permite estilos en línea. Antes de cargar el script, el CSS usa 0.
  useEffect(() => { panel.current?.style.setProperty("--tachado", String(visible.tachado)); }, [visible.tachado]);
  return <section ref={seccion} className={`inicio-fijada${animar ? "" : " sin-movimiento"}`} aria-labelledby="inicio-sintoma">
    <div className="inicio-fijada-interior">
      <div className="inicio-ejemplo-texto">
        <p className="eyebrow">Síntoma</p>
        <h2 id="inicio-sintoma">{ejemplo.sintoma}</h2>
        <p>{ejemplo.problema}</p>
        <p className="inicio-simple"><strong>{ejemplo.nombre}:</strong> {ejemplo.enPalabrasSimples}</p>
        <p className="inicio-comando">Compruébalo: <code>{ejemplo.comando}</code></p>
        <p className="inicio-acciones-ejemplo"><Link href={ejemplo.href}>Ver la ficha completa</Link>{!reducido && <button type="button" onClick={() => setPausado(p => !p)} aria-pressed={pausado}>{pausado ? "Reanudar movimiento" : "Pausar movimiento"}</button>}</p>
      </div>
      <figure ref={panel} className="inicio-panel" data-fase={fase}>
        {/* La palabra «Antes» queda tachada, como en una libreta, cuando aparece «Después».
            Cada rótulo acompaña a su código; en pantallas angostas se ven los dos. */}
        <figcaption><span className="inicio-rotulo-antes">Antes</span>{fase === "despues" && <span className="inicio-rotulo-despues">Después</span>}</figcaption>
        <pre className="inicio-codigo inicio-codigo-antes" aria-label="Código antes">{ejemplo.antes.map((l, i) => <span key={i} className="inicio-linea">{l || " "}</span>)}</pre>
        <p className="inicio-rotulo-angosto" aria-hidden="true">Después</p>
        <pre className="inicio-codigo inicio-codigo-despues" aria-label="Código después">{ejemplo.despues.map((l, i) => <span key={i} className={`inicio-linea${i < visible.mostradas ? " visible" : ""}`}>{l || " "}</span>)}</pre>
        <p className="inicio-resultado">Resultado: {ejemplo.resultadoAntes}</p>
      </figure>
    </div>
  </section>;
}
