# Procedencia y derechos del material COBRIA

**Versión del inventario:** 1.0.0  
**Corte:** COBRIA `1.0.0-rc12`  
**Autor responsable:** Billy Jak Cordero Porras  
**Naturaleza:** propuesta independiente, no certificada

Este documento permite determinar de dónde procede cada clase de material y bajo qué
condiciones se publica. El inventario verificable archivo por archivo se encuentra en
`editorial/provenance.json`; `make verificar-procedencia` comprueba rutas, tamaños y
huellas SHA-256.

## Mapa de derechos

| Clase | Procedencia | Licencia o condición |
|---|---|---|
| Código propio | Implementación escrita para COBRIA | Apache-2.0 |
| Texto y documentación | Redacción de Billy Jak Cordero Porras, con apoyo de herramientas de IA bajo revisión y responsabilidad del autor | CC-BY-4.0 |
| Ilustraciones | Ninguna. El autor las retiró del libro, del sitio y de los PDF el 7 de diciembre de 2026; las anteriores, generadas con una herramienta generativa, solo quedan en el historial de Git | No aplica |
| Diagramas SVG y figuras | Generados desde datos y código propios | CC-BY-4.0 |
| Datos experimentales | Cargas sintéticas y resultados producidos por los protocolos declarados | CC-BY-4.0 |
| Dependencias | Paquetes declarados por lockfile y SBOM | Licencia original de cada dependencia |
| Tipografías del libro y web | Inter y Roboto Mono locales, obtenidas de google/fonts en revisión fijada; fuentes y avisos íntegros en ambos productos; registro `editorial/fonts.json` | SIL Open Font License 1.1; no se atribuyen a COBRIA |
| Proyectos observados | Dos sistemas propios del autor, de operación hotelera y de eventos y multimedia, en commits congelados; un tercer sistema, de terceros, se retiró por PC-9 | Solo observación y referencia; no se copia ni relicencia su código |
| Artefactos históricos | Construcciones anteriores conservadas en `archivo/artefactos/` | No canónicos; mantienen el régimen aplicable a sus fuentes |

## Ilustraciones

COBRIA no contiene ilustraciones desde el 7 de diciembre de 2026, por decisión del autor. El
libro, el sitio y los PDF usan solo texto, código, diagramas generados desde código propio y
gráficas de resultados. La imagen para redes sociales (`sitio/public/og.png`) es tipográfica.

## Repositorios de referencia

COBRIA estudia estructura, responsabilidades y tensiones de ingeniería en dos repositorios
propios del autor. Un tercer sistema, de terceros, formó parte del estudio y se retiró el 1 de
diciembre de 2026 (PC-9); ya no se menciona ni se enlaza. Los commits se congelan para reproducibilidad. La ausencia
de una licencia raíz en el commit observado se registra como `sin licencia pública
declarada`; por ello COBRIA no presume permiso de copia y conserva únicamente
huellas, rutas y observaciones analíticas. Los dos repositorios son privados: aquí se designan
por su dominio y sin enlace, porque el lector no puede abrirlos. La dirección de cada uno queda
en los manifiestos de `specification/phase-23/`, que las verificaciones necesitan.

- Operación hotelera: commit
  `b7b0f8e83871df1220865931f53424d8dd39772c`.
- Eventos y multimedia: commit
  `10f497384f5a7ea2456aee32623194ea02924186`.

Los archivos `fontawesome-free/LICENSE.txt` encontrados dentro de dos repositorios
corresponden a una dependencia vendorizada y no conceden una licencia global sobre el
proyecto anfitrión.

## Dependencias y marcas

### Adaptación glob local del sitio

`sitio/vendor/glob-compat/` es código original COBRIA (Apache-2.0), no código
copiado de fast-glob, micromatch o braces. Su nombre de importación compatible es
`fast-glob`, versión privada `0.0.0-cobria.1`; no es una publicación oficial de ese
proyecto. El tarball local es un derivado reproducible de esas fuentes y se incluye
para la instalación determinista desde lockfile. Las pruebas comparan las fuentes
con el código y metadatos realmente instalados.

Se apoya en tinyglobby 0.2.17, proyecto de SuperchupuDev con licencia MIT,
procedencia: <https://github.com/SuperchupuDev/tinyglobby>. Esta dependencia y sus
dependencias conservan sus licencias, no se relicencian como Apache. La sustitución
debe retirarse o revisarse al cambiar consumidores; no se declara compatibilidad
general con toda la API de fast-glob. Véase `sitio/vendor/README.md`.

Los archivos `package-lock.json` y `replication/SBOM.cdx.json` son el inventario técnico
de dependencias. React, Node.js, TypeScript, MongoDB, CouchDB, OpenSearch, Cloudflare y
demás nombres pertenecen a sus titulares. Su mención describe interoperabilidad o
evaluación y no implica patrocinio.

## Límite de la declaración

### Corte bibliográfico y técnico EP7

`editorial/ep7/provenance-audit.json` contrasta las huellas del inventario anterior
y las fuentes tipográficas originales y derivadas.
El corpus de referencias y sus restricciones de consulta están en
`editorial/ep7/references.json` y `editorial/ep7/link-check.json`.
Las obras citadas se enlazan y parafrasean: no se relicencian ni se redistribuyen
sus textos o figuras como material propio COBRIA. El doble cribado sigue pendiente.

Este inventario es una declaración técnica y editorial del autor, no una opinión legal.
Si se detecta una atribución incorrecta, el recurso debe ponerse en cuarentena y quedar
fuera de la próxima distribución hasta corregir su procedencia.
