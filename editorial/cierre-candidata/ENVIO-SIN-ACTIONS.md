# Análisis: enviar a GitHub sin disparar los workflows (D16)

**Fecha:** 28 de noviembre de 2026. **Estado:** decidido por Billy el 30 de noviembre de 2026 (ver [Decisión de Billy](#decisión-de-billy)).
No se ha enviado nada ni se ha consultado o cambiado ningún ajuste de GitHub Actions.

## Situación comprobada

- **Repositorio remoto:** `billy-una/cobria`, **público**. Rama por defecto `main`, en `10a1601`.
  Hay además `hardening-phase-0-1` y una solicitud de cambios abierta (`refs/pull/1`).
- **Sin enviar:** 7 commits en la línea de trabajo. `main` local va 4 por delante
  (`3a62a1a`…`3968ad0`), y `elw21-p2-fuentes` añade `1716028`, `52148ba` y `b9053d2`. Las ramas
  `respaldo/*` guardan otros 26 commits de historia anterior que nunca se envió. Las siete ramas
  `claude/*` son de otras sesiones y apuntan a `3968ad0`.
- **Copias:** esos commits solo existen en esta computadora, que ya perdió archivos ignorados
  (`output/review/`).

| Workflow | Disparadores | Riesgo al enviar |
|---|---|---|
| `ci.yml` | `push` y `pull_request` sin filtros; `workflow_dispatch` | Se ejecuta en cualquier rama o etiqueta enviada. Usa el secreto `COBRIA_REFERENCE_TOKEN` para leer repositorios de referencia |
| `portable.yml` | `push`, `pull_request` y `workflow_dispatch` sin filtros | Se ejecuta en cualquier envío |
| `delivery-gates.yml` | Solo `workflow_dispatch` | Un envío no lo activa. Tiene ambientes `preview`, `staging` y `production` |

## Qué dice la documentación oficial

Consultada el 28 de noviembre de 2026 en docs.github.com: omitir ejecuciones, deshabilitar un
workflow, ajustes de Actions del repositorio y eventos `push`.

1. **Cadenas de omisión:** `[skip ci]`, `[ci skip]`, `[no ci]`, `[skip actions]` y `[actions skip]`
   en el mensaje, o el trailer `skip-checks: true`. Solo valen para `push` y `pull_request`.
2. **Huecos de la documentación:** no aclara qué commit se mira cuando un envío lleva varios, ni
   qué pasa al enviar una etiqueta o crear una rama en un commit existente. Un `push` sin filtros
   sí se activa con etiquetas.
3. **Comprobaciones obligatorias:** si una ejecución se omite, quedan en «Pending» y bloquean la
   fusión de una solicitud de cambios que las exija.
4. **Deshabilitar un workflow:** pestaña Actions → workflow → «Disable workflow», o
   `gh workflow disable`. Sirve para que deje de activarse; no cancela ejecuciones existentes.
5. **Deshabilitar Actions en el repositorio:** Settings → Actions → General → «Actions
   permissions». La documentación dice que entonces no se ejecuta ningún workflow.

## Opciones

| Opción | Qué hace | A favor | En contra |
|---|---|---|---|
| **A. Copia local con `git bundle`** | Guarda todas las ramas y etiquetas en un solo archivo, por ejemplo en el volumen cifrado | No toca GitHub ni Actions; resuelve ya el riesgo de pérdida | No sincroniza GitHub ni comparte nada |
| **B. Deshabilitar Actions en el repositorio y luego enviar** | Billy cambia el ajuste y después se envía | La documentación lo cubre: no se ejecuta ningún workflow. Vale para ramas y etiquetas | Exige tocar un ajuste de Actions, que hoy la política evita. Con Actions deshabilitado no hay ninguna CI remota |
| C. Deshabilitar solo `ci.yml` y `portable.yml` | Igual, por workflow | Conserva `delivery-gates.yml` disponible a mano | Igual que B, y además un workflow nuevo o renombrado se activaría |
| D. Commit vacío con `[skip ci]` encima | Se envía con el mensaje de omisión en el último commit | No cambia ajustes | La documentación no garantiza qué commit se mira, ni cubre etiquetas ni ramas nuevas. Un error dispara la CI y usa el secreto |
| E. Quitar los workflows en un commit | El commit enviado no contiene `.github/workflows/` | No cambia ajustes | Cambia la política del repositorio (`AGENTS.md`: workflows sin modificar). Depende de que GitHub lea los workflows del commit enviado, algo que no se comprobó aquí |

## Recomendación

1. **Ahora:** opción A, en este orden.
   1. Crear el archivo: `git bundle create <destino>/cobria-AAAAMMDD.bundle --all`.
   2. Comprobarlo: `git bundle verify <destino>/cobria-AAAAMMDD.bundle`.
   3. Anotar su SHA-256.
   4. Comprobar que se restaura con `git clone` en una carpeta temporal.
2. **Para sincronizar GitHub:** opción B, hecha por Billy. Antes de enviar hay que resolver los
   puntos de la sección siguiente. D y E se desaconsejan: D por los huecos de la documentación y
   E porque cambia la política del proyecto.

## Antes de enviar: decisiones de Billy

| Pregunta | Por qué importa |
|---|---|
| ¿Qué ramas se envían? | `main` necesita primero recibir `elw21-p2-fuentes` (avance rápido). Las `respaldo/*` añadirían 26 commits de historia antigua al repositorio público. Las `claude/*` no deberían enviarse |
| ¿Se publica todo el contenido de esos commits? | El repositorio es público. Quedarían visibles el plan de cierre, la auditoría, tus preferencias D1–D9 y la designación como coordinador, aunque no contienen datos de participantes |
| ¿Hay protección de rama en `main`? | Si exige comprobaciones, pueden quedar en «Pending» con Actions deshabilitado |
| ¿Se crea la etiqueta rc2 (D15)? | Una etiqueta también es un envío |
| ¿Cuándo se vuelve a habilitar Actions? | Si se habilita, el siguiente envío vuelve a ejecutar `ci.yml` con el secreto |

## Comprobación posterior sin consultar Actions

`git ls-remote origin` confirma que los SHA del remoto coinciden con los locales. Saber si
alguna ejecución llegó a lanzarse exigiría mirar la pestaña Actions; eso queda a decisión de
Billy, porque la política actual pide no consultarla.

## Decisión de Billy

Tomada el 30 de noviembre de 2026.

- **Mecanismo:** opción B. Billy deshabilita GitHub Actions en el repositorio (Settings →
  Actions → General → «Actions permissions») y confirma por escrito que lo hizo. La automatización
  local no consulta ni cambia ese ajuste. Billy confirmó el 30 de noviembre de 2026 que GitHub se usa
  solo como repositorio: Actions permanece deshabilitado y no se vuelve a habilitar.
- **Contenido:** Billy acepta que lo enviado sea público: plan de cierre, auditoría, preferencias
  D1–D9, designación como coordinador y su correo institucional como autor, que ya figura en
  commits públicos. No hay datos de participantes.
- **Referencias que se envían**, siempre con refspecs explícitos y nunca con `--all`, `--tags` ni
  `--force`:
  - `main`, tras avanzar en rápido hasta `elw21-p2-fuentes`;
  - `elw21-p2-fuentes`;
  - `respaldo/antes-consolidacion-20261102`, `respaldo/ep10-licencia-20261028` y
    `respaldo/ep10-local-20261028`;
  - la etiqueta `ecosistema-1.0.0-rc2`.
- **No se envían** las ramas `claude/*`.

### Procedimiento tras la confirmación

1. Comprobar que el árbol está limpio y que `origin/main` sigue en `10a1601`
   (`git ls-remote origin`); si cambió, detenerse.
2. Avanzar `main` sin reescribir: `git fetch . elw21-p2-fuentes:main`, que rechaza lo que no sea
   avance rápido.
3. Enviar en una sola orden:
   `git push origin main elw21-p2-fuentes respaldo/antes-consolidacion-20261102 respaldo/ep10-licencia-20261028 respaldo/ep10-local-20261028 refs/tags/ecosistema-1.0.0-rc2`.
   Si GitHub rechaza una referencia (por ejemplo, por protección de rama), detenerse e informar;
   no reintentar con otras opciones.
4. Comprobar con `git ls-remote origin` que cada SHA remoto coincide con el local.
5. Registrar el resultado en el plan. Saber si alguna ejecución llegó a lanzarse exige mirar la
   pestaña Actions, y eso queda en manos de Billy.
