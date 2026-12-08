# Guía para leer el código de COBRIA

Esta guía es la puerta de entrada para quien abre el repositorio por primera vez y
quiere entender **qué hay, en qué orden leerlo y cómo comprobar que funciona**. No
reemplaza a la especificación: si esta guía y `specification/` no coinciden, manda
la especificación.

## Qué es COBRIA, en una frase

Un método para construir software cuyos datos se entienden, se prueban y se pueden
reconstruir: cada documento guardado lleva su ámbito, su identidad, su revisión, su
procedencia y quién tiene autoridad sobre él. El repositorio contiene la norma, una
implementación de referencia que la cumple, ejemplos para aprender y los materiales
editoriales (libro, sitio, artículo) que la explican.

## Primer contacto: cinco minutos

Requisito: Node.js 22.13 o superior. Desde la raíz del repositorio:

```bash
npm --prefix replication/examples/ecosistema-app test
```

Debe terminar con `fail 0`. Esa aplicación no usa paquetes externos y es el mejor
lugar para empezar a leer código (ver «Orden de lectura»).

## Cómo está organizado

Las flechas indican quién manda sobre quién: la norma define, el código la cumple,
la evidencia lo comprueba y los materiales lo explican.

```text
specification/  ──►  replication/  ──►  replication/results, editorial/*/evidencia
   (norma)        (código y pruebas)          (evidencia)
        └──────────────────►  editorial/  ──►  libro-cobria/, sitio/, artículo
                           (fuentes de texto)     (materiales derivados)
```

| Carpeta | Qué contiene | ¿Se edita a mano? |
|---|---|---|
| `specification/` | Norma: Core, ecosistema, ADR, matrices de conformidad y trazabilidad. | Sí, con cuidado: es la fuente normativa. |
| `replication/src/core/cobria.mjs` | Núcleo de referencia de COBRIA Core, independiente del motor de datos. | Sí. |
| `replication/src/adapters/` | Adaptadores para MongoDB, CouchDB, PouchDB, LokiJS y OpenSearch. | Sí. |
| `replication/src/*.mjs` | Herramientas: generadores, auditor, conformidad, oráculo, matrices de decisión, CLI. | Sí. |
| `replication/examples/` | Aplicaciones de ejemplo y talleres (C5–C9, patrones, proyecto integral). | Sí. |
| `replication/tests/` | Pruebas de todo lo anterior (`node --test`). | Sí. |
| `replication/results/`, `historical/` | Resultados experimentales y datos históricos. | **No**: se regeneran con su comando. |
| `editorial/` | Fuentes de texto (currículo, patrones, glosario, bibliografía) y los controles de cada etapa de publicación (`c*`, `ep*`, `pc*`). | Las fuentes `*.json`, sí; las carpetas `evidencia/`, no. |
| `libro-cobria/` | Generador del libro, cuaderno y anexo (HTML a PDF). | Sí; los PDF se regeneran. |
| `sitio/` | Sitio web (React con Vinext). Ver [sitio/README.md](sitio/README.md). | Sí, salvo los archivos marcados «Generado». |
| `manuales/`, `partes/` | Manuales en Markdown y partes del documento maestro en LaTeX. | Sí. |
| `human-study/`, `preregistration/` | Protocolo y plantillas de estudios con personas, aún sin ejecutar. | Sí. |
| `output/` | Productos construidos (PDF, paquetes). | **No**: se regeneran. |
| `archivo/` | Material histórico retirado de la publicación. | No. |

## Orden de lectura recomendado

1. **La idea**: `MANIFESTO.md` y `specification/COBRIA-CORE-1.0.md`.
2. **Una aplicación pequeña y completa**: `replication/examples/ecosistema-app/`.
   Sus capas son presentación, aplicación, dominio, puertos e infraestructura;
   `data/arquitectura.json` describe la responsabilidad de cada archivo.
3. **El núcleo**: `replication/src/core/cobria.mjs` y sus pruebas
   `replication/tests/core.test.mjs`.
4. **Un adaptador**: `replication/src/adapters/mongodb-adapter.mjs`, para ver cómo el
   núcleo se conecta a un motor sin depender de él.
5. **Los patrones**: `replication/examples/patterns-r4/`, cada patrón con su
   código «antes» y «después» y sus pruebas.
6. **Cómo se publica**: [editorial/README.md](editorial/README.md), `editorial/build-curriculum.mjs` y [sitio/README.md](sitio/README.md).

## Convenciones que se repiten en todo el código

- **Capas con dependencias hacia adentro**: el dominio no importa interfaz,
  infraestructura, SDK ni claves físicas (ADR-0005).
- **Claves compactas solo en el Dater**: las letras `a`–`h` con las que se guarda un
  documento se traducen a nombres lógicos únicamente en los adaptadores de datos (ADR-0003).
- **Errores como códigos estables** (`TRANSICION_LINEAS_INVALIDAS`, `GLOB_LIMIT`, …);
  el texto para personas lo pone la presentación (ADR-0006).
- **Funciones puras donde se pueda**: la lógica que no necesita red ni navegador vive
  en módulos `*.mjs` sin efectos y se prueba con `node --test`.
- **Archivos generados**: llevan en la primera línea «Generado por … no editar». Para
  cambiarlos se edita su fuente y se ejecuta el comando que los produce.
- **Evidencia que no se toca a mano**: resultados, huellas SHA-256 y registros de
  revisión se regeneran con su comando declarado; editarlos a mano invalida la evidencia.
- **Español** en documentación, comentarios y textos visibles.

## Cómo comprobar todo

| Qué | Comando |
|---|---|
| Aplicación de ejemplo | `npm --prefix replication/examples/ecosistema-app test` |
| Núcleo, herramientas y ejemplos | `make verificar-replica` |
| Sitio web | `cd sitio && npm ci && npm test` |
| Versión pública completa (sin repositorios de referencia) | `make construir-publico && make verificar-publico` |
| Todo el repositorio | `make verificar` |

`make ayuda` lista los objetivos principales. Los nombres `verificar-c*`, `-ep*`,
`-pc*` y `-fase-*` corresponden a etapas históricas del proyecto; cada una tiene su
`ENTREGA.md` o `AUDITORIA-*.md` en `editorial/` o en la raíz.

## Estado de la documentación del código

Cada archivo de código se documenta con una cabecera (qué hace, de dónde lee, qué lo
prueba), un comentario por función y comentarios en las líneas que no son obvias.

| Área | Estado |
|---|---|
| `sitio/` | Documentado. |
| `libro-cobria/` | Documentado. Ver [libro-cobria/README.md](libro-cobria/README.md). |
| `editorial/` (scripts) | Documentado. Empiece por [editorial/README.md](editorial/README.md). |
| `replication/` | Documentado salvo los archivos congelados. En `examples/`, cada README tiene un mapa de archivos y el código no se comenta línea a línea porque el libro lo imprime. Ver [replication/README.md](replication/README.md#cómo-leer-el-código). |
