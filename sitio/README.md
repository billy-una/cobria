# Sitio interactivo COBRIA

Aplicación web pedagógica del ecosistema COBRIA. Forma parte del monorepositorio
principal junto con la especificación, el artículo, el documento maestro, el libro y
el paquete de reproducción.

El sitio **enseña, no define la norma**: todo su contenido se lee de fuentes
editoriales del repositorio (`editorial/*.json`, `public/*.json`). Para cambiar un
texto, se edita la fuente y se vuelve a construir; los componentes solo lo dibujan.

## Requisitos

- Node.js `>=22.13.0`

## Inicio local

```bash
npm install
npm run dev
npm run build
```

El sitio es una publicación estática e interactiva y no necesita una base de datos.

## Comandos útiles

- `npm run dev`: iniciar el entorno local. Antes regenera el currículo y las páginas derivadas.
- `npm run build`: construir la versión de publicación en `dist/`.
- `npm test`: pruebas unitarias, construcción y verificación del HTML resultante.
- `npm run lint`: reglas de calidad y accesibilidad del código.

Antes de cada construcción, `scripts/sync-downloads.mjs` copia el libro, el artículo y
el documento maestro desde los artefactos canónicos del repositorio. Los PDF no se
duplican en Git dentro de `sitio/`.

## Cómo fluye una petición

```text
navegador ─► worker/index.ts ─► ¿ruta antigua? ─► redirección 308
                               ─► ¿archivo estático? ─► ASSETS (public/)
                               ─► página React (app/) ─► HTML
              todas las respuestas pasan por secure(): cabeceras de seguridad y caché
```

## Cómo fluye una construcción

1. `prebuild`: `editorial/build-curriculum.mjs` arma `editorial/curriculum.json`;
   `scripts/generate-search-pages.mjs` escribe fichas HTML, `sitemap.xml` y `llms.txt`;
   `scripts/sync-downloads.mjs` copia los PDF y escribe su manifiesto con huellas.
2. `build`: Vinext compila `app/` y `worker/` con una semilla fija
   (`scripts/deterministic-build.cjs`) para que el resultado sea reproducible.
3. `postbuild`: `scripts/normalize-build-maps.mjs` quita del mapa de depuración
   el rastro de la carpeta donde se construyó.

## Mapa de archivos

### `app/`: páginas y componentes React

Cada carpeta con `page.tsx` es una ruta (App Router de Next.js, ejecutado por Vinext).

| Archivo | Qué hace |
|---|---|
| `layout.tsx` | Diseño raíz: metadatos, estilos, enlace «saltar al contenido», datos schema.org. |
| `page.tsx` | Portada: ejemplo «antes y después» animado, pasos, cifras y entradas. |
| `site-frame.tsx`, `pie-pagina.tsx` | Marco común: navegación, `<main>` y pie. |
| `manual.tsx` | Plantilla de cada parte del manual; la usan las 15 rutas de una línea (`/fundamentos`, `/capas`, …). |
| `aprender/[modulo]/[leccion]/page.tsx` | Una lección individual con anterior y siguiente. |
| `patrones/page.tsx`, `patrones/[slug]/page.tsx` | Índice de patrones y ficha de cada uno. |
| `sintomas/page.tsx` | Problemas reconocibles y el patrón por el que empezar. |
| `explorar/page.tsx` | Buscador en el navegador (lógica en `editorial/ep5/search.mjs`). |
| `laboratorio/page.tsx` | Laboratorios con filtro y marca personal en `localStorage`. |
| `comenzar/preparar`, `comenzar/desde-cero`, `comenzar/proyecto-integral` | Preparar el equipo, taller para principiantes y proyecto completo. |
| `recursos`, `mapa`, `historia`, `privacidad` | Descargas con huellas, mapa de relaciones, autor, privacidad y licencias. |
| `copy-code.tsx` | Bloque de código con botón «Copiar». |
| `selector.tsx` | Lista desplegable accesible (patrón combobox de WAI-ARIA). |
| `learning-progress.tsx` | Marcas de lecciones leídas, solo en el navegador. |
| `antes-despues-vivo.tsx` + `transicion-codigo.mjs` | Animación de la portada; el cálculo es una función pura con pruebas. |
| `*-workshop.tsx` | Talleres locales C5–C9 y casos desarrollados por área. |
| `architecture-map.tsx`, `data-dictionary.tsx` | Capas y diccionario de datos de la aplicación de referencia. |
| `lesson-execution.tsx`, `lesson-practice.tsx`, `operation-practices.tsx` | Práctica verificable, ejercicio y prácticas de operación. |
| `reader-guide.tsx`, `entry-points.tsx`, `book-connections.tsx` | Recorridos de lectura, entradas por necesidad y correspondencia libro-web. |
| `reading-formats.tsx`, `shared-glossary.tsx`, `topic-references.tsx` | Lecturas HTML, glosario y bibliografía por área. |
| `cobria-canonical.ts`, `evidence-r7.ts` | **Generados** por `editorial/sync-editorial.mjs`: no se editan a mano. |
| `globals.css`, `manual.css` | Estilos; cada bloque indica a qué componente pertenece. |
| `cuaderno.css` | Aspecto de «libreta de campo»: botones, índices, portada, senda y barra de desplazamiento. Se carga al final. |

### `scripts/`: construcción

| Archivo | Qué hace |
|---|---|
| `generate-search-pages.mjs` | Fichas HTML de patrones, índice del archivo, `sitemap.xml`, `llms.txt`. |
| `sync-downloads.mjs` | Copia los PDF canónicos y escribe `public/downloads/manifest.json`. |
| `deterministic-build.cjs` | Fija la semilla aleatoria de Vinext durante `npm run build`. |
| `normalize-build-maps.mjs` | Normaliza el mapa de depuración del servidor. |
| `patch-vinext-pc8.mjs` | Parche verificado por huella de Vinext 1.0.0-beta.10 (envío y caché). |

### `worker/`: servidor publicado

- `index.ts`: punto de entrada; decide redirección, archivo estático o página y añade cabeceras.
- `routing-policy.json`: redirecciones, rutas de archivos estáticos y políticas de caché.

### `public/`: archivos servidos tal cual

Catálogos JSON (`catalogo.json`, `pattern-catalog.json`), identidad (`cobria-canonical.json`),
fuentes tipográficas, imágenes, lecturas HTML, descargas y las fichas HTML generadas
en `patrones/`. `pattern-page.js` y `patterns.css` dan comportamiento y estilo a esas fichas.

### `vendor/glob-compat/`

Sustituto local de `fast-glob` sin la cadena de dependencias vulnerable. Se instala
desde un `.tgz` con huella fijada en el lockfile; su funcionamiento se explica en
[vendor/README.md](vendor/README.md).

### `tests/`

| Archivo | Qué comprueba |
|---|---|
| `rendered-html.test.mjs` | El sitio construido: contenido, enlaces, cabeceras, tamaño y accesibilidad básica. |
| `transicion-codigo.test.mjs` | La función pura de la animación de la portada. |
| `build-maps.test.mjs` | La normalización del mapa de depuración. |
| `stream-pc8.test.mjs` | El parche de Vinext, con un servidor HTTP real. |
| `glob-compat.test.mjs` | El sustituto de `fast-glob` y sus límites. |

### Configuración

`vite.config.ts` (Vinext, alojamiento y Worker local), `next.config.ts` (identidad de
construcción), `eslint.config.mjs` (reglas), `postcss.config.mjs` (Tailwind) y
`.openai/hosting.json` (identidad y capacidades del sitio en la plataforma de alojamiento).

## Convenciones del código

- Cada archivo empieza con un comentario que dice qué hace, de dónde lee y qué lo prueba.
- Los textos visibles van en español y salen de fuentes editoriales, no del componente.
- La lógica que se puede probar sin navegador vive en módulos puros (`*.mjs`) con pruebas.
- Accesibilidad: foco visible, objetivos táctiles de 44 px, respeto de «reducir movimiento»
  y regiones `role="status"` para los avisos.
- Nada se envía a servidores: las marcas personales viven en `localStorage` (ver `/privacidad`).

## Referencias técnicas

- [Documentación de Vinext](https://github.com/cloudflare/vinext)
