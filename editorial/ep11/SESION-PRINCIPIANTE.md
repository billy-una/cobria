# Guion de sesión con una persona principiante (tarea `revision-editorial`)

Guion para observar si alguien que nunca ha visto COBRIA puede preparar su equipo y completar la
primera lección sin ayuda. Complementa `TAREAS.md`, `GUIA-COORDINACION.md` y
`FORMULARIO-LECTURA.md`; no los sustituye. Este archivo es un guion, no un registro: no contiene
participantes, resultados ni aprobaciones.

## Candidata

Libro y código de `1.0.0-rc13` (`620ab62`). El sitio se usa en local, con el diseño del commit
`4d400c9`, posterior a rc13: la web pública sigue en rc2 y no se actualiza (decisión D21). Para
abrirlo, ver [Sitio local de la sesión](../evaluacion-libro-web/BORRADOR-RC13.md#sitio-local-de-la-sesión).
La persona usa ese equipo; para el paso 2, el ZIP del código puede entregarse ya descargado.

## Antes de la sesión (coordinación)

1. Completar y aprobar `plan.json` desde `plan-plantilla.json`: tamaño de la ronda (se propone 2 o
   3 personas), minutos por tarea y criterio de aceptación.
2. Resolver el consentimiento fuera de Git y asignar un código a cada persona. En Git solo se usa
   el código.
3. Elegir personas que no programen o que estén empezando, sin participación previa en COBRIA.
4. Preparar un equipo propio de la persona, o uno limpio, sin Node.js instalado si se quiere
   observar también el paso 1.

## Durante la sesión (unos 45 minutos)

La persona lee y actúa sola. Quien observa no explica ni corrige; solo anota. Si la persona queda
bloqueada más de 5 minutos, se le pregunta qué haría, se anota el bloqueo y se le da la ayuda
mínima, registrando qué ayuda y cuándo.

| Paso | Consigna para la persona | Qué se anota |
|---|---|---|
| 1 | «Abre la página de inicio y encuentra cómo empezar». | Por dónde entra, cuánto tarda en llegar a «Prepara tu equipo». |
| 2 | «Sigue “Prepara tu equipo” hasta el final». | Paso en que duda o se detiene, mensajes de error textuales, si ve `fail 0`. |
| 3 | «Haz la lección 1 y su práctica». | Si usa el atajo `run leccion 01.1` o el comando completo, si entiende lo que comprobó la prueba. |
| 4 | «Cuéntame con tus palabras qué problema resuelve la lección». | Respuesta literal; palabras que no entendió. |
| 5 | «Busca un patrón que te sirva si tus datos se duplican». | Si usa Síntomas, Patrones o el buscador, y si llega a «Procesamiento idempotente». |

## Después de la sesión

1. La persona, o quien observa con su permiso, completa `FORMULARIO-LECTURA.md`.
2. La coordinación prepara `respuesta.json` desde `respuesta-plantilla.json` y conserva el original.
3. Cada hallazgo se convierte en un cambio concreto o en una razón para no cambiar; ninguno se
   descarta por ser uno solo.
4. Sin sesiones reales, la tarea `revision-editorial` sigue pendiente. Este guion no la supera.
