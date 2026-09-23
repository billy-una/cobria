# Reproducción exacta de COBRIA Ecosistema 1.0.0-rc2

## Requisitos

- Git, Node.js 22, npm, Python 3.12, Java 21 y Go 1.22;
- LaTeX con `latexmk`, Biber y los paquetes indicados por la integración continua;
- Chromium para Playwright y al menos 10 GB libres;
- sistema Unix compatible con `make`.

## Construcción desde un clon limpio

```sh
git clone https://github.com/billy-una/cobria.git
cd cobria
git checkout <commit-del-manifiesto>
npm ci --prefix replication
npm ci --prefix sitio
npm ci --prefix libro-cobria
cd libro-cobria && npx playwright install chromium && cd ..
make verificar-publicacion
```

La puerta R9 automatiza dos construcciones aisladas y compara contenido, páginas,
sitio, SBOM y Core:

```sh
make construir-rc2
make verificar-r9
```

## Verificación del paquete

```sh
cd output/release/ecosistema-1.0.0-rc2/COBRIA-Ecosistema-1.0.0-rc2
shasum -a 256 -c SHA256SUMS
```

Cada huella pública debe coincidir con el archivo descargado. Una diferencia invalida
la candidata hasta explicar y reconstruir el artefacto. No se debe sustituir un archivo
conservando el mismo número de versión.

## Alcance de la reproducibilidad

La igualdad exacta se exige para fuentes, sitio estático, SBOM, manifiestos y archivos
empaquetados determinísticamente. Para PDF se registra además una huella semántica del
texto y el número de páginas, porque metadatos del motor de impresión pueden variar
entre plataformas. La comparación no convierte una ejecución local en validación
externa ni reemplaza inspección visual.
