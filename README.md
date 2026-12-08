# COBRIA

COBRIA es un ecosistema abierto para ayudar a personas y agentes de inteligencia
artificial a diseñar, construir, comprender, probar, asegurar, desplegar, operar y
evolucionar software. Su parte científica, **COBRIA Core**, define cómo gobernar datos
canónicos y representaciones reconstruibles en bases de datos documentales NoSQL.

COBRIA no inventa las capas, los repositorios, CQRS ni los índices que usa: los
organiza en un método explícito, trazable y comprobable. Los principios están en el
[manifiesto](MANIFESTO.md).

> **Estado:** candidata pública `1.0.0-rc12`. Es una propuesta independiente, educativa
> y no estable. Las revisiones humanas independientes siguen pendientes; publicar no
> equivale a validar.

## Por dónde empezar

| Si quiere… | Empiece por |
|---|---|
| Leer y aprender | El [sitio público](https://cobria-atlas.sectagpt.chatgpt.site), el [libro](libro-cobria/) y la ruta de [manuales](manuales/README.md) |
| Programar desde cero | [De una idea a tu primera prueba](manuales/35-programar-desde-cero.md) y después [Tu primer proyecto](manuales/26-primer-proyecto-paso-a-paso.md) |
| Ver una aplicación completa | [`replication/examples/ecosistema-app`](replication/examples/ecosistema-app/README.md) |
| Elegir un patrón | [Core y patrones en la práctica](manuales/29-core-y-patrones-en-la-practica.md) y la [referencia de patrones](replication/examples/patterns-r4/README.md) |
| Leer el código | La [guía del código](GUIA-DEL-CODIGO.md): organización, orden de lectura y cómo comprobarlo |
| Consultar la norma | [`specification/`](specification/), empezando por el [mapa del ecosistema](specification/MAPA-ECOSISTEMA.md) |
| Revisar la evidencia científica | [`replication/`](replication/README.md) y la [procedencia](PROVENANCE.md) |

## Probarlo en cinco minutos

Requiere Node.js 22.13 o superior. Desde esta carpeta:

```sh
npm --prefix replication/examples/ecosistema-app test
npm --prefix replication/examples/ecosistema-app start
```

La aplicación de ejemplo no necesita paquetes externos, base de datos ni credenciales.
Para comprobar todo el repositorio (requiere además Python 3 y las dependencias de
`requirements-build.txt`):

```sh
make ayuda
make verificar
```

## Mapa del repositorio

| Carpeta | Contenido |
|---|---|
| [`specification/`](specification/) | Fuente normativa: Core, requisitos, decisiones (ADR) y fases |
| [`replication/`](replication/README.md) | Implementación de referencia, CLI, ejemplos, protocolos, pruebas y resultados |
| [`manuales/`](manuales/README.md) | Guías por tema y rutas de aprendizaje |
| [`libro-cobria/`](libro-cobria/) | Libro pedagógico y su generador |
| [`sitio/`](sitio/) | Sitio web interactivo |
| [`editorial/`](editorial/README.md) | Fuentes compartidas por libro y sitio, scripts de generación y entregas editoriales |
| `main.tex`, `portada.tex`, [`partes/`](partes/), `articulo-cobria.tex`, `referencias.bib` | Documento maestro y artículo científico en LaTeX |
| [`review/`](review/README.md), [`human-study/`](human-study/), [`preregistration/`](preregistration/) | Solicitudes de revisión, protocolo con personas y prerregistro |
| [`archivo/`](archivo/README.md) | Material reemplazado: PDF y paquetes antiguos, y en `archivo/registros/` las auditorías, cierres, hojas de ruta y notas de versión de cada fase |

La [estructura del repositorio](ESTRUCTURA-REPOSITORIO.md) explica las reglas de
responsabilidad entre carpetas.

## Proyecto y colaboración

- [Cómo contribuir](CONTRIBUTING.md), [mantenimiento](MAINTENANCE.md) y
  [seguridad](SECURITY.md).
- [Cambios por versión](CHANGELOG.md) y [cómo citar](CITATION.cff).
- [Instrucciones para agentes de IA](AGENTS.md).
- GitHub se usa solo como repositorio: GitHub Actions está deshabilitado. Los archivos
  de `.github/workflows/` se conservan porque varias pruebas locales verifican su
  contenido, pero no se ejecutan. Las comprobaciones se hacen con `make verificar`.
- El repositorio canónico es <https://github.com/billy-una/cobria>;
  `cobria-publico` publica el mismo árbol.

## Licencias

El código propio usa Apache-2.0 y los textos, CC BY 4.0. Las exclusiones y el detalle
por clase de archivo están en [LICENSES.md](LICENSES.md), [LICENSE](LICENSE) y
[NOTICE](NOTICE).

## Historia

La portada anterior, con el registro de las fases EP0–EP12, PC0–PC10 y C0–C15, se
conserva en [archivo/registros/README-HISTORICO.md](archivo/registros/README-HISTORICO.md).

Autor: Billy Jak Cordero Porras, Coto Brus, Costa Rica.
