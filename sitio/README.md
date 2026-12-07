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

## Workspace Auth Headers

Signed-in visitors receive both `oai-authenticated-user-id` and `oai-authenticated-user-email`. Private Sites require every visitor to sign in; public Sites may also have anonymous visitors, for whom neither header is present.

The user ID is stable for the same user on the same Site and different across Sites. Email and name are intended for display or contact purposes.

SIWC-authenticated workspace sites may also receive
`oai-authenticated-user-full-name` when the user's SIWC profile has a non-empty
`name` claim. The full-name value is percent-encoded UTF-8 and is accompanied by
`oai-authenticated-user-full-name-encoding: percent-encoded-utf-8`.

Treat the full name as optional and fall back to email when it is absent:

```tsx
import { headers } from "next/headers";

export default async function Home() {
  const requestHeaders = await headers();
  const userId = requestHeaders.get("oai-authenticated-user-id");
  const email = requestHeaders.get("oai-authenticated-user-email");
  const encodedFullName = requestHeaders.get("oai-authenticated-user-full-name");
  const fullName =
    encodedFullName &&
    requestHeaders.get("oai-authenticated-user-full-name-encoding") ===
      "percent-encoded-utf-8"
      ? decodeURIComponent(encodedFullName)
      : null;

  const displayName = fullName ?? email;
  // ...
}
```

## Comandos útiles

- `npm run dev`: iniciar el entorno local.
- `npm run build`: construir la versión de publicación.
- `npm test`: construir y verificar el HTML resultante.

Antes de cada construcción, `scripts/sync-downloads.mjs` copia el libro, el artículo y
el documento maestro desde los artefactos canónicos del repositorio. Los PDF no se
duplican en Git dentro de `sitio/`.

## Referencias técnicas

- [vinext Documentation](https://github.com/cloudflare/vinext)
