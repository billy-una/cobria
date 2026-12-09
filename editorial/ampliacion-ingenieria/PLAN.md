# Plan de ampliación: escala, alcance mundial, seguridad web, rendimiento del cliente y roadmaps

**Estado:** aceptado el 8 de diciembre de 2026. Olas 0 a 7 cerradas: fase 37 implementada en local, sin validación operativa.
**Fecha:** 8 de diciembre de 2026.
**Pidió el plan:** Billy, después de comparar COBRIA con dos de los sistemas estudiados.
**Alcance:** COBRIA Engineering y material pedagógico. No modifica COBRIA Core 1.0.

Este plan sigue el mismo método de roadmap que propone enseñar (tema E): diagnóstico
medido, hallazgos priorizados, decisiones pendientes, olas con lotes, puertas y
definición de terminado.

## 1. Diagnóstico

Se revisaron los roadmaps y auditorías de optimización del sistema de eventos y multimedia
y el roadmap maestro con su anexo técnico del sistema de operación hotelera. Se compararon
con `manuales/`, `specification/` y los README de `replication/`.

### Lo que COBRIA ya cubre

| Tema | Dónde |
|---|---|
| Modelo de amenazas, capacidad y ámbito, fallo cerrado, secretos, webhooks, privacidad, cadena de suministro e incidentes | `manuales/16-security.md`, `specification/phase-7/`, `manuales/areas/seguridad.md`, taller `api-ux-c5` |
| Protocolo de medición, alternativas obligatorias, costo total, presupuestos y regresiones | `manuales/17-quality-performance.md`, `specification/phase-15/`, ENG-006 |
| Caché, offline, observabilidad privada y optimización continua | `manuales/24-organizacion-y-operacion-del-proyecto.md`, ENG-003 y ENG-005, `engineering-lab` |
| Reproducir un defecto, medir, respaldar y restaurar | `manuales/31-calidad-rendimiento-y-operacion.md`, taller `operacion-c6` |
| Del reporte al cierre verificable | `manuales/23-metodologia-de-correccion-verificable.md` |

### Hallazgos

Conteo de archivos de `manuales/`, `specification/` y README de `replication/` que mencionan
cada tema (búsqueda del 8 de diciembre de 2026):

| Id | Prioridad | Hallazgo | Evidencia: archivos que lo mencionan |
|---|---|---|---|
| H1 | P0 | No hay modelo de carga ni metas de capacidad por nivel (usuarios simultáneos por rol, picos, crecimiento). | 0 |
| H2 | P0 | No se enseña a repartir la base por inquilino o grupo, ni a reconocer los límites del motor (escrituras por segundo, tamaño, conexiones). | 0 |
| H3 | P1 | La prueba de carga reproducible solo se nombra en el modelo de amenazas. | 1 |
| H4 | P1 | El límite de peticiones compartido entre instancias, por usuario o ámbito y no por IP, no tiene contrato ni ejemplo. | parcial |
| H5 | P1 | No se tratan regiones, latencia por distancia, reutilizar conexiones, caché local persistente ni el estado real de la conexión. Los resultados de COBRIA advierten que no representan regiones. | 0 |
| H6 | P1 | Seguridad web aplicada sin práctica: CSP sin `unsafe-inline`, SRI, CORS por ambiente, atestación de la app, MFA de administradores, subidas en cuarentena, rotación de secretos, auditoría de dependencias como puerta y prueba de intrusión externa. | 0–1 por tema |
| H7 | P1 | No se aplican pruebas negativas de aislamiento entre inquilinos a cada endpoint. | 3, sin práctica |
| H8 | P2 | Rendimiento del cliente: JavaScript real frente al presupuesto, carga diferida, CSS heredado, traducciones por partes y Core Web Vitals. | 1–4 |
| H9 | P2 | Arranque en frío, instancias mínimas y concurrencia de funciones; tareas nocturnas acotadas por lotes. | 0 |
| H10 | P1 | COBRIA tiene roadmaps propios pero no enseña a construir el roadmap de un proyecto. | 0 como guía |

## 2. Temas nuevos

Cada tema produce un contrato, un manual, un taller ejecutable y su lugar en libro y sitio.

| Tema | Contrato | Manual | Cubre |
|---|---|---|---|
| A. Capacidad y escala | ENG-009, ENG-010 | `manuales/36-capacidad-y-escala.md` | H1, H2, H3, H4, H9 |
| B. Usuarios en todo el mundo | ENG-011 | `manuales/37-usuarios-en-todo-el-mundo.md` | H5 |
| C. Seguridad web aplicada | ENG-012 | `manuales/38-seguridad-web-aplicada.md` | H6, H7 |
| D. Rendimiento del cliente | ENG-013 | `manuales/39-rendimiento-del-cliente.md` | H8 |
| E. Crear el roadmap de un proyecto | ENG-014 | `manuales/40-crear-un-roadmap.md` | H10 |

### Contratos propuestos

Se redactan con el formato de `specification/phase-19/REQUISITOS-ENGINEERING.md`:
identidad, problema, obligación, aceptación, prueba, responsable, costo y criterio de retiro.

- **ENG-009 Capacidad.** Un sistema que declara una meta de usuarios **DEBE** tener un modelo
  de carga con usuarios simultáneos por rol, operaciones por minuto, escuchas por sesión,
  escrituras por evento y picos, por nivel de crecimiento. Las cifras supuestas se marcan
  como supuestas hasta medirlas.
- **ENG-010 Partición y límites.** Antes de llegar a un límite del almacén, el diseño
  **DEBE** decir qué limita primero (escrituras, tamaño, descarga o conexiones), cómo se
  reparte por inquilino o grupo, y cómo se limita la tasa entre instancias sin usar la IP
  como identidad.
- **ENG-011 Alcance mundial.** Una aplicación con usuarios lejos de su región **DEBE**
  declarar región, presupuesto de latencia por zona, reutilización de conexión, caché
  local y cómo detecta que la conexión a la base está caída, no solo el navegador.
- **ENG-012 Seguridad web.** Cada ambiente **DEBE** tener CSP sin `unsafe-inline`, SRI u
  origen propio para recursos externos, CORS cerrado, atestación de la app donde exista,
  MFA para administradores, subidas en cuarentena, secretos con rotación y una puerta de
  dependencias. El aislamiento entre inquilinos **DEBE** probarse con un caso negativo por
  endpoint. La prueba de intrusión es evidencia externa y no se simula (ADR-0018).
- **ENG-013 Rendimiento del cliente.** El presupuesto **DEBE** medir los bytes que el
  navegador descarga de verdad por ruta. Toda carga diferida conserva el contenido sin
  JavaScript cuando sea posible.
- **ENG-014 Roadmap.** Un roadmap **DEBE** partir de un diagnóstico medido, priorizar
  hallazgos de P0 a P2 con su evidencia, separar las decisiones del dueño del producto y
  organizar el trabajo en olas de lotes. Cada lote lleva puerta, definición de terminado y
  reversión. El roadmap cierra con calendario, riesgos y decisiones pendientes.

## 3. Productos por tema

| Producto | Ubicación | Nota |
|---|---|---|
| Fase nueva | `specification/phase-37/` con README, `requirements.json`, `status.json` y los contratos ENG-009 a ENG-014 | La fase 19 conserva ENG-001 a ENG-008 sin cambios |
| Procedencia | `specification/phase-37/PROCEDENCIA.md` | Designa los sistemas observados por dominio; no copia código ni nombra los sistemas |
| Manuales | `manuales/36-` a `manuales/40-` | Mismo formato que los manuales 26 a 35 |
| Taller | `replication/examples/escala-c10/` | Sin paquetes externos ni servicios reales; datos sintéticos |
| Herramienta | `replication/scripts/validar-roadmap.mjs`, sobre `replication/src/roadmap.mjs` | Comprueba la estructura de un roadmap (ENG-014). No entra en `cli.mjs` porque esa CLI está congelada en la línea base C0 |
| Validador | `replication/scripts/validate-phase37.py` y `make verificar-fase-37` dentro de `make verificar` | |
| Libro y sitio | Casos nuevos dentro de las áreas existentes (D2) | Se generan desde fuentes compartidas, nunca a mano |

### Taller `escala-c10`

Cada módulo trae un caso aceptado y uno rechazado, como `engineering-lab`.

| Módulo | Qué demuestra | Límite declarado |
|---|---|---|
| `modelo-carga.mjs` | Calcula usuarios, operaciones y escrituras por nivel a partir de supuestos explícitos | Proyección sintética, no medición |
| `particion.mjs` | Enruta por inquilino a varias instancias, detecta una clave caliente y rechaza una consulta sin ámbito | En memoria; no mide un motor real |
| `limite-tasa.mjs` | Ventana compartida con almacén inyectable, por usuario y ámbito | No sustituye el límite del proveedor |
| `prueba-carga.mjs` | Arnés de carga local con escenarios, semilla y p50, p95 y p99 | No predice capacidad en la nube |
| `conexion.mjs` | Distingue navegador en línea de base conectada y no confirma un guardado en cola | Simulado |
| `cabeceras.mjs` | Revisa CSP, SRI y CORS de respuestas de ejemplo | No es un escáner de seguridad |
| `subidas.mjs` | Tipo, tamaño y cuarentena antes de aceptar un archivo | No incluye antivirus |
| `aislamiento.mjs` | Genera un caso negativo por endpoint y ámbito | Cubre solo los endpoints declarados |
| `presupuesto-cliente.mjs` | Mide bytes por ruta de una construcción local del sitio | Solo el sitio de COBRIA |

## 4. Decisiones de Billy

Billy aceptó lo propuesto el 8 de diciembre de 2026. Donde el plan no marcaba una opción,
se tomó la que cambia menos lo ya publicado; Billy puede cambiarla antes de la ola que la
usa.

| Id | Decisión | Elegida | Usada en |
|---|---|---|---|
| D1 | Número de fase | Fase 37 nueva | Ola 0 |
| D2 | Lugar en libro y sitio | Casos nuevos dentro de seguridad, calidad, operaciones y construir; se conservan las 17 áreas | Ola 6 |
| D3 | Orden de las olas | El de la sección 5 | Todas |
| D4 | Versión | Acumular hasta la versión estable; no se crea `1.0.0-rc13` | Ola 7 |
| D5 | Ejemplo de metas | Dominio inventado y neutral, coherente con los demás ejemplos de COBRIA | Ola 2 |

## 5. Olas

| Ola | Prioridad | Contenido | Puerta | Reversión |
|---|---|---|---|---|
| 0 | P0 | Decisiones D1 a D5 (tomadas) y esqueleto de la fase 37 con `status.json` en `proposal`. Cerrada | `make verificar` en verde; ningún producto existente cambia | Revertir el commit; la fase no tiene consumidores |
| 1 | P0 | Tema E (H10): contrato ENG-014, manual 40 y validador de roadmaps. Este plan se valida con la herramienta. Cerrada | Pruebas del validador con un roadmap aceptado y rechazos por cada parte | Revertir el commit y devolver ENG-014 a propuesto |
| 2 | P0 | Tema A (H1, H2, H3, H4, H9): ENG-009 y ENG-010, manual 36, módulos de carga, partición, lotes, límite de tasa y arnés. Cerrada | Pruebas del taller; cada cifra marcada como sintética | Retirar el taller y el manual; los contratos vuelven a propuesto |
| 3 | P1 | Tema C (H6, H7): ENG-012, manual 38, módulos de cabeceras, subidas y aislamiento. Cerrada; el sitio conserva `unsafe-inline`, registrado como hallazgo | Casos negativos por endpoint en verde; la prueba de intrusión queda pendiente y declarada | Revertir el lote; el sitio no cambia de configuración en esta ola |
| 4 | P1 | Tema B (H5): ENG-011, manual 37 y módulo de conexión. Cerrada | Pruebas del módulo | Revertir el lote |
| 5 | P2 | Tema D (H8): ENG-013, manual 39 y presupuesto del cliente medido sobre el sitio. Cerrada; el sitio excede fuentes en 144 rutas y JavaScript en 88, registrado como hallazgo | Medición reproducible registrada con su comando | Revertir el lote; la medición anterior se conserva |
| 6 | P1 | Libro y sitio según D2, currículo, procedencia y validador de la fase 37. Cerrada: prácticas OP13-OP18 en seguridad, calidad, operaciones y construir | `make verificar`; regeneración sin diferencias manuales | Regenerar libro y sitio desde el commit anterior |
| 7 | P1 | Cierre: estado honesto de la fase y republicación sin etiqueta nueva (D4). Cerrada | Árbol público idéntico; Actions deshabilitado | Republicar el árbol anterior en un commit nuevo, sin forzar |

Cada lote termina con `make verificar`, un commit sin coautoría y la lista de lo que queda
sin demostrar.

### Calendario

No hay fechas comprometidas. El orden es el de la tabla: la ola 1 no depende de otras; las
olas 2 a 5 dependen solo de la ola 0 y pueden reordenarse si Billy lo pide; la ola 6
necesita las olas 2 a 5 y la ola 7 cierra. Cada ola se aprueba antes de empezar la
siguiente.

### Definición de terminado

- Los seis contratos tienen aceptación, prueba, responsable, costo y criterio de retiro.
- Cada manual tiene un recorrido ejecutable, un caso adverso, un ejercicio y su solución.
- El taller pasa sus pruebas sin red ni paquetes externos.
- Libro, sitio y manuales comparten la fuente y se regeneran con su comando declarado.
- Ningún texto nombra los sistemas observados.
- Lo no demostrado queda escrito: capacidad real en la nube, latencia real por región,
  prueba de intrusión y revisión humana.

## 6. Riesgos

| Riesgo | Mitigación |
|---|---|
| Confundir una proyección sintética con capacidad medida | Marcar cada cifra como sintética y no publicar cifras de capacidad como resultado |
| Que los ejemplos parezcan copiados de un sistema observado | Dominio neutral, código escrito desde cero y procedencia por dominio |
| Añadir casos a las áreas cambia libro, sitio y pruebas a la vez | Regenerar todo junto en la ola 6 |
| Ampliar sin cerrar las revisiones humanas pendientes | La fase 37 nace como propuesta y no cambia el estado de la candidata |
| Seguridad web descrita sin probarla en un sitio real | Aplicar ENG-012 al propio sitio de COBRIA como caso, sin desplegar |

## 7. Qué no hace este plan

- No modifica `specification/COBRIA-CORE-1.0.md`, `replication/results/` ni las evidencias selladas.
- No ejecuta pruebas contra infraestructura real ni usa secretos.
- No despliega el sitio ni crea etiquetas.
- No consulta ni ejecuta GitHub Actions.
