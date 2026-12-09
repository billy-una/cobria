"use client";
/**
 * Lista de /laboratorio con búsqueda, filtro por módulo y marca personal de «hecho».
 * Los laboratorios y los módulos llegan como propiedades desde page.tsx (servidor),
 * para no enviar al navegador el currículo completo.
 * Las marcas se guardan en localStorage con la clave `storageKey`; nunca salen
 * del navegador (ver /privacidad).
 */
import { useEffect, useState } from "react";
import { CopyCode } from "../copy-code";
import { SiteFrame } from "../site-frame";
import { Selector } from "../selector";

// Clave de almacenamiento; cambiar el sufijo de versión descarta marcas antiguas.
const storageKey = "cobria-laboratorios-1.0";

export type Laboratorio = { id: string; module: string; title: string; objective: string; steps: string[]; expected: string; prerequisites: string[]; command: string; verificationScope: string; solution: string };
export type Modulo = { key: string; title: string };

export function Laboratorios({ todos, modulos }: { todos: Laboratorio[]; modulos: Modulo[] }) {
  const [done, setDone] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [selectedModule, setSelectedModule] = useState("todos");
  const [storageNotice, setStorageNotice] = useState("");
  // Lee las marcas después del primer dibujo (el servidor no tiene localStorage).
  // Descarta textos enormes, JSON inválido e ids de laboratorios que ya no existen.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = localStorage.getItem(storageKey) ?? "[]";
        const value = raw.length <= 64000 ? JSON.parse(raw) : [];
        setDone(
          Array.isArray(value)
            ? [
                ...new Set(
                  value.filter(
                    (id) =>
                      typeof id === "string" &&
                      todos.some((lab) => lab.id === id),
                  ),
                ),
              ]
            : [],
        );
      } catch {
        setDone([]);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [todos]);
  const modules = modulos;
  // Filtra por módulo y por texto (id, título u objetivo, sin distinguir mayúsculas).
  const labs = todos.filter(
    (lab) =>
      (selectedModule === "todos" || lab.module === selectedModule) &&
      `${lab.id} ${lab.title} ${lab.objective}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  // Marca o desmarca un laboratorio y avisa si el navegador no permitió guardarlo.
  const toggle = (id: string) => {
    const next = done.includes(id)
      ? done.filter((item) => item !== id)
      : [...done, id];
    setDone(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setStorageNotice(
        "Marca personal guardada en este navegador; no es evaluación automática.",
      );
    } catch {
      setStorageNotice(
        "El almacenamiento está bloqueado. La marca se conserva solo durante esta visita.",
      );
    }
  };
  return (
    <SiteFrame>
      <div className="page-shell">
        <header>
          <p className="eyebrow">Cuaderno interactivo</p>
          <h1>Treinta laboratorios para aprender haciendo.</h1>
          <p className="lead">
            Cada práctica conecta una decisión con un fallo, un resultado
            esperado, un comando y una solución orientativa. El progreso se
            conserva únicamente en este navegador.
          </p>
        </header>
        <div className="search-controls">
          <label>
            <span className="sr-only">Buscar laboratorios</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar por problema o resultado…"
            />
          </label>
          <Selector
            etiqueta="Módulo"
            ocultarEtiqueta
            valor={selectedModule}
            alCambiar={setSelectedModule}
            opciones={[{ valor: "todos", etiqueta: "Todos los módulos" }, ...modules.map((item) => ({ valor: item.key, etiqueta: item.title }))]}
          />
        </div>
        <p className="search-count" aria-live="polite">
          {done.length} de {todos.length} laboratorios marcados por ti
        </p>
        <p role="status" aria-live="polite">{storageNotice}</p>
        <section className="lab-catalog">
          {labs.map((lab, index) => (
            <article
              className="lab-card"
              id={lab.id.toLowerCase()}
              key={lab.id}
            >
              <div className="lab-card-head">
                <p className="eyebrow">
                  {lab.id} ·{" "}
                  {
                    modulos.find((item) => item.key === lab.module)
                      ?.title
                  }
                </p>
                <label className="lab-check">
                  <input
                    type="checkbox"
                    checked={done.includes(lab.id)}
                    onChange={() => toggle(lab.id)}
                  />
                  <span>
                    {done.includes(lab.id)
                      ? "Completado"
                      : "Marcar cuando exista evidencia"}
                  </span>
                </label>
              </div>
              <h2>{lab.title}</h2>
              <p>{lab.objective}</p>
              <h3>Procedimiento</h3>
              <ol>
                {lab.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              <div className="lesson-proof">
                <strong>Resultado esperado</strong>
                <span>{lab.expected}</span>
              </div>
              <p>
                <strong>Directorio:</strong> raíz de COBRIA
              </p>
              <p>{lab.prerequisites.join(" ")}</p>
              <CopyCode code={lab.command} />
              <p>{lab.verificationScope}</p>
              <details>
                <summary>Mostrar solución orientativa</summary>
                <p>{lab.solution}</p>
              </details>
              <small>
                Laboratorio {index + 1} de {labs.length} en este filtro.
              </small>
            </article>
          ))}
        </section>
      </div>
    </SiteFrame>
  );
}
