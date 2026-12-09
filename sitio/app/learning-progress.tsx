"use client";
/**
 * «Tu cuaderno de lectura»: marcas personales de lecciones leídas.
 *
 * Las marcas se guardan solo en localStorage del navegador, con la clave que
 * define editorial/ep5/progress.mjs. Nunca se envían a un servidor. Si el
 * navegador bloquea el almacenamiento, se guardan en memoria y duran lo que
 * dure la pestaña. La lógica de leer y alternar marcas es pura y vive en
 * progress.mjs (con sus pruebas); este archivo solo conecta esa lógica con React.
 * La lista de lecciones llega como propiedad desde el servidor (app/lecciones.ts):
 * importar aquí el currículo completo lo enviaría entero al navegador.
 */
import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import type { LeccionDelCurso } from "./lecciones";
import {
  readProgress,
  toggleProgress,
  storageKey,
} from "../../editorial/ep5/progress.mjs";
// Copia en memoria para cuando localStorage no está disponible.
let memory = "";
let memoryOnly = false;
// Evento propio para avisar a todos los componentes de esta pestaña que cambió el avance.
const eventName = "cobria-progreso";
/** Devuelve el texto guardado (o el de memoria) para useSyncExternalStore. */
function snapshot() {
  if (memoryOnly) return memory;
  try {
    return localStorage.getItem(storageKey) ?? "";
  } catch {
    return memory;
  }
}
/** Se suscribe a cambios de esta pestaña (evento propio) y de otras pestañas
 *  (evento «storage»). Devuelve la función que cancela la suscripción. */
function subscribe(notify: () => void) {
  const external = (event: StorageEvent) => {
    if (event.key === storageKey || event.key === null) notify();
  };
  window.addEventListener(eventName, notify);
  window.addEventListener("storage", external);
  return () => {
    window.removeEventListener(eventName, notify);
    window.removeEventListener("storage", external);
  };
}
/** Guarda el avance. Devuelve true si quedó en localStorage y false si solo
 *  quedó en memoria porque el navegador bloqueó el guardado. */
function save(raw: string) {
  memory = raw;
  let persistent = true;
  try {
    if (raw) localStorage.setItem(storageKey, raw);
    else localStorage.removeItem(storageKey);
    memoryOnly = false;
  } catch {
    persistent = false;
    memoryOnly = true;
  }
  window.dispatchEvent(new Event(eventName));
  return persistent;
}
/** Con `lessonId` muestra el botón para marcar esa lección; sin él, muestra el
 *  resumen, el enlace a la siguiente lección pendiente y la opción de borrar. */
export function LearningProgress({ lessons, lessonId }: { lessons: LeccionDelCurso[]; lessonId?: string }) {
  // Identificadores válidos: una marca con un id desconocido (por ejemplo, de una
  // versión anterior) se ignora al leer.
  const allowed = lessons.map((item) => item.id);
  // En el servidor no hay localStorage: se construye con avance vacío ("").
  const raw = useSyncExternalStore(subscribe, snapshot, () => ""),
    completed = readProgress(raw, allowed);
  const [notice, setNotice] = useState("");
  const done = lessonId ? completed.includes(lessonId) : false;
  const next = lessons.find((item) => !completed.includes(item.id));
  // Marca o desmarca la lección actual y avisa si el guardado fue solo temporal.
  function toggle() {
    if (!lessonId) return;
    const persisted = save(toggleProgress(raw, lessonId, allowed));
    setNotice(
      persisted
        ? "Marca guardada solo en este navegador."
        : "El navegador bloqueó el guardado. La marca dura solo durante esta sesión.",
    );
  }
  return (
    <section className="learning-progress" aria-label="Tu avance de lectura">
      <p className="eyebrow">Tu cuaderno de lectura</p>
      <h2>{lessonId ? "¿Terminaste esta lección?" : "Continúa a tu ritmo"}</h2>
      <p>
        {completed.length} de {lessons.length} lecciones marcadas. Son marcas
        personales, no una evaluación ni una certificación.
      </p>
      <progress
        max={lessons.length}
        value={completed.length}
        aria-label="Lecciones marcadas"
      />
      {lessonId ? (
        <button
          className="progress-toggle"
          type="button"
          aria-pressed={done}
          onClick={toggle}
        >
          {done ? "Quitar marca de leída" : "Marcar como leída"}
        </button>
      ) : (
        <p>
          {next ? (
            <Link href={next.href}>Continuar: {next.title}</Link>
          ) : (
            "Has marcado todas las lecciones. Vuelve a los ejercicios para comprobar lo aprendido."
          )}
        </p>
      )}
      <p className="source-note">
        No se envía tu avance al servidor. Puede perderse al borrar los datos
        del navegador; no se sincroniza entre dispositivos.
      </p>
      {!lessonId && (
        <details>
          <summary>Administrar mis marcas</summary>
          <p>
            Se eliminarán únicamente las marcas de lectura COBRIA de este
            navegador.
          </p>
          <button
            type="button"
            onClick={() => {
              const saved = save("");
              setNotice(
                saved
                  ? "Marcas de lectura borradas."
                  : "Marcas de esta sesión borradas; el almacenamiento sigue bloqueado.",
              );
            }}
          >
            Borrar mis marcas
          </button>
        </details>
      )}
      <p role="status" aria-live="polite">
        {notice}
      </p>
    </section>
  );
}
