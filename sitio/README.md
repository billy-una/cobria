# Sitio interactivo COBRIA

Aplicación web pedagógica del ecosistema COBRIA. Forma parte del monorepositorio
principal junto con la especificación, el artículo, el documento maestro, el libro y
el paquete de reproducción.

## Requisitos

- Node.js `>=22.13.0`

## Inicio local

```bash
npm install
npm run dev
npm run build
```

El sitio es una publicación estática e interactiva y no necesita una base de datos.

## Estructura

- `app/`: páginas y componentes React.
- `public/`: catálogo, ejemplos, imágenes, recursos y páginas estáticas derivadas.
- `scripts/`: generación de páginas de búsqueda.
- `tests/`: verificaciones del HTML construido.
- `.openai/hosting.json`: identidad y capacidades del sitio publicado.
- `worker/`: punto de entrada para el entorno de publicación.

## Comandos útiles

- `npm run dev`: iniciar el entorno local.
- `npm run build`: construir la versión de publicación.
- `npm test`: construir y verificar el HTML resultante.

Antes de cada construcción, `scripts/sync-downloads.mjs` copia el libro, el artículo y
el documento maestro desde los artefactos canónicos del repositorio. Los PDF no se
duplican en Git dentro de `sitio/`.

## Referencias técnicas

- [vinext Documentation](https://github.com/cloudflare/vinext)
