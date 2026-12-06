"use client";
import { useEffect, useId, useRef, useState } from "react";

export type OpcionSelector = { valor: string; etiqueta: string };

/**
 * Selector propio con el patrón «combobox de solo selección» de WAI-ARIA:
 * se abre con clic, Enter, Espacio o flechas; se recorre con flechas, Inicio y Fin;
 * Enter o Espacio eligen; Escape o Tab cierran sin perder el valor.
 */
export function Selector({ etiqueta, opciones, valor, alCambiar, ocultarEtiqueta = false }: {
  etiqueta: string;
  opciones: OpcionSelector[];
  valor: string;
  alCambiar: (valor: string) => void;
  ocultarEtiqueta?: boolean;
}) {
  const id = useId();
  const [abierto, setAbierto] = useState(false);
  const [activa, setActiva] = useState(0);
  const caja = useRef<HTMLDivElement>(null);
  const lista = useRef<HTMLUListElement>(null);
  const indiceActual = Math.max(0, opciones.findIndex(o => o.valor === valor));
  const actual = opciones[indiceActual];

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: PointerEvent) => { if (!caja.current?.contains(e.target as Node)) setAbierto(false); };
    document.addEventListener("pointerdown", fuera);
    return () => document.removeEventListener("pointerdown", fuera);
  }, [abierto]);

  useEffect(() => {
    if (abierto) lista.current?.querySelector<HTMLElement>(`[data-indice="${activa}"]`)?.scrollIntoView({ block: "nearest" });
  }, [abierto, activa]);

  function abrir() { setActiva(indiceActual); setAbierto(true); }
  function elegir(i: number) { alCambiar(opciones[i].valor); setAbierto(false); }

  function teclado(e: React.KeyboardEvent) {
    const ultimo = opciones.length - 1;
    if (!abierto) {
      if (["Enter", " ", "ArrowDown", "ArrowUp"].includes(e.key)) { e.preventDefault(); abrir(); }
      return;
    }
    if (e.key === "ArrowDown") { e.preventDefault(); setActiva(i => Math.min(ultimo, i + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActiva(i => Math.max(0, i - 1)); }
    else if (e.key === "Home") { e.preventDefault(); setActiva(0); }
    else if (e.key === "End") { e.preventDefault(); setActiva(ultimo); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); elegir(activa); }
    else if (e.key === "Escape") { e.preventDefault(); setAbierto(false); }
    else if (e.key === "Tab") setAbierto(false);
  }

  return <div className="selector" ref={caja} data-abierto={abierto}>
    <span id={`${id}-etiqueta`} className={ocultarEtiqueta ? "sr-only" : "selector-etiqueta"}>{etiqueta}</span>
    <div
      role="combobox"
      tabIndex={0}
      className="selector-boton"
      aria-labelledby={`${id}-etiqueta`}
      aria-haspopup="listbox"
      aria-expanded={abierto}
      aria-controls={`${id}-lista`}
      aria-activedescendant={abierto ? `${id}-op-${activa}` : undefined}
      onClick={() => (abierto ? setAbierto(false) : abrir())}
      onKeyDown={teclado}
    >
      <span className="selector-valor">{actual?.etiqueta}</span>
      <svg className="selector-flecha" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </div>
    <ul role="listbox" id={`${id}-lista`} ref={lista} className="selector-lista" aria-labelledby={`${id}-etiqueta`} hidden={!abierto}>
      {/* El teclado lo atiende el combobox mediante aria-activedescendant (patrón WAI-ARIA). */}
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events */}
      {opciones.map((o, i) => <li
        key={o.valor}
        id={`${id}-op-${i}`}
        data-indice={i}
        role="option"
        aria-selected={o.valor === valor}
        data-activa={i === activa}
        onPointerEnter={() => setActiva(i)}
        onClick={() => elegir(i)}
      >{o.etiqueta}</li>)}
    </ul>
  </div>;
}
