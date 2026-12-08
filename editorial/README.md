# editorial/

Fuentes y scripts que convierten la especificación de COBRIA en materiales para leer:
el libro, el sitio, el artículo y el documento maestro. `specification/` sigue siendo
la fuente normativa. Esta carpeta decide **cómo se enseña y se presenta**, no **qué exige**
COBRIA.

Los capítulos, páginas y PDF generados quedan en `output/`, `libro-cobria/` y
`sitio/public/`, no aquí. En esta carpeta solo hay tres cosas:

- datos editoriales (JSON y Markdown);
- los scripts que los validan y transforman;
- registros de cada etapa: entregas, auditorías y evidencia sellada.

## Cómo leer esta carpeta

1. Empiece por los datos compartidos (`pedagogy.json`, `curriculum.json`,
   `glossary.json`) y por `build-curriculum.mjs`, que los une.
2. Siga con una etapa concreta: cada `epN/` tiene un `ENTREGA.md` que explica su
   propósito y un `build.mjs` o `.py` comentado.
3. Cada script empieza con un comentario o un *docstring* que dice qué hace y qué
   **no** hace. Las funciones llevan un comentario antes de su definición.

## Scripts compartidos (raíz)

| Archivo | Qué hace | Lo usa |
|---|---|---|
| `build-curriculum.mjs` | Une `pedagogy.json`, la extensión pedagógica, las lecciones de datos y arquitectura y las prácticas en el currículo único que consumen el libro y el sitio. | `make verificar-curriculo` |
| `lesson-practice.mjs` | Ejercicio propio de cada lección: término, criterio, requisito y archivos. | `build-curriculum.mjs` |
| `pattern-decisions.mjs` | Para cada uno de los 30 patrones: la alternativa más sencilla y el criterio para no usarlo. | catálogo de patrones |
| `c0-inputs.mjs`, `audit-c0.mjs`, `probe-c0.mjs` | Auditoría C0. Compara el estado actual con una línea base fijada en Git y sondea que las órdenes y objetivos que cita el manual existan. | `make verificar-c0` |
| `sync-fonts.mjs`, `build-static-fonts.py` | Descargan las fuentes tipográficas de una revisión fija y crean instancias estáticas para que los PDF conserven el texto Unicode. | construcción de PDF |

Datos en la raíz:

- `pedagogy.json`, `pedagogy-extension.json`, `data-lessons.json`, `architecture-lessons.json`, `engineering-practices.json`, `lesson-specifics.json` y `labs.json` son la materia prima del currículo.
- `curriculum.json` es el currículo ya unido, generado por `build-curriculum.mjs`.
- `glossary.json`, `GLOSARIO-CANONICO.md` y `DICCIONARIO-TERMINOLOGICO.md` fijan el vocabulario.
- `content-map.json`, `products.json`, `release-scope.json`, `standards-map.json` y `provenance.json` dicen qué productos existen, qué entra en cada versión y de dónde viene cada fuente.
- `fonts.json`, `fonts-static.json` y `font-build-requirements.txt` declaran las fuentes tipográficas.

## Etapas

Cada etapa tiene su carpeta. Las de cierre son de cuatro tipos:

- **`c0`–`c12`**, cierres de contenido;
- **`ep0`–`ep12`**, etapas de producción editorial;
- **`pc0`–`pc10`**, preparación del artículo;
- **`ecosistema-NN-MM`**, entregas del ecosistema.

En general, `make generar-<etapa>` regenera los resultados y `make verificar-<etapa>`
comprueba que no han cambiado.

| Etapa | Contenido principal | Scripts |
|---|---|---|
| `c0` | Línea base y sondas del manual | `../audit-c0.mjs`, `../probe-c0.mjs` |
| `c2` | Rechazos del ejercicio del manual 27 | `rechazos-ejercicio.test.mjs` |
| `c5`–`c9` | Talleres y documentos por módulo (`workshop.json`) | — (datos) |
| `c10` | Guía de lectura y buscador | `search.mjs` |
| `ep2` | Taller «Programar desde cero» (once unidades) | `build.mjs`, `recorrido.mjs`, `tarea-final.test.mjs` |
| `ep3` | Casos desarrollados por área y revisión de las 30 fichas | `build.mjs`, `chapters.mjs`, `pattern-review.mjs` |
| `ep4` | Proyecto integral recuperable | `build.mjs`, `verify-pdf.py` |
| `ep5` | Paridad libro-web, progreso del lector y buscador | `build.mjs`, `progress.mjs`, `search.mjs` |
| `ep6` | Conciliación científica con la evidencia R7 | `build.mjs`, `verify-pdf.py`, `montage.py` |
| `ep7` | Bibliografía compartida y enlaces | `bib.mjs`, `build.mjs`, `check-links.mjs`, `verify-pdf.py`, `render-review.py` |
| `ep8` | Decisión de alcance de la investigación nueva | `build.mjs` |
| `ep9` | Lecturas HTML, auditoría e inspección página por página de los PDF | `audit.py`, `render.py`, `verify.py`, `reader_html.py`, `scientific_html.py`, `browser.mjs` |
| `ep10` | Construcción doble y cierre técnico local de la candidata | `candidate.py`, `evidence.py`, `local_closure.py`, `export-c0.mjs`; `observe_ci.py` (histórico) |
| `ep11` | Paquete y recepción de revisiones humanas | `prepare.py`, `review.py` |
| `ep12` | Preparación y contraste de la publicación, sin desplegar | `publication.py`, `native.py`, `patch_delivery.py`, `recovery.py`, `local_smoke.mjs`, `native-build.mjs`, `native_http.mjs` |
| `pc9` | Retiro del tercer sistema: búsqueda por huella | `check.py`, `check.mjs` |
| `pattern-teaching/` | Fichas didácticas de los 30 patrones con código «antes» y «después» | `construir.mjs`, `diagrama.mjs`, `vista-previa.mjs` |
| `evaluacion-libro-web/` | Paquetes de evaluación del libro y la web | `preparar.py`, `verificar_paquete.py` |

Las etapas sin script (`c1`, `c3`, `c4`, `c12`, `ep0`, `ep1` y `pc0`–`pc8` salvo
`pc9`) solo guardan estado, auditorías o entregas en JSON y Markdown.

## Qué no se comenta y por qué

Algunos archivos se dejan sin comentarios a propósito, porque añadir líneas cambiaría
bytes que otra parte del proyecto comprueba:

- **Sellados por huella en evidencia.** `ep12/asset-delivery.mjs`, `ep9/reader.css`, `evaluacion-libro-web/preparar.py`, `test_paquete.py` y `verificar_paquete.py` aparecen con su SHA-256 en registros de evidencia ya cerrados. Cambiarlos invalidaría esos registros.
- **Código que lee el aprendiz.** Los archivos `pattern-teaching/<patrón>/{antes,despues}.mjs`, sus `prueba.test.mjs` y `analisis/piloto-objeto-canonico/` se muestran tal cual en el libro. Ya están escritos para enseñar y su explicación está en la ficha.
- **Generados.** `generated/`, `curriculum.json`, `ep5/parity.json` y similares se regeneran con su orden declarada. No se editan a mano.
- **Históricos.** `historico/`, `ep10/evidencia/` y `ep12/evidencia/` son registros sellados que se conservan sin cambios.

## Reglas

- No edite resultados a mano: ejecute el script que los produce.
- `ep10/observe_ci.py` se conserva como registro, pero no se ejecuta: por decisión del autor, el proyecto no consulta GitHub Actions.
- Ningún script de esta carpeta publica, despliega ni contacta a personas. Los que
  preparan una publicación o una revisión se detienen en la decisión humana.
- Al terminar, `make verificar` debe pasar.
