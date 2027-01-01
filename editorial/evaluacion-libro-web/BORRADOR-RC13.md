# Sesiones con lectores sobre rc13 — borrador para aprobar

**Estado:** borrador del 1 de enero de 2027, sin aprobar. No hay participantes, sesiones ni
resultados. Sustituye a [BORRADOR-RC8.md](BORRADOR-RC8.md). El paquete sellado ELW21-P3 se
genera después de resolver la [hoja de decisión](../ep11/HOJA-DE-DECISION.md), según
[PENDIENTES-Y-SIGUIENTE-PAQUETE.md](PENDIENTES-Y-SIGUIENTE-PAQUETE.md).

## Material fijado

| Material | Versión | Cómo se reconoce |
|---|---|---|
| Libro | rc13, `620ab62`, 547 páginas | SHA-256 `52e11d7cabafd544ed183782cac347e8412942af2f610e03bfcf0fa32f90fbd3` |
| Aplicación de ejemplo y patrones | rc13, `620ab62` | `git checkout ecosistema-1.0.0-rc13` |
| Sitio | `4d400c9`, posterior a rc13 | Local; incluye los botones y componentes corregidos |

El libro se extrae del ZIP que verificó EP10; no se usa la copia de `sitio/public/downloads/`,
que tiene otra huella:

```sh
unzip -p output/review/ep11/EP11-620ab62-20270101/COBRIA-EP11-paquete-revisores.zip \
  COBRIA-documentos-EP10-620ab62.zip > /ruta/temporal/documentos.zip
unzip -p /ruta/temporal/documentos.zip pdf/COBRIA-ecosistema-manual-completo.pdf > /ruta/temporal/libro.pdf
shasum -a 256 /ruta/temporal/libro.pdf
```

## Sitio local de la sesión

La web no se publica (D21), así que la sesión es presencial, en un equipo preparado por Billy:

```sh
git checkout 4d400c9
npm ci --prefix sitio
npm run build --prefix sitio
npm start --prefix sitio -- --port 4175 --hostname 127.0.0.1
```

Requiere Python 3 con `requirements-build.txt` y los PDF ya construidos en `output/pdf/`. Abrir
`http://127.0.0.1:4175` y anotar el commit. En accesibilidad se debe instalar o configurar antes
la tecnología de la persona; si no es posible, usar el libro en HTML en su propio equipo.

## Tareas de la sesión principal

Las tareas pasan por lo que cambió desde rc2. Quedan 40 minutos de tareas; con consentimiento (10),
explicación (10) y entrevista (10) suman 70, dentro del máximo de 75.

**L1. Encuentra tu inicio (5 min).** «Busca en el libro dónde empieza una persona que nunca ha
programado. Dime el título, la página y qué herramientas necesitas.»

**L2. Explica antes de copiar (8 min).** «En “De una idea a tu primera prueba”, busca “Función y
resultado reutilizable”. Lee `describirCantidad`. Sin ejecutarlo, escribe qué saldría al pasarle 5
y qué parte cambiarías para modificar el mensaje.»

**W1. Empieza en la web (7 min).** «Desde la portada, encuentra cómo empezar desde cero y abre una
lección. Dime qué palabra no conocías.»

**W3. Del síntoma al patrón (8 min).** «En tu sistema, al reintentar un envío se duplicó un
registro. Busca en la web qué te ayudaría y explica qué cambia entre el código “antes” y el “después”.»

**P1. Cambia una salida (7 min).** «En una copia de la aplicación, abre
`taller-inicial/05-funcion.mjs`, cambia la entrada a 5 y ejecútalo. Después haz que hable de tucanes.»

**P2. Comprueba un patrón (5 min).** «Copia el comando de la ficha que encontraste, ejecútalo y dime
cuántas pruebas pasaron.»

Se retiran W2, porque dependía de la web pública, y L3, porque pedía seguir un diagrama numerado.
De la entrevista se quita la pregunta por la ilustración: COBRIA ya no lleva ilustraciones.

### Respuestas para quien observa

No se muestran a la persona. Se comprobaron el 1 de enero de 2027 contra el material fijado.

| Tarea | Qué debería encontrar |
|---|---|
| L1 | «De una idea a tu primera prueba», página 11 del PDF; editor de texto y Node.js 22.13 o superior |
| L2 | Páginas 21 y 22; sale `Colibríes observados: 5`; para el mensaje se cambia el texto de la función |
| W1 | `/comenzar`; anotar si pasa por «Preparar mi equipo» |
| W3 | `/sintomas` → «Al reintentar, el registro se duplicó» → «Procesamiento idempotente». Anotar si llega por el buscador o no llega |
| P1 | `Colibríes observados: 5` y luego un texto con tucanes que conserve el 5 |
| P2 | `node --test editorial/pattern-teaching/procesamiento-idempotente/prueba.test.mjs`, desde la carpeta del repositorio; `fail 0` |

## Accesibilidad

Se mantienen las tareas A1 a A7 de `TARJETAS-ACCESIBILIDAD.md`, con dos cambios: se usa el sitio
local, y en A4 se pregunta por la tabla o el código en lugar de la figura.

## Consentimiento

Se propone cambiar la línea de carácter de `CONSENTIMIENTO-PROPUESTO.md`, que hoy puede confundirse
con una revisión independiente:

> - Carácter: estudio que organiza el autor por su cuenta, sin aval de una institución ni de un
>   comité de ética. Requisitos revisados: ______

## Límites

Seis personas elegidas por conveniencia muestran dificultades concretas, no porcentajes de la
población. La explicación final y la rúbrica de `GUIA-COORDINACION.md` siguen vigentes para L1, L2,
W1 y P1.
