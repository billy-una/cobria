# Política de mantenimiento de COBRIA

**Estado:** vigente para la candidata pública 1.0.0-rc13
**Naturaleza:** propuesta independiente; no constituye estándar ni certificación.

## Versiones mantenidas

| Línea | Estado | Alcance |
|---|---|---|
| Core 1.0 | congelada | correcciones editoriales que no cambien requisitos |
| Ecosistema 1.0.0-rc13 | candidata pública | correcciones, reproducción y revisión externa |
| Ecosistema 1.0.0-rc12 | candidata anterior | sustituida por rc13, que añade las fases 37 a 40, los manuales 36 a 64 y correcciones del sitio y los ejemplos |
| Ecosistema 1.0.0-rc11 | candidata anterior | sustituida por rc12, que corrige el anexo técnico y limpia archivo, sitio e historial |
| Ecosistema 1.0.0-rc10 | candidata anterior | sustituida por rc11, que retira todas las ilustraciones por decisión del autor |
| Ecosistema 1.0.0-rc9 | candidata anterior | sustituida por rc10, que facilita el primer paso: preparar el equipo, trato en «tú», atajo de práctica e índice de patrones |
| Ecosistema 1.0.0-rc8 | candidata anterior | sustituida por rc9, que explica en palabras simples cada patrón y define sus términos técnicos |
| Ecosistema 1.0.0-rc7 | candidata anterior | sustituida por rc8, que simplifica los tipos de patrón y concreta los campos de las lecciones |
| Ecosistema 1.0.0-rc6 | candidata anterior | sustituida por rc7, que añade las páginas de síntomas |
| Ecosistema 1.0.0-rc5 | candidata anterior | sustituida por rc6, que añade las fichas didácticas antes/después de los 30 patrones |
| Ecosistema 1.0.0-rc4 | candidata anterior | sustituida por rc5, que retira del estudio un sistema de terceros (PC-9) |
| Ecosistema 1.0.0-rc3 | candidata anterior | sustituida por rc4: su etiqueta conserva una dependencia vulnerable del sitio |
| Ecosistema 1.0.0-rc2 | candidata anterior | sustituida por rc3; se conserva su etiqueta y la versión 21 publicada |
| Ecosistema 1.0.0 | bloqueada | requiere las puertas humanas y externas declaradas |
| Core 1.1/1.2 | experimental | no sustituye Core 1.0 |

Se usa versionado semántico para el ecosistema. Un parche corrige sin cambiar contratos;
una versión menor añade contenido compatible; una versión mayor puede cambiar contratos.
Core solo cambia mediante ADR, nueva versión y revisión humana explícita.

## Flujo de cambio

1. Registrar una incidencia con problema, contexto y evidencia reproducible.
2. Identificar la autoridad afectada: especificación, implementación, evidencia o editorial.
3. Proponer la alternativa más sencilla y documentar costos y riesgos.
4. Añadir o actualizar pruebas antes de promover el cambio.
5. Ejecutar la puerta específica y `make verificar`.
6. Registrar el cambio en `CHANGELOG.md` y, si altera una decisión, mediante ADR.

Las metas de respuesta son clasificar una incidencia crítica en siete días y una normal
en treinta. Son objetivos de mantenimiento comunitario, no un acuerdo de nivel de servicio.

## Compatibilidad, retiro y conservación

Una obsolescencia se anuncia en al menos una versión menor y declara sustituto, migración
y fecha prevista de retiro. La evidencia no se reescribe: una corrección produce un nuevo
artefacto y conserva el anterior como histórico. Los resultados negativos también se
mantienen.

## Criterio de evolución 1.x

COBRIA 1.x se guiará por incidencias reproducibles, experiencias de adopción y revisión
externa. No se añadirán módulos, patrones o páginas únicamente para aumentar volumen. Un
cambio incompatible se reservará para Core o Ecosistema 2.0.
