# Estructura del monorepositorio COBRIA

## Fuente canónica

El repositorio público de COBRIA es <https://github.com/billy-una/cobria>. Desde esta
unificación, el material científico, pedagógico y web se conserva bajo una sola
historia Git.

```text
cobria/
├── specification/      # requisitos normativos y trazabilidad
├── replication/        # implementación, ejemplos, protocolos, pruebas y resultados
├── manuales/           # guías por tema y rutas de aprendizaje
├── libro-cobria/       # libro pedagógico y su generador
├── sitio/              # página interactiva COBRIA
├── editorial/          # fuentes compartidas, terminología y entregas editoriales
├── partes/             # capítulos del documento maestro
├── main.tex            # entrada del documento maestro
├── articulo-cobria.tex # artículo científico
├── review/             # solicitudes y matrices de revisión
├── human-study/        # protocolo con personas (pendiente)
├── preregistration/    # prerregistro
└── archivo/            # material reemplazado; registros/ guarda auditorías y cierres
```

Los artefactos generados se escriben en `output/` y `build/` y no se versionan.

## Reglas de responsabilidad

- `specification/` es normativo; el libro y el sitio no pueden cambiar el Core.
- `replication/` conserva evidencia ejecutable y separa resultados históricos de los
  confirmatorios.
- `main.tex` y `articulo-cobria.tex` consumen evidencia, pero no son su fuente.
- `libro-cobria/` enseña mediante casos y código neutral.
- `manuales/` describe el ecosistema general más allá de Core.
- `sitio/` contiene una adaptación interactiva que se usa en local. No se publican
  versiones nuevas (decisión D21); no debe mantener cifras o requisitos contradictorios
  con las fuentes canónicas.
- Los artefactos generados deben poder reconstruirse desde fuentes versionadas.

## Repositorio anterior del sitio

La carpeta externa `COBRIA-atlas` es el repositorio anterior del sitio y se conserva como
respaldo. No se trabaja en ella: el sitio vigente es `sitio/`, que pertenece a este
repositorio y no es un submódulo ni un repositorio anidado. El respaldo guarda commits y
archivos que no están en ningún remoto; no se borra sin una decisión explícita del autor.

## Construcciones independientes

La raíz ofrece comandos estables para personas, agentes de IA y automatización:

```sh
make ayuda
make verificar
make construir-maestro
make construir-articulo
make construir-sitio
```

Estos comandos son la interfaz del monorepositorio. Los comandos internos siguen
disponibles para diagnosticar cada producto por separado:

```sh
# Documento maestro
latexmk -pdf -interaction=nonstopmode -halt-on-error -outdir=build main.tex

# Paquete de réplica
cd replication
npm ci
npm test

# Sitio
cd ../sitio
npm ci
npm test
```

Mantener comandos separados evita que el sitio afecte la reproducción científica y
permite saber con precisión qué producto falló.
