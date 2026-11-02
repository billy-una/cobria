# Tarjetas de tareas

La coordinación fija los tiempos y el tamaño de la ronda antes de las tareas.
Estos perfiles son propuestas, no personas reclutadas ni participantes confirmados.

| Tarea | Perfil propuesto | Entrega observable |
|---|---|---|
| revision-tecnica | Persona con experiencia en diseño de software y datos documentales | Requisito ambiguo, ubicación, caso adverso y alternativa; o razones y evidencia de no encontrarlo |
| revision-editorial | Lector del público principiante | Recorrido de una lección y ejercicio, tiempo, errores, dudas y puntos de abandono |
| accesibilidad | Persona que use la tecnología de apoyo evaluada | Buscar, navegar y copiar código; registrar tecnología, tarea y barrera exactas |
| transferencia-c2 | Equipo o persona que no haya diseñado COBRIA | Implementación propia C2, SHA, pruebas superadas/total, errores de interpretación y consultas al autor |
| replica-externa | Persona con otro equipo y experiencia de instalación | Equipo, entorno, comandos, salidas, archivos generados, fallos y divergencias |
| doble-cribado | Dos personas con criterios bibliográficos compartidos | Decisión independiente por referencia y motivos; adjudicación posterior de desacuerdos |

## Evidencia específica

En `taskEvidence`, transferencia usa `implementationCommit`, `testsPassed`,
`testsTotal`, `questionsToAuthor` e `interpretationErrors`. La réplica usa `hardware`,
`sourceCommit` y `commands` (objetos con `command` y `exitCode`). El cribado usa
`decisions` (objetos con `referenceId`, `decision` y `reason`); las decisiones posibles
son `include`, `exclude` y `uncertain`. Accesibilidad declara `assistiveTechnology`;
una prueba solo con teclado se identifica como tal y no demuestra uso de lector de pantalla.

El acta humana de aceptación debe evaluar los criterios del plan: por ejemplo,
distinguir asistencia en transferencia, comprobar que la réplica ocurrió en otro
equipo, revisar métricas y resolver desacuerdos de cribado. El comprobador no puede
inferir estos hechos desde una bandera JSON ni desde un registro copiado.

## Código y fuentes

Repositorio: https://github.com/billy-una/cobria

SHA de referencia: `10a16014bc4972a560f3ff54479fb74d992975ea`.

La documentación de reproducción está en el README de ese commit. Para repetir la
construcción pública se utiliza `make construir-publico` con sus dependencias
instaladas. El ZIP interior es documental; no es la copia ejecutable del repositorio.
No se requieren los proyectos originales como carpetas vecinas para ese comando.
Los experimentos P1–A1 tienen protocolos y presupuestos separados: una construcción
correcta no es una repetición de esos experimentos ni demuestra superioridad.

La especificación Core 1.0 adjunta procede del mismo commit. No se cambia la
candidata durante una tarea sin registrar otro SHA y otra huella de paquete.
