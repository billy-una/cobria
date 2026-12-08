# Consolidación local de COBRIA — 2 de noviembre de 2026

## Alcance y autoridad

El autor pidió consolidar el repositorio y preparar la evaluación del libro y la
web, sin usar GitHub Actions. Se reúnen en Git los cambios locales de EP10–EP12,
las correcciones de entrega y la preparación de evaluación. No se modifica Core
1.0, no se recompilan los documentos publicados ni se ejecutan experimentos nuevos.
No se realiza un despliegue, reclutamiento o envío de mensajes como parte de este paso.

## Identidades que se conservan

| Elemento | Identidad y función |
| --- | --- |
| Repositorio canónico | https://github.com/billy-una/cobria |
| Directorio local | copia de trabajo del autor (ruta local omitida) |
| Base documental congelada | `10a16014bc4972a560f3ff54479fb74d992975ea` |
| Fuente del alojamiento publicada | `1df3c372f6cf0e7ac233460735ad735e1bb6e940` |
| Publicación actual documentada | Sites 21, candidata educativa y preprint |
| Preparación de evaluación | `ELW21-P1`, sin aprobación ni participantes |

El nuevo commit de consolidación se consulta con `git log`; no se introduce una
referencia circular a su propio SHA dentro de los archivos que contiene. Los SHA
anteriores siguen identificando sus artefactos originales, no este commit nuevo.
Los recibos históricos se mantienen, incluidos los intentos rechazados 19 y 20.

Las correcciones de entrega se conservan en `editorial/ep12/`: `native.py`,
`native-build.mjs`, `patch_delivery.py`, `asset-delivery.mjs` y sus pruebas. El plan
publicado y los recibos están en `editorial/ep12/evidencia/publicacion-20261102/`.
La carga ensamblada, los ZIP y las herramientas locales siguen en `output/`,
ignorados por Git: sus huellas y procedencia sí se conservan en el repositorio.
No se incorporan los repositorios originales observados, credenciales, dependencias,
PDF regenerados ni respuestas reales de participantes.

## Verificación y conservación

Antes de confirmar: revisión del diff, detección dirigida de credenciales o URL
firmadas, comprobación de los manifiestos de evidencia, paquetes extraídos y
pruebas locales. Se ejecutan `make verificar-evaluacion-libro-web` y `make verificar`.
Los ensayos sintéticos no se presentan como participantes humanos.

La rama de respaldo local `respaldo/antes-consolidacion-20261102` conserva el HEAD
anterior. El commit de consolidación conserva los cambios revisados; no se hace
reset, squash, rebase ni eliminación de los respaldos o evidencia anteriores.

## Límite del remoto

La consulta Git de solo lectura confirmó `main` remoto en `10a1601` antes del cambio.
Los workflows `ci.yml` y `portable.yml` se activan con push. Por eso este paso
**confirma localmente y no hace push**, ni consulta o ejecuta Actions. No se afirma
que GitHub ya contenga el commit nuevo. Los workflows permanecen sin modificar.
Una sincronización remota futura deberá resolver explícitamente ese disparador
sin ejecutar Actions; no se deduce autorización para ejecutarlos de este documento.

## Evaluación preparada

El protocolo propone 12 sesiones principales y 2 de accesibilidad adicionales,
con tareas, ayuda H0–H3, tiempos, barreras, abandonos y retest. El tamaño es una
propuesta de conveniencia, no una muestra reclutada ni una garantía estadística.
La coordinación debe aprobar custodia, conservación, retiro, consentimiento y
criterios antes de comenzar. Los originales y decisiones humanas se guardan
privadamente y se tramitan con EP11. La preparación no cierra ninguna puerta humana.

## Resultado local

`make verificar` terminó con código 0, incluidas las 40 pruebas de EP12 y las
4 de preparación de evaluación. Los dos ZIP pasaron sus manifiestos; la copia
extraída ejecutó el ejemplo inicial, el cambio a cinco tucanes y la prueba del
taller. Core conserva su huella. [VERIFICACION.json](../../editorial/evaluacion-libro-web/VERIFICACION.json)
vincula el registro y sus límites. La muestra, el consentimiento y la evaluación
con personas continúan sin aprobar ni ejecutar.

## Corrección de portabilidad posterior

Después del commit `3a62a1a` se corrigió una referencia que distinguía archivos
solo por mayúsculas. [La errata](../../editorial/ep12/evidencia/publicacion-20261102/ERRATA-PORTABILIDAD.md)
conserva el alcance: se reconsultó titularidad y se registró una ruta inequívoca,
sin modificar documentos, publicación ni autorización. La verificación completa
volvió a pasar, incluidas 5 pruebas de evaluación y 40 de EP12.
[Registro](../../editorial/evaluacion-libro-web/VERIFICACION-PORTABILIDAD.json).
