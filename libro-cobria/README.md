# Libro COBRIA

Generador del libro *COBRIA: patrones, capas, datos y software verificable*, de su
cuaderno de trabajo, del anexo técnico y de tres separatas. El libro es un producto
**derivado**: su contenido sale de las fuentes editoriales del repositorio y no
define la norma (esa es `specification/`).

## Cómo se construye

Requisitos: Node.js 22.13 o superior; para los PDF, `npm ci` (instala Playwright y Chromium).

```bash
node generate-practical-examples.mjs   # 1. ejemplos de los 30 patrones (libro y sitio)
node build-book.mjs                    # 2. los seis HTML
node export-pdf.mjs                    # 3. los PDF en ../output/pdf/
```

`npm run all` hace los pasos 2 y 3. Desde la raíz, `make construir-editorial` ejecuta la
cadena completa y además construye el maestro, el artículo y la especificación y fija
los metadatos de los PDF.

## Archivos

| Archivo | Qué es | ¿Se edita? |
|---|---|---|
| `build-book.mjs` | Arma los seis HTML a partir de las fuentes. | Sí. |
| `export-pdf.mjs` | Imprime cada HTML a PDF con Chromium, con etiquetas y marcadores. | Sí. |
| `generate-practical-examples.mjs` | Une escenas, catálogo, casos de prueba y código probado en `practical-examples.json`. | Sí. |
| `theme.css` | Diseño de página: tipografías, colores, tamaño carta, saltos de página y estilos de impresión. | Con cuidado (ver abajo). |
| `practical-examples.json` | Ejemplos prácticos generados; la misma copia está en `sitio/public/`. | No: se regenera. |
| `index.html` | El libro completo. | No: se regenera. |
| `cuaderno.html`, `anexo-tecnico.html` | Cuaderno de trabajo y anexo técnico. | No: se regeneran. |
| `primeros-pasos.html`, `proyecto-integral.html`, `casos-por-areas.html` | Separatas. | No: se regeneran. |
| `generated/` | Copias de la identidad canónica y la evidencia R7 que escribe `editorial/sync-editorial.mjs`. | No. |
| `fonts/` | Tipografías locales con su licencia. | No. |

## De dónde sale cada parte del libro

| Parte | Fuente |
|---|---|
| Identidad, versión, autor | `generated/cobria-canonical.json` |
| Manual por partes y lecciones | `editorial/curriculum.json` (lo arma `editorial/build-curriculum.mjs`) |
| Primeros pasos, casos por área, proyecto integral | `editorial/ep2`, `ep3`, `ep4` (`build.mjs` de cada una) |
| Talleres C5 a C9 | `editorial/c5/workshop.json` … `editorial/c9/workshop.json` |
| Fichas de patrones | El `index.html` anterior más las diez fichas de `build-book.mjs` |
| Antes y después, diagramas | `editorial/pattern-teaching/<slug>/` y `editorial/generated/pattern-diagrams/` |
| Código de cada patrón | `replication/examples/patterns-r4/` (vía `practical-examples.json`) |
| Bibliografía | `editorial/ep7/` |
| Glosario | `editorial/glossary.json` |

## Precauciones

- **Los comentarios de `build-book.mjs` van fuera de las plantillas de texto.** Dentro
  de una plantilla, un comentario se convertiría en texto del libro. Tras editar,
  reconstruya y compruebe con `git status` que los HTML solo cambian donde quería.
- **`theme.css` se incrusta en cada HTML.** Cualquier cambio en sus bytes, incluso un
  comentario, cambia todos los PDF y obliga a repetir la inspección visual (EP9). Por
  eso su explicación está aquí y no en el propio archivo.
- **Las fichas de patrones se leen del `index.html` anterior.** Si se borra ese archivo,
  el generador intenta leer el prelibro LaTeX; sin ninguno de los dos, no hay fichas.
- La construcción solo escribe dentro de `libro-cobria/` (y la copia de los ejemplos en
  `sitio/public/`); nunca en repositorios vecinos.

## Qué contiene `theme.css`, de arriba abajo

1. Tipografías locales (`@font-face`) y variables de color (`:root`).
2. Página carta con márgenes (`@page`); la portada sin márgenes.
3. Portada: título, autor y sello de edición.
4. Saltos de página en impresión y ajuste de diacríticos en el borde superior.
5. Componentes del libro: etiquetas, entradillas, notas, rejillas, tablas, código,
   fichas de patrón, laboratorios, glosario e índices.
6. Pantallas angostas (`@media screen and (max-width: 760px)`) e impresión.
7. Páginas «antes y después» e índice de síntomas.
