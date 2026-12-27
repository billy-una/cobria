# Paquete de réplica NoSQL de COBRIA

## Extensión 1.1

El núcleo vigente está en `src/core/cobria.mjs`. El modelo síncrono inicial se
conserva en `historical/memory-model/` únicamente para regresión histórica; sus
cinco pruebas siguen ejecutándose y no acreditan conformidad del núcleo actual.

La implementación de referencia añade un núcleo independiente del proveedor,
adaptadores por inyección para MongoDB y HTTP para CouchDB, requisitos trazables,
modelo de amenazas y estadística bootstrap. Los adaptadores distribuidos son código
ejecutable, pero no se atribuyen resultados mientras no se conecten a servidores reales
y se registre su topología.

Ejecute `npm test` para los contratos locales y `npm run statistics` para regenerar
p50, p95, p99, MAD e intervalos bootstrap. El protocolo completo está en
`PROTOCOL-1.1.md`.

Este directorio conserva el protocolo activo para evaluar COBRIA exclusivamente sobre
motores NoSQL documentales. Los artefactos de pilotos anteriores quedan fuera del corpus
confirmatorio y no sustentan cifras del artículo, la tesis ni el libro.

## Experimentos activos

- `P1`: consulta canónica indexada frente a proyección de cobertura.
- `P2`: operaciones, bytes, eventos y convergencia de escritura.
- `R1`: reconstrucción total, incremental y publicación por versión.
- `S1`: aislamiento multiinquilino y recuperación autorizada.
- `A1`: conjuntos reproducibles, fragmentos con evidencia y deriva.

## Matriz mínima

Cada experimento debe ejecutarse en dos motores documentales, tres escalas, diez ámbitos
y treinta corridas válidas por celda. Se congelan índices, semilla, región, forma de los
documentos, orden de cargas, calentamiento, criterios de descarte y versión del código.

## Motores y estado Core 1.0

La primera réplica congelada utiliza PouchDB 9.0.0 y LokiJS 1.5.12. Se ejecutaron dos
motores, tres escalas y treinta corridas por celda: 180 corridas en total. Las seis
celdas superaron conjuntamente P1, P2, R1, S1 y A1. Los datos crudos, resúmenes y macros
generadas se encuentran en `results/nosql-core-1.0/`.

Ejecute `npm ci && npm run all` para reconstruir pruebas, corridas y reporte. Estos
resultados corresponden a motores embebidos y no representan redes, regiones, cuotas o
facturación administrada.

Los controles exploratorios con SQLite y PostgreSQL se preservan únicamente en
`historical/sql-controls/`; están fuera del corpus confirmatorio NoSQL.

## Estado de la fase 1.3

- Publicación versionada, verificación de huella y rollback: probado localmente con LokiJS.
- Autorización por ámbito: probado con permisos separados de lectura y escritura.
- Oráculo y datos adversariales: disponibles en `src/oracle.mjs` y `src/adversarial-generator.mjs`.
- CI: `.github/workflows/ci.yml` describe pruebas y verificación de integridad, pero no se ejecuta: GitHub Actions está deshabilitado y la verificación es local (`make verificar`).
- SBOM: `npm run sbom` genera `SBOM.cdx.json` desde `package-lock.json`.
- Integración con clúster, ACL del motor, red y servicios administrados: pendiente de infraestructura externa.
- OpenSearch recupera listados grandes mediante paginación `search_after`; la prueba local cubre más de 10.000 documentos.
- `run-distributed-core12.mjs` acepta `COBRIA_OUTPUT_DIR` para no sobrescribir resultados históricos.

Los perfiles CQRS, Event Sourcing e índice especializado se conservan como controles
experimentales; no se presentan como implementaciones industriales equivalentes.

## Ética y seguridad

Solo se utilizan datos sintéticos, semirrealistas anonimizados o emuladores. No se deben
publicar credenciales, identificadores personales ni información de organizaciones.

## Cómo leer el código

Cada script de `scripts/`, `src/`, `analysis/`, `tests/`, `historical/` y `templates/`
empieza con un comentario que dice qué hace, qué lee, qué escribe y cómo se ejecuta.
Las funciones que no son evidentes llevan un comentario antes de su definición.

| Carpeta | Contenido |
|---|---|
| `src/core/` | Núcleo de COBRIA (`cobria.mjs`): huella, exigencia de ámbito, documento y manifiesto, repositorio, proyección, autorizador y publicador versionado. |
| `src/adapters/` | Adaptadores de LokiJS, PouchDB, MongoDB, CouchDB y OpenSearch con la misma interfaz. |
| `src/` | Kit de herramientas (`cli.mjs`, `toolkit.mjs`, `generator.mjs`, `auditor.mjs`), conformidad, oráculo y módulos de las fases 16–36 de evaluación. |
| `src/pc2/`, `src/pc3/` | Contratos y análisis confirmatorio congelados antes de medir. |
| `scripts/run-*.mjs` | Corridas de experimentos; escriben en `results/`. |
| `scripts/validate-*.py` | Validadores por fase; cada uno indica su orden `make`. |
| `scripts/` (resto) | Generadores, auditorías de navegador, empaquetado y revisión de candidatas. |
| `analysis/` | Estadística de los resultados (percentiles, bootstrap, pruebas pareadas). |
| `tests/` | Pruebas de `npm test` (`*.test.mjs`) y de `unittest` (`test_*.py`). |
| `examples/` | Aplicación de referencia y ejemplos del libro; cada uno tiene su README con un mapa de archivos. |
| `historical/` | Modelo en memoria y controles SQL del piloto; solo para regresión. |
| `protocol/`, `results/` | Protocolos congelados y resultados generados: no se editan a mano. |

### Archivos que no se comentan

Su huella SHA-256 está registrada fuera del manifiesto de release, así que añadir un
comentario rompería un congelamiento o una línea base:

- congelados por PC2 (`protocol/pc2-freeze-v1.json`, `pc2-analysis-freeze-01.json`):
  `src/pc2/*`, `scripts/freeze-pc2.mjs`, `scripts/check-pc2-analysis.mjs` y sus pruebas (enmienda aprobada: `protocol/pc2-enmienda-01.json`);
- registrados en la línea base C0 (`editorial/c0/coverage.json`): `src/core/cobria.mjs`,
  `src/auditor.mjs`, `src/conformance.mjs`, `scripts/run-r7-confirmatory.mjs` y varias pruebas;
- trazados por EP6 (`editorial/ep6/traceability.json`): `analysis/statistics_r7.py`.

`examples/` tampoco se comenta línea a línea: parte de su código se imprime tal cual en
el libro y en los PDF, ya revisados página por página.

Después de cambiar cualquier archivo de esta carpeta, regenere el inventario con
`make generar-manifiesto-paquete` y compruébelo con `make verificar-pc0`.
