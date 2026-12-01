# Auditoría de preparación pública — 4 de noviembre de 2026

**Naturaleza:** revisión asistida por IA sobre `3968ad0`. No es revisión independiente,
humana ni externa. Las tareas restantes están en el [plan de cierre](PLAN-CIERRE.md).

Las marcas indican el alcance: **[directo]** comprobado con comandos en esta sesión;
**[asistido]** comprobado por una revisión de lectura delegada, sin repetir aquí.

## Productos y fuente de verdad

| Producto | Autoridad | Fuente | Construcción | Copia web | Estado frente a v21 |
|---|---|---|---|---|---|
| Especificación | Normativa | `specification/` | `make construir-especificacion` | `COBRIA-especificacion.pdf` | Sin cambios desde `10a1601` |
| Artículo | Síntesis científica | `articulo-cobria.tex` | `make construir-articulo` | `COBRIA-articulo.pdf` | Sin cambios |
| Maestro | Desarrollo científico | `main.tex`, `partes/` | `make construir-maestro` | `COBRIA-documento-maestro.pdf` | Sin cambios |
| Libro | Pedagógica | `editorial/curriculum.json`, `libro-cobria/build-book.mjs` | `cd libro-cobria && npm run all` | `COBRIA-libro-web.pdf`, optimizado | Dos frases nuevas en la fuente del taller, no publicadas |
| Cuaderno y anexo | Práctica y trazabilidad | `libro-cobria/build-book.mjs` | `make construir-editorial` | PDF propios | Sin cambios |
| Lectores HTML | Alternativa de lectura | `editorial/ep9/` | `make generar-lecturas-ep9` | `/lecturas/` | Sellados por huella de las fuentes científicas |
| Sitio | Navegación pedagógica | `sitio/app`, currículo | `cd sitio && npm test` | Consume descargas y lectores | La v21 sale de otro repositorio, commit `1df3c37`, con parches de `editorial/ep12/` |
| Toolkit y evidencia | Verificación y empírica | `replication/` | `make verificar-replica` | No aplica | Sin cambios |

El sitio refleja contenido; no aprueba ni amplía la norma. Construir `sitio/` directamente
no reproduce la v21: falta aplicar `editorial/ep12/patch_delivery.py` **[asistido]**.

## Hitos y duplicados

Existen seis roadmaps. Solo EP0–EP12 es operativo; los demás se conservan como historia.

| Documento | Papel actual | Acción de hoy |
|---|---|---|
| `ROADMAP-ENTREGA-PUBLICA-COBRIA.md` | Criterios vigentes | Corregidos «plan pendiente» y «primer paso EP0» |
| `ROADMAP-CIERRE-ECOSISTEMA-COBRIA.md` | Arquitectura objetivo | Ya tenía aviso |
| `ROADMAP-REMEDIACION-PUBLICA-1.0.md` | Antecedente | Ya tenía aviso |
| `ROADMAP-CIERRE-C0-C15.md` | Antecedente | Aviso añadido |
| `ROADMAP-CORRECTIVO-COBRIA.md` | Antecedente | Aviso añadido |
| `manuales/11-estado-y-roadmap-integral.md` | Instantánea del 20-09 | Aviso añadido |
| `ROADMAP-1.X.md` | Evolución posterior a 1.0 | Sin cambios |

Las 20 incidencias EP0 figuran como `abierta` en `editorial/ep0/incidencias.json` porque es
un corte fechado; no se reescribe. Su lectura actual:

| Incidencias | Estado actual | Pendiente |
|---|---|---|
| EP-001 a 005 (web) | Contrastadas para v21 en EP12 | Mantenimiento manual |
| EP-006 a 008 (recorrido y ejemplos) | Implementadas y probadas localmente | Comprensión con personas (T1) |
| EP-009 a 011 (ciencia) | Reconciliadas en EP6 | Propuestas PC de esta auditoría |
| EP-012 (PC3) | Excluida justificadamente en EP8 | Sin corridas; no se afirma nada de PC3 |
| EP-013 (bibliografía) | Exploratoria en EP7 | Doble cribado (T5) |
| EP-014, 015, 020 (edición y accesibilidad) | Avance EP6 y EP9 | Lectura humana y tecnología de apoyo (T2, T4) |
| EP-016 (candidata) | Cerrada localmente en EP10; CI sustituida por política local | Ninguna CI remota se afirma |
| EP-017 (fuentes) | Sin autorizar | D19, T8 |
| EP-018 (flujo humano) | Flujo EP11 preparado | Toda la evidencia real |
| EP-019 (web) | Paridad local EP5 | Lectores reales |

## Hallazgos comprobados correctos

- **[directo]** `make verificar` en la base; `origin/main` en `10a1601`, 4 commits detrás.
- **[directo]** GET anónimo del 4-11-2026: portada 200; manifiesto `fed03e5d…` y libro `0eab7b59…` iguales a `identidad.json`.
- **[directo]** Seis documentos del ZIP de coordinación idénticos a sus fuentes; ZIP `8b25aed1…` igual a su registro.
- **[directo]** Enlaces Markdown relativos: un solo faltante en Git, una ruta a `output/` ignorada que sí existe localmente.
- **[asistido]** R7: 270 corridas, medias, dz, p y Holm recalculados coinciden; 8 favorables y 1 no concluyente.
- **[asistido]** 46 referencias sin duplicados y sin citas huérfanas; 17 áreas, 85 lecciones, 30 laboratorios, 30 patrones.
- **[asistido]** Licencias coherentes: Apache-2.0 para código y CC BY 4.0 para contenido. 141 URL del sitemap con ruta real.
- **[asistido]** Tarjetas L2 y P1: título, unidad, `describirCantidad` y `05-funcion.mjs` existen; salida `Colibríes observados: 3`.

## SQL y NoSQL

No hay ejemplos ni propuestas vigentes basados en SQL **[asistido]**. Sin ORM ni controladores
SQL en los `package.json`. Nada se borró. Para decisión editorial (D17):

| Ubicación | Caso | Tratamiento propuesto |
|---|---|---|
| `replication/historical/sql-controls/` | Histórico marcado, excluido de inferencia, sigue en `RELEASE-MANIFEST.json` | Conservar; decidir si sigue en el manifiesto |
| `specification/COBRIA-ECOSISTEMA-1.0.tex:160` | «controles históricos o alternativas» | Decidir si se retira «o alternativas» |
| `sitio/db/`, `sitio/drizzle/meta/`, `sitio/examples/d1/` | Carpetas vacías sin rastrear, probable residuo | Limpieza local opcional, decisión de Billy |
| Menciones en Core, artículo y pruebas | Exclusiones y guardias legítimas | Conservar |

Pero «NoSQL» casi no aparece en el recorrido inicial y no hay motor documental real hasta el
manual 33 (D14).

## Propuestas científicas, no aprobadas

Cada una cambiaría una afirmación o cifra. Ninguna se aplicó. **Ninguna contradice las cifras
del artículo**; R7 se mantiene.

| ID | Sev. | Ubicación | Hallazgo | Propuesta e impacto |
|---|---|---|---|---|
| PC-1 (aplicada 14-11, sin publicar) | **Alta** | `partes/antecedente-evaluacion-embebida.tex:5-18` | **[directo]** Cita `nosql-core-1.0` como fuente, pero publica 1,186; 13,589 y 69,291 ms, mientras esa fuente da 3,659; 24,803 y 125,400 ms. Otra corrida figura en `COBRIA-resultados-Core-1.0.json`; sin crudos localizados **[asistido]** | Citar la corrida real o regenerar la tabla. Afecta al maestro publicado; la dirección no cambia |
| PC-2 (aplicada 14-11, sin publicar) | Media | `conformance.mjs:28,32,107` | **[asistido]** P1 mide primero la lectura canónica y aprueba por equivalencia, no por mejora | Ampliar `COBRIALimiteHistoricoRSeven` |
| PC-3 (aplicada 14-11, sin publicar) | Media | `articulo-cobria.tex:254-256` | **[directo]** «Nativa en arm64»: OpenSearch corrió en contenedor arm64 sobre VM Colima; MongoDB y CouchDB, amd64 sobre VM x86_64. El incidente de plataforma no se declara | Precisar y advertir contra comparar motores |
| PC-4 (aplicada 14-11, sin publicar) | Media | `parte-v:394,444-445` | **[asistido]** «Migración real y gradual»: el CSV pasa de 143 a 0 en un día | Retirar «gradual» y acotar |
| PC-5 (aplicada 14-11, sin publicar) | Media | `articulo:434`, `parte-vii:22`, `parte-v:644,842,857` | **[asistido]** «Evita», «impide», «generalizable», aunque S1 solo ensaya el adaptador | «Busca», «obliga a comprobar» |
| PC-6 (aplicada 14-11, sin publicar) | Media | `main.tex:93`, `parte-vi:22` | **[asistido]** Dice que los nombres se omiten, pero `PROVENANCE.md` y el anexo los publican | Reformular como anonimización editorial (D18) |
| PC-7 (redactada, apartada) | Media | `parte-vii:52-53` | **[asistido]** «Conclusiones vigentes se apoyan en R7» frente a «histórico» en EP6 | Etiquetar como histórico confirmatorio interno |

Además faltan en el artículo las declaraciones de financiación, conflictos, disponibilidad,
licencia, contribuciones y uso de IA **[directo]**: bloquean el envío a revista, no el preprint
(D11, C2). `articulo:212-213` y `parte-vi:75-76` describen datos de ejecución que los
manifiestos no contienen: aclarar que son requisitos de diseño **[asistido]**.
`parte-v:863-865` promete una ejecución que la Parte VI no realiza **[asistido]**.

### Aplicación de PC-1, 14 de noviembre de 2026

- `partes/antecedente-evaluacion-embebida.tex`: las 18 cifras pasan a las de
  `replication/results/nosql-core-1.0/summary.json`, recalculadas desde sus 180 corridas
  crudas con la mediana superior del script. Se declara la corrida del 24 de agosto, de la
  que solo queda un resumen sin crudos, y que no se usa.
- Defecto previo corregido de paso: Pandoc descartaba `\path{}`, y el lector publicado mostraba
  «Su fuente es el conjunto .». Se usa `\texttt{}` con `\allowbreak` en este capítulo y en
  `parte-r8-evidencia-confirmatoria.tex`.
- Derivados regenerados con Pandoc 3.12.1 oficial (SHA-256 `c2146cf3…`, sin instalar):
  `maestro.html` y `scientific-manifest.json`. Con fuentes sin cambios la regeneración
  reproducía los derivados byte a byte; una figura cambió una vez solo por el orden de sus
  glifos y volvió a su huella al repetir.
- Maestro compilado: 205 páginas y 0 cajas desbordadas, igual que la base.
- No cambia R7, el artículo, la copia ciega ni los PDF publicados: queda para la siguiente candidata.

### Aplicación de PC-2, 14 de noviembre de 2026

- `\COBRIALimiteHistoricoRSeven`, en su fuente `editorial/ep6/build.mjs`, declara ahora tres
  límites de P1 en R7. La lectura canónica abarca todo el ámbito frente a una proyección con
  un tercio (334 de 1 000). Se mide siempre primero. Y la aprobación por corrida exige solo
  equivalencia; el tiempo se evalúa en el análisis estadístico.
- Comprobado en `replication/src/conformance.mjs`, sin cambios desde el 2 de septiembre, y en
  `run-r7-confirmatory.mjs`, que lo usó el 23 de septiembre.
- Regenerados con sus comandos: `synthesis.tex` (`make generar-ep6`) y los lectores de artículo,
  maestro y copia ciega (Pandoc 3.12.1; dos ejecuciones idénticas).
- Artículo y copia ciega pasan de 17 a 18 páginas; maestro, 205. Cero desbordes. No cambian
  cifras ni la tabla de diseño, que ya se presenta como criterio de diseño.

### Aplicación de PC-3, 14 de noviembre de 2026

- Artículo (y con él la copia ciega) y capítulo R8 del maestro: MongoDB y CouchDB corrieron en
  contenedores amd64 dentro de una VM x86_64 emulada sobre Apple silicon; OpenSearch, en un
  contenedor arm64 dentro de una VM arm64. Se declara el fallo de OpenSearch bajo emulación
  (`SIGILL`) de la prueba distribuida preliminar y que los tiempos no se comparan entre motores.
- Fuentes: `environment.json` de cada motor en `core-r7-confirmatory` y
  `core-1.3-distributed/opensearch-3.2.0-incident.md`.
- El libro publicado no repite la frase. Una copia está en la plantilla `frontMatter` de
  `libro-cobria/build-book.mjs`, que el generador no usa; no se tocó.
- `manuales/14-auditoria-r7-evidencia.md` dice «ARM nativo» en el sentido de arquitectura sin
  emulación, que es correcto; se conserva.
- Lectores regenerados dos veces, idénticos. Artículo y copia ciega: 18 páginas; maestro: 205.
  Cero desbordes.

### Aplicación de PC-4, 14 de noviembre de 2026

- `parte-v-implementacion-casos.tex`: «migración real y gradual» pasa a una migración real
  observada en seis hitos de una misma jornada (22 de agosto de 2026, de 16:07 a 23:14,
  66 commits): importaciones directas 143 → 136 en tres hitos y 0 en el cuarto.
- «Evidencia concreta de que COBRIA puede funcionar como arquitectura evolutiva» pasa a un caso,
  una jornada y un sistema, sin generalización a otros sistemas o plazos.
- Fuente: `replication/historical/sql-controls/results/phase2/longitudinal/architecture-evolution.csv`.
  La carpeta se llama `sql-controls`, pero estos datos son recuentos de Git, no SQL.
- En el mismo pasaje se aplicó E-TEX-4 («una nueva prueba», «importaciones directas», «de la
  interfaz», «consumidores heredados», dos veces).
- `make generar-ep6` actualizó la huella de esta fuente en `traceability.json`. Lectores
  regenerados dos veces, idénticos. Maestro: 205 páginas, cero desbordes.

### Aplicación de PC-5, 14 de noviembre de 2026

| Ubicación | Antes | Ahora |
|---|---|---|
| Artículo, Discusión (y copia ciega) | El ámbito explícito «evita que» optimización y recuperación debiliten la autorización | Obliga a comprobarla también al optimizar y recuperar; en R7, S1 lo ensayó en el adaptador, no frente a un proveedor de identidad |
| `parte-vii`, síntesis | «evitar que» recuperación o agentes crucen fronteras | Comprobar que no las crucen |
| `parte-v`, contribución | Una frontera que «impide» adquirir autoridad | Una frontera diseñada para que no se adquiera |
| `parte-v`, generalización | «La contribución generalizable es el mecanismo» | Lo que podría generalizarse, y aún está por comprobar |
| `parte-v`, síntesis | Arquitectura «evaluada» | Con evaluación interna |

Se conservan, por describir el propósito de un método y no un resultado: los otros «evita» del
artículo (modelo de costos, matriz de hipótesis y separación de productos) y el criterio de
«entidad migrada» de `parte-v`. Se corrigió además otra «consumidores heredado» del mismo
capítulo. Lectores regenerados dos veces, idénticos; artículo y copia ciega con 18 páginas,
maestro con 205, cero desbordes.

### Aplicación de PC-6, 14 de noviembre de 2026

- `main.tex`, declaración inicial: «No se publicarán nombres comerciales… ni detalles que
  permitan identificar organizaciones» pasa a decir que los seudónimos son una convención
  editorial, no anonimato efectivo. Los repositorios son del autor, y la procedencia y el anexo
  registran nombres y enlaces. No se publican su código, credenciales ni datos personales.
- `parte-vi`: «Sus nombres se omiten» pasa a seudónimos editoriales que no garantizan anonimato.
- Se conservan `parte-v:88` y `parte-i:580`, que son correctas.
- No se retiró ningún nombre: eso es D18. La copia ciega sigue siendo reidentificable por su
  dominio y por el nombre COBRIA.
- Lectores regenerados dos veces, idénticos. Maestro con 205 páginas y cero desbordes.

### PC-7, aplicada el 30 de noviembre de 2026 con C12

Se apartó el 28 de noviembre de 2026 porque los lectores HTML no pueden regenerarse sin TeX
(`latex` y `dvisvgm`). Reaplicar estos dos cambios, ejecutar `make generar-ep6`, regenerar los
lectores con Pandoc 3.12.1 y verificar:

- `partes/parte-vii-sintesis-nosql.tex`: «Las conclusiones vigentes se apoyan en R7:
  \COBRIARSevenObservations{} observaciones confirmatorias internas sobre MongoDB…, CouchDB… y
  OpenSearch….» pasa a «El conjunto histórico R7, confirmatorio interno según su protocolo y
  obtenido con el arnés anterior a los contratos PC2, reúne \COBRIARSevenObservations{}
  observaciones sobre MongoDB…, CouchDB… y OpenSearch…; no valida retrospectivamente esos
  contratos.»
- `editorial/ep6/build.mjs`, `\COBRIAAnalisisSeparado` (E-TEX-6): «intervalos puntuales de mediana
  mediante 5000 remuestras» pasa a «intervalos de percentiles bootstrap de la mediana con 5000
  remuestras», comprobado en `replication/analysis/statistics_r7.py`.

### PC-8, aprobada por Billy y aplicada el 30 de noviembre de 2026 con C12

Billy aclaró al dar los datos de D11 que el sistema de operación comercial lo programó por encargo de un cliente,
que es su titular, y que él no tiene su autoría. `main.tex:93-94` (texto de PC-6) dice que
«los tres repositorios son del autor». Propuesta: «los tres repositorios fueron programados
por el autor; dos son proyectos propios y el tercero es titularidad de un cliente, con
permiso de estudio y cita». Cambia una afirmación del maestro y está sellado por los lectores
EP9: se aplica con C12 cuando vuelva TeX Live. `PROVENANCE.md`, que no
está sellado, ya se corrigió.

## Erratas (aplicadas el 30 de noviembre de 2026 con C12)

Se aplicaron y se **revirtieron**: los lectores EP9 sellan la huella de las fuentes
científicas y `make verificar` falló correctamente. Se aplican con otra candidata (C12).

| ID | Ubicación | Cambio |
|---|---|---|
| E-TEX-1 | `parte-i:421` | «dla organización» → «de la organización» |
| E-TEX-2 | `parte-i:503` | «Servicios servicios internos» → «Servicios internos» |
| E-TEX-3 | `parte-iv:597` | «característicass» → «características» |
| E-TEX-4 (aplicada 14-11 con PC-4) | `parte-v:393,404,432,433,779` | «un nuevo prueba», «importaciones directos», «del interfaz», «consumidores heredado» (dos) |
| E-TEX-5 | `articulo:157` | «.» → «;» en la enumeración |
| E-TEX-6 | `editorial/ep6/synthesis.tex:6` | «intervalos puntuales» son intervalos bootstrap |
| E-TEX-7 (D17, 30-11) | `specification/COBRIA-ECOSISTEMA-1.0.tex:160` | «como controles históricos o alternativas,» → «como controles históricos,». Ningún código vigente usa SQL como alternativa |

## Sitio y especificación

Requieren otra versión o tocan la fuente normativa: no se editaron.

| Sev. | Ubicación | Hallazgo |
|---|---|---|
| Mayor | `sitio/public/downloads` | **[directo]** 24 archivos publicados fuera del manifiesto, incluido `COBRIA-Core-1.1-borrador.md`, que `release-scope.json` excluye (D13) |
| Mayor | `sitio/public/trazabilidad.json` | **[directo]** 16 filas frente a 18 requisitos: faltan `WRT`, `TRN`, `FRS`, `OWN`; sobran `VSN`, `CON` (D12) |
| Mayor | Matrices 1.2 frente a actual | **[asistido]** `AUT`, `ID`, `PRV` pasan de parcial a cubierta sin justificación (D12) |
| Mayor | `replication/scripts/generate-traceability.mjs:11` | **[directo]** Escribe fuera del repositorio; está sellado por el manifiesto (C4) |
| Mayor | `specification/phase-2/TRAZABILIDAD.md`, `REQUISITOS-ECOSISTEMA.md` | **[asistido]** «planificada» frente a «executed» en fases 9 y 11 (C10) |
| Mayor | `editorial/canonical.json:14` | **[directo]** Etiqueta `ecosistema-1.0.0-rc2` inexistente (D15) |
| Menor | `sitio/app/recursos/page.tsx:9` | **[asistido]** «Publicación candidata del 2026-09-23» |
| Menor | `lecturas/manifest.json` | **[asistido]** Expone `"published": false` en público |
| Menor | `replication/CITATION.cff:9`, `CONFORMANCE-1.0.json:4` | **[directo]** Siguen en rc1; el primero está en el paquete sellado |
| Menor | `specification/MAPA-ECOSISTEMA.md` | **[asistido]** «manual planificado» obsoleto; lista de 17 nombres distinta de `IDENTIDAD` |
| Menor | `sitio/app`, `/privacidad` | **[asistido]** No dice «versión 21» ni «preprint»; no nombra las licencias |

Enlaces a repositorios de referencia, tomados solo de `PROVENANCE.md:43-47`, sin comprobar
remotamente: `github.com/billy-una/BSHandball` y `github.com/billy-una/CRMHOTEL`; un tercer
enlace, de un sistema de terceros, se retiró por PC-9. No se modificaron.

## Pedagogía

Todas las rutas, comandos y scripts citados en los manuales 26–35 existen, y las diez unidades
reproducen sus salidas en una copia temporal **[asistido]**. Los pendientes son C5–C9 y D14.
No se comprobó comprensión real: eso solo puede medirlo T1.

## Cambios de esta auditoría

- **Estados:** `ROADMAP-ENTREGA-PUBLICA-COBRIA.md`, `PUBLICATION-READINESS-1.0.0.md`,
  `INCIDENCIAS-CONOCIDAS-1.0.0-rc2.md`, `CHANGELOG.md`, `ROADMAP-CIERRE-C0-C15.md`,
  `ROADMAP-CORRECTIVO-COBRIA.md`, `manuales/11-…`, `editorial/ep1/ENTREGA.md`,
  `editorial/evaluacion-libro-web/ENTREGA-COORDINACION.md`.
- **Entrada y metadatos:** `README.md`, `manuales/README.md`, `manuales/14-rutas-de-aprendizaje.md`,
  `CITATION.cff`, `editorial/products.json`, `ENVIO-ARTICULO-CIENTIFICO.md`,
  `preregistration/DEPOSIT-CHECKLIST.md`.
- **Taller inicial:** `editorial/ep2/recorrido.mjs` y sus derivados, generados con
  `make generar-ep2` y `build-book.mjs`.
- **Nuevos:** este archivo, `PLAN-CIERRE.md`, y `TARJETAS-ACCESIBILIDAD.md`, que se incorporó a ELW21-P2.
- **Evaluación, posterior:** enmiendas E1–E9 en `editorial/evaluacion-libro-web/` y paquete ELW21-P2 ([registro](../evaluacion-libro-web/VERIFICACION-P2.json)).
  Los hallazgos del cuerpo describen la base; ELW21-P1 se conserva en `historico/`.

## Verificaciones ejecutadas

Entorno: macOS, Node 22.23.2, Python de `output/tools/ep10-python`. Local; sin GitHub Actions.

| Comando | Resultado |
|---|---|
| `make verificar` con Python del sistema, árbol limpio | Falló: faltaba Pillow. Causa de entorno; `requirements-build.txt` ya lo declara |
| `make verificar` con el entorno del proyecto, árbol limpio | Código 0 |
| `make verificar`, tras erratas y arreglo del generador | Falló 3 veces: derivado EP6, sello de lectores EP9 y manifiesto de réplica. Se revirtieron esos cambios y se pasaron al plan |
| `make verificar`, cambios finales | Código 0; repetido al cerrar este registro |
| `git diff --check` | Sin avisos |

No se ejecutaron `make verificar-publicacion` ni construcción de PDF. Las pruebas de `make`
son condición técnica necesaria; no aprueban el libro ni autorizan publicar.
