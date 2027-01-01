# Tarjetas de tareas

Material: COBRIA 1.0.0-rc13. Cada persona hace una sola tarea, la que acuerde con la
coordinación. Los perfiles son propuestas: nadie está reclutado ni confirmado, y los
tiempos son estimaciones sin medir que la coordinación fija antes de empezar.

| Tarea | Perfil propuesto | Tiempo estimado | Qué se abre |
|---|---|---|---|
| revision-tecnica | Experiencia en diseño de software y datos documentales | 3 a 5 horas | `COBRIA-CORE-1.0.md` y el artículo |
| revision-editorial | Lector principiante, o corrector de textos | 45 a 75 minutos; la lectura completa requiere varios días | El libro |
| accesibilidad | Persona que usa a diario una tecnología de apoyo | Hasta 60 minutos | Sitio local, lectura HTML y PDF |
| transferencia-c2 | Equipo que no haya diseñado COBRIA | Hasta 6 horas | Especificación y repositorio |
| replica-externa | Persona con otra computadora | 30 minutos el nivel 1; medio día el nivel 2 | Repositorio |
| doble-cribado | Dos personas que trabajan por separado | 3 a 6 horas cada una | `CRIBADO-REFERENCIAS.csv` |

Los documentos están en el ZIP interior: `pdf/` para los PDF y `lecturas/` para la misma
lectura en HTML.

## Código y versión exacta

Repositorio: https://github.com/billy-una/cobria

SHA de referencia: `620ab624841ef636c5d07fafa03f56a9bb523d5b` (etiqueta `ecosistema-1.0.0-rc13`).

```sh
git clone https://github.com/billy-una/cobria.git
cd cobria
git checkout ecosistema-1.0.0-rc13
git rev-parse HEAD
```

La última orden debe mostrar el SHA de referencia. Si muestra otro, deténgase y avise.

## revision-tecnica

1. Lea `COBRIA-CORE-1.0.md` completo: son pocas páginas.
2. Lea el artículo, `pdf/COBRIA-articulo-cientifico-actualizado.pdf`.
3. Busque un requisito que se pueda entender de dos maneras y un caso que lo haga fallar.
4. Complete `RUBRICA-REVISION-TECNICA.md` y justifique cada nota.

**Entregue:** la rúbrica y, por hallazgo, ubicación, caso adverso y alternativa. Si no
encuentra problemas, explique qué comprobó. El artículo identifica al autor: no es una
revisión ciega, aunque la rúbrica lleve ese nombre.

## revision-editorial

Dos modalidades; indique cuál hizo.

- **Principiante:** una persona observa mientras usted prepara el equipo y hace la primera
  lección. El guion lo lleva la coordinación.
- **Lectura completa:** lea `pdf/COBRIA-ecosistema-manual-completo.pdf` (547 páginas) y anote
  la página, la frase y el problema: error, frase confusa, término sin explicar o repetición.

**Entregue:** `FORMULARIO-LECTURA.md` y sus notas, con los puntos de abandono.

## accesibilidad

Use su equipo y su configuración de siempre. Desde `lecturas/libro.html` y desde el PDF del
libro, localice «Función y resultado reutilizable», siga un enlace y vuelva, y copie un
ejemplo de código. Si la sesión incluye el sitio, la coordinación lo prepara.

**Entregue:** tecnología y versión, qué intentó, qué barrera encontró y dónde. Una prueba solo
con teclado se identifica como tal y no demuestra uso de lector de pantalla.

## transferencia-c2

**C2 es el nivel «Reconstruible»** de la sección 5 de `COBRIA-CORE-1.0.md`. Incluye C1 y añade
transformación y contrato versionados, idempotencia, equivalencia, reconstrucción total y
publicación segura.

Implemente en un repositorio propio, con el lenguaje y la base de datos que prefiera, este caso:
*una reserva registra observaciones de aves y necesita un listado por especie que se pueda
borrar y reconstruir.* El resultado debe incluir pruebas que demuestren que:

1. sin ámbito, o con el de otra reserva, no se lee ni se escribe nada;
2. repetir una entrega no duplica la observación;
3. una revisión vieja no reemplaza a una nueva;
4. el listado reconstruido equivale al anterior según una regla escrita antes;
5. una reconstrucción interrumpida o no equivalente no cambia el listado activo.

Solo puede usar material público de COBRIA. Anote cada pregunta que le haría al autor.

**Entregue:** SHA de su implementación, pruebas superadas y totales, preguntas, errores de
interpretación y horas. Declare cualquier ayuda, incluida la de una IA. El protocolo de
`specification/phase-18/` propone seis personas en tres equipos.

## replica-externa

Use otra computadora y no copie archivos del autor. Anote procesador, memoria, sistema y
versiones antes de empezar. Después de cada orden, anote su código de salida (`echo $?`).

**Nivel 1. Solo necesita Git y Node.js 22.13 o superior**, sin instalar paquetes:

```sh
npm --prefix replication/examples/ecosistema-app test
node --test editorial/pattern-teaching/*/prueba.test.mjs
```

En el equipo del autor, un clon limpio de rc13 dio 56 y 122 pruebas superadas. Anote lo que
obtenga usted, coincida o no.

**Nivel 2. Construcción completa.** Necesita además Python 3 con `requirements-build.txt`,
una distribución LaTeX con `latexmk`, Pandoc 3.12.1 y un Chromium cuya ruta se indica en
`COBRIA_BROWSER_BIN`:

```sh
python3 -m pip install -r requirements-build.txt
npm ci --prefix replication
npm ci --prefix sitio
npm ci --prefix libro-cobria
make construir-publico construir-articulo-ciego
```

`make verificar-publico` por sí solo falla en un clon recién descargado, porque primero hay
que construir los PDF. No cuente ese fallo como divergencia.

**Entregue:** equipo, SHA, órdenes con su código de salida, registros completos y diferencias.
Indique el nivel alcanzado: el nivel 1 no acredita el 2. Ninguno repite los experimentos P1,
P2, R1, S1 y A1, que tienen protocolos propios, ni demuestra que COBRIA sea superior.

## doble-cribado

Cada persona recibe su copia de `CRIBADO-REFERENCIAS.csv` (72 referencias) y no comenta sus
decisiones con la otra hasta entregar.

Pregunta: *¿qué trabajos gobiernan autoridad, ámbito, procedencia, equivalencia,
reconstrucción y retiro de representaciones documentales?*

- `include`: fuente primaria o documentación oficial, con un mecanismo identificable y
  relación con datos documentales o derivados.
- `exclude`: duplicado, publicidad, resumen secundario o sin esa relación.
- `uncertain`: no pudo decidir con el título, el resumen o el texto disponible.

Escriba en `reason` una razón de al menos diez caracteres en **todas** las filas. Parte de las
referencias son libros de estudio o normas de formato: excluirlas es una respuesta válida.

**Entregue:** el CSV completo. La coordinación compara ambos y documenta los desacuerdos.

## Registro técnico

En `taskEvidence`, transferencia usa `implementationCommit`, `testsPassed`,
`testsTotal`, `questionsToAuthor` e `interpretationErrors` (los dos últimos, en número). La
réplica usa `hardware`, `sourceCommit` y `commands` (objetos con `command` y `exitCode`). El
cribado usa `decisions` (objetos con `referenceId`, `decision` y `reason`). Accesibilidad
declara `assistiveTechnology`. Si no escribe JSON, entregue el formulario o el CSV: la
coordinación lo transcribe y conserva el original.

El acta humana de aceptación debe evaluar los criterios del plan. El comprobador no puede
inferir desde un JSON que la réplica ocurrió en otro equipo ni que dos personas decidieron
por separado. Una respuesta no cambia la candidata; otra versión exige otra ronda.
