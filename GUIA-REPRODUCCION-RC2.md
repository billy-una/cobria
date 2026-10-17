# Reproducción exacta de COBRIA Ecosistema 1.0.0-rc2

## Requisitos

- Git, Node.js 22, npm, Python 3.12, Java 21 y Go 1.22;
- LaTeX con `latexmk`, Biber y los paquetes indicados por la integración continua;
- Chromium para Playwright y al menos 10 GB libres;
- sistema Unix compatible con `make`.

Las fases de adopción 21–25 necesitan además acceso a los repositorios de referencia
y a los commits congelados en sus manifiestos. No están incluidos en el ZIP COBRIA.
Si GitHub exige autenticación, una copia de COBRIA por sí sola no reproduce esas fases.
Puede proporcionar copias locales sin incorporar credenciales ni código privado al
paquete:

```sh
python3 replication/scripts/build-remediation-r9.py \
  --reference-root /ruta/a/proyectos \
  --output output/release/rc2-mi-ejecucion
python3 replication/scripts/validate-remediation-r9.py \
  --output output/release/rc2-mi-ejecucion
```

La carpeta de referencias contiene `POSGUAPILES-1`, `CRMHOTEL_NUEVO` y `BSHandball`,
cada uno con su historia Git necesaria. También puede exportar `COBRIA_REFERENCE_ROOT`
al ejecutar las verificaciones directamente. Los validadores materializan la revisión
congelada y verifican sus resultados; no ejecutan código de esos proyectos.
El informe registra esta dependencia como `referenceInputs`. Una doble construcción
con referencias locales no demuestra reproducción pública autónoma ni réplica externa.
R9 rechaza destinos ya existentes para no borrar candidatas anteriores.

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

La construcción normaliza exclusivamente el nombre generado
`__vite_rsc_importer_resources_<huella>.Resources` en `dist/server/index.js.map`:
Vite RSC deriva esa huella de la ruta absoluta del clon. No se modifican código
ejecutable, fuentes, posiciones ni coordenadas del mapa. La comparación del sitio
conserva igualdad SHA-256 exacta e incluye el mapa normalizado.
