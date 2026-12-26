# PC-9: retirar el tercer sistema estudiado

**Estado:** propuesta del 1 de diciembre de 2026; decisiones 1 a 4 tomadas por Billy ese día (ver abajo). Pendiente de aplicar; cada cambio de afirmación científica se mostrará antes.
**Decisión de Billy:** el sistema de operación comercial, de un cliente, no se volverá a
mencionar; por eso no se pedirá su permiso escrito. Alcance elegido: retirarlo por completo.

Este documento no nombra el sistema. Las rutas de archivo que contienen su nombre se agrupan por
carpeta.

## Límite que no se puede cambiar

Lo ya publicado sigue existiendo: el historial de `billy-una/cobria` en GitHub (commits, ramas y
etiquetas rc1 a rc4), la versión 21 del sitio y las copias de seguridad. Reescribir el historial
público exigiría un envío forzado, que el plan prohíbe. PC-9 actúa sobre el árbol vigente y sobre
la siguiente candidata.

## Inventario (59 archivos vigentes)

| Grupo | Archivos | Qué contiene | Cambio propuesto |
|---|---|---|---|
| A. Texto científico | `articulo-cobria.tex`, `main.tex`, partes I, V, VI y VIII, `editorial/ep6/build.mjs` y `claims.json` | Tercer perfil «operación comercial» (N3), «tres perfiles/sistemas», declaración de conflictos que lo menciona, perfil de carga N3 del manual de réplica | Pasar a dos perfiles (N1, N2); retirar N3 y el dominio comercial; ajustar la declaración de conflictos. **Cambia afirmaciones científicas** |
| B. Evidencia de fases 19 y 21 a 28 | 23 archivos en `specification/phase-19`, `21`, `22`, `23`, `24`, `27`, `28` y `4`, `5` | Piloto de adopción, manifiestos, informes, comparación de tres proyectos, dossier (72 preguntas = 3 × 8 × 3), claves de coordinación | Retirar los archivos propios del tercer sistema y regenerar con sus comandos los agregados (comparación, dossier, revisión dimensional) con dos proyectos: 48 preguntas, 16 decisiones |
| C. Scripts, validadores y pruebas | 15 archivos en `replication/scripts`, `replication/tests`, `replication/src`, `Makefile` | Validadores de fases 19, 21-23, 25, 27, 28; guardas que comprueban que el nombre *no* aparece | Ajustar a dos proyectos. Las guardas negativas compararían una huella del nombre, no el nombre escrito |
| D. Documentación y procedencia | Manuales 10, 11, 13 y 24, `README.md`, `PROVENANCE.md`, `editorial/provenance.json`, `editorial/sources/`, una auditoría en la raíz, `ROADMAP-CORRECTIVO`, `GUIA-REPRODUCCION-RC2` | Nombre, enlace, commit congelado y auditoría propia | Retirar menciones, enlace y auditoría |
| E. Libro y anexo técnico | `libro-cobria/build-book.mjs`, `anexo-tecnico.html` | Tabla de la fase 23 con los tres proyectos por nombre (página 3 del anexo) | Dos proyectos, sin el tercero |
| F. Registros históricos y congelados | `editorial/c0/frozen-inputs.json`, `review/RC2-LOCAL-2026-10-17.json`, auditorías de cierre y C12, `editorial/ep7/provenance-audit.json`, evidencia EP10/EP12 y `editorial/historico/` | Copias literales o huellas de estados anteriores | Ver decisión 2 |
| G. Workflow | `.github/workflows/ci.yml` | Clona el repositorio del tercer sistema como referencia | Ver decisión 3 |

## Decisiones que necesito de Billy

1. **Archivos propios del tercer sistema (grupo B y la auditoría de la raíz).** Propuesta: copiarlos
   fuera del repositorio, a `respaldos-cobria/retirados-pc9/` con su huella, y retirarlos del árbol
   con `git rm`. Siguen en el historial público.
2. **Registros históricos y congelados (grupo F).** Opción a: también se depuran, re-congelando C0
   y marcando la sustitución. Opción b: se conservan como registro de lo que existió, porque ya son
   públicos en el historial. Propuesta: a para C0 y la auditoría de cierre (vigentes), b para la
   evidencia EP10/EP12 y `historico/` (registro de lo publicado).
3. **Workflow `ci.yml`.** Actions está deshabilitado. Propuesta: retirar solo el paso que clona el
   tercer repositorio, sin tocar el resto, dejando constancia de que es un cambio de política.
4. **Candidata.** Todo lo anterior cambia artículo, maestro, libro y web: saldría como **rc5**, con
   reconstrucción, inspección, EP10 y entrega v22 nuevas. La v22 preparada sobre rc4 quedaría
   sustituida antes de publicarse.

## Orden de aplicación propuesto

1. Grupos C, B y D: validadores y evidencia; regenerar agregados con sus comandos.
2. Grupo A: textos científicos, con cada cambio de afirmación mostrado antes de aplicarlo.
3. Grupos E, F y G según las decisiones.
4. Comprobación: búsqueda sin resultados del nombre en el árbol vigente y `make verificar`.
5. rc5: identidad, reconstrucción, inspección y EP10/EP12, como en rc4.

## Decisiones de Billy (1 de diciembre de 2026)

1. Archivos propios: copia privada con huella en `respaldos-cobria/retirados-pc9/` y `git rm`.
2. Registros: mixto. Se depuran C0 y la auditoría de cierre; se conservan la evidencia EP10/EP12 y
   `editorial/historico/`.
3. `ci.yml`: se retira solo el paso que clona el tercer repositorio.
4. Candidata: rc5 con PC-9; la entrega v22 sobre rc4 queda sustituida sin publicarse.

## Cambios en el texto científico (aprobados por Billy y aplicados el 1 de diciembre de 2026)

Ninguna cifra experimental cambia: R7, PC2, PC3 y el arnés no usan el tercer perfil. Cambia el
alcance de la observación estructural, de tres perfiles a dos.

| # | Dónde | Ahora | Propuesta |
|---|---|---|---|
| S1 | `editorial/ep6/build.mjs`, macro `\COBRIAPerfilesCientificos` | «tres perfiles… A/N1 y B/N2… N3 amplía la observación con un corte posterior» | «Se consideran dos perfiles documentales anonimizados, A/N1 y B/N2, procedentes del inventario original de dos implementaciones propias del autor. Una observación complementaria de un tercer sistema, de terceros, se retiró del estudio. La profundidad de observación no constituye una muestra de equipos independientes.» |
| S2 | `editorial/ep6/claims.json`, EP6-C02 | «tres perfiles… N3 una observación posterior» y fuente del tercer sistema | «dos perfiles con inventario original detallado»; fuente solo `parte-v` |
| S3 | Artículo, Método | «Los dominios son eventos y multimedia, operación hotelera y operación comercial.» | «Los dominios son eventos y multimedia y operación hotelera.» |
| S4 | Artículo, Resultados | «Los tres perfiles contienen…» | «Los dos perfiles contienen…» |
| S5 | Artículo, Declaraciones | Conflictos: menciona el sistema comercial del cliente | «Los dos sistemas estudiados son proyectos propios del autor. Que el autor haya participado en su desarrollo se trata como amenaza a la validez…» |
| S6 | Maestro, declaración inicial | «el tercer perfil es una observación complementaria…»; «tres repositorios… el tercero es titularidad de un cliente» | Solo Sistema A y Sistema B: «los dos repositorios son del autor»; la observación complementaria se retiró |
| S7 | Parte I, objetivos y aportes | «tres perfiles anónimos/anonimizados» | «dos perfiles» |
| S8 | Parte I, inventarios | «El perfil comercial N3 procede de una observación complementaria…» | Se suprime la frase |
| S9 | Parte V | «N3 corresponde a operación comercial…» y el párrafo de su observación del 8 de octubre | Se suprime el párrafo |
| S10 | Parte VI | «tres aplicaciones… operación comercial… Las tres emplean»; fila N3 de la tabla; «Los tres perfiles exhiben…» | «dos aplicaciones… Las dos emplean»; sin fila N3; «Los dos perfiles exhiben…» |
| S11 | Parte VIII, generación de cargas | Perfil de carga N3 (inventario, ventas y cierres) | Solo N1 y N2 |

## Estado de aplicación (1 de diciembre de 2026)

- Aplicado: grupos A a E y G, con nota anónima de origen en la fase 19. 13 archivos propios
  copiados con huella a `respaldos-cobria/retirados-pc9/` y retirados con `git rm`.
- Fases 23 a 30 con dos proyectos: 48 decisiones dimensionales, 96 juicios esperados y acuerdo
  de la revisión simulada recalculado (0,875; kappa 0,778).
- `editorial/pc9/check.py` busca los identificadores por huella sin escribirlos; queda en dos
  registros sellados por bytes: las entradas congeladas de C0 (auditoría de la línea base) y el
  registro local de RC2. Billy decidió conservarlos como históricos, igual que la evidencia
  EP10/EP12, porque cambiarlos rompería su verificación; `check.py` los excluye.
- `make verificar` termina con código 0. Falta preparar rc5: reconstrucción, inspección, EP10 y
  una entrega v22 nueva.

## Registros congelados C0 y RC2 (aprobado por Billy y aplicado el 26 de diciembre de 2026)

La decisión 2 pedía depurar C0, pero sus copias congeladas y el registro RC2 conservaban el nombre y
estaban exceptuados del verificador. Se sustituyó por `[retirado por PC-9]` en cinco textos de
`editorial/c0/frozen-inputs.json` y en `review/RC2-LOCAL-2026-10-17.json`, y se retiró la excepción.
`editorial/c0/redacciones-pc9.json` guarda la huella original y la redactada de cada texto; el
inventario y la auditoría C0 no cambiaron. El nombre sigue en los commits anteriores ya publicados.
