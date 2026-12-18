# Trabajo en equipo con git: ramas, revisión y liberación

Programar solo con una rama funciona hasta que llegan dos personas o un usuario real. Luego
aparecen los problemas: alguien sube un cambio a medias, otra persona borra historia con un
`push --force`, nadie sabe qué versión está en producción y el defecto de ayer no se puede
deshacer sin arrastrar lo bueno. Esta guía enseña una forma de trabajo con git para un
equipo pequeño. Es una práctica, no un contrato (decisión D2 de la fase 38).

Responsable: Billy Jak Cordero Porras. Versión local: 0.1.0, propuesta independiente.
Esta guía no amplía Core 1.0.

## 1. Ramas permanentes y ramas de trabajo

| Rama | Para qué | Quién escribe |
|---|---|---|
| `main` | Lo que está liberado o listo para liberar | Solo por fusión revisada |
| Rama de trabajo (`ventas-reembolso-parcial`) | Un cambio con un propósito | Su autor |
| Rama de liberación (`liberacion-2026-12`) | Estabilizar una versión mientras `main` sigue | Solo correcciones |

Una rama de trabajo vive poco (días, no meses) y se actualiza desde `main` con frecuencia,
para que el conflicto aparezca pequeño. El nombre dice qué hace, no quién la hizo.

## 2. La solicitud de cambio

Cada rama llega a `main` por una solicitud de cambio («pull request» o «merge request»). Su
descripción dice tres cosas: qué problema resuelve, cómo se probó y qué queda fuera. Antes
de pedir la revisión, el autor corre la puerta local del proyecto. En COBRIA es
`make verificar`. El resultado se informa tal como salió; una comprobación local no se
presenta como integración continua remota superada.

## 3. Revisar código

La revisión busca defectos y riesgos, no gustos:

- ¿Hace lo que la descripción dice y tiene la prueba que lo demuestra?
- ¿Respeta las capas (el dominio no importa infraestructura)?
- ¿Hay un caso adverso: permiso, ámbito, entrada inválida, concurrencia?
- ¿Cambia el costo (manual 47) o el rendimiento (manual 39)?
- ¿Aparece un secreto, un dato personal o un nombre que no debe estar?

Quien revisa comenta lo concreto («este filtro no incluye la revisión: dos escrituras
simultáneas pisan»), no lo vago («esto no me gusta»). Un defecto encontrado en revisión se
busca también en el resto del código: suele tener hermanos (manual 23, análisis de
variantes).

## 4. Deshacer sin reescribir lo publicado

Lo que ya llegó a una rama compartida no se reescribe:

- Para deshacer un commit publicado: `git revert <commit>`. Crea un commit nuevo que
  invierte el anterior y conserva la historia.
- Para deshacer una fusión: `git revert -m 1 <fusion>`. Si después se quiere volver a
  fusionar esa rama, primero se revierte la reversión.
- `git reset` y `git rebase` son para la propia rama que nadie más usa. Si hay que forzar
  el envío de esa rama, se usa `git push --force-with-lease`, que falla si alguien más
  escribió en ella. Nunca se fuerza `main`.

## 5. Liberar con procedencia

Una versión liberada se identifica sin ambigüedad:

- una **etiqueta anotada** (`git tag -a v1.4.0 -m "…"`), firmada si el equipo firma;
- la versión de compilación sale de `git describe` y va dentro del artefacto, para saber
  qué commit corre en producción;
- el paquete se arma con `git archive`, que solo incluye lo versionado;
- las notas de la versión se escriben a partir de `git shortlog v1.3.0..v1.4.0`.

La decisión de salir sigue el manual 45: la etiqueta no reemplaza las puertas ni la
aceptación.

## 6. Ayudas locales

- **Finales de línea.** Un `.gitattributes` con `* text=auto eol=lf` evita que la misma
  versión tenga bytes distintos en Windows y en macOS. En COBRIA, sin ese archivo, la
  evidencia sellada fallaba al clonar en Windows.
- **Hooks versionados.** `git config core.hooksPath .githooks` usa hooks que viven en el
  repositorio. Un `pre-commit` corre la puerta mínima; un `commit-msg` revisa el formato del
  mensaje.
- **Encontrar cuándo se rompió.** `git bisect run npm test --prefix replication/examples/negocio-c11`
  busca por bisección el commit que introdujo un fallo en ese taller.
- **Encontrar cuándo entró un secreto.** `git log -S 'texto'` lo encuentra. Primero se rota
  el secreto; limpiar la historia viene después y no sustituye la rotación.

## Caso adverso y recuperación

Una fusión llevó a `main` un cambio que duplica cobros. No se hace `reset` ni `push --force`
sobre `main`. Se ejecuta `git revert -m 1` sobre la fusión, se libera la reversión y la rama
original se corrige con su prueba. Cuando vuelve a estar lista, se revierte la reversión y se
fusiona de nuevo.

## Tu ejercicio

Dos personas cambian el mismo archivo de precios en ramas distintas durante dos semanas.
¿Qué hace la segunda al fusionar, y qué habría evitado el conflicto grande?

## Solución explicada

Actualiza su rama desde `main`, resuelve el conflicto leyendo los dos cambios (no aceptando
uno a ciegas), corre la puerta y pide revisión. Habría evitado el conflicto grande con ramas
cortas, actualizadas desde `main` cada día, y con cambios pequeños fusionados pronto.

## Límites

La guía no elige un servicio de alojamiento ni enseña sus pantallas. No configura
integración continua remota: en COBRIA, por instrucción del autor, las puertas son locales.
