# Plan de ampliación: dinero, migraciones, proveedores, trabajo en segundo plano y salida a producción

**Estado:** aceptado el 8 de diciembre de 2026, con las decisiones D1 a D7 propuestas. Olas 0 a 8 cerradas: fase 38 implementada en local el 18 de diciembre de 2026, sin validación operativa, con ENG-015 a ENG-022, prácticas OP19-OP26 y tres casos de dominio en el libro.
**Fecha:** 8 de diciembre de 2026.
**Pidió el plan:** Billy, después de preguntar qué trabajan los tres sistemas estudiados que
COBRIA todavía no enseña.
**Alcance:** COBRIA Engineering y material pedagógico. No modifica COBRIA Core 1.0.
**Excluido por decisión de Billy:** la facturación electrónica y el cumplimiento fiscal de
Costa Rica. Este plan no crea contratos, manuales, talleres ni casos sobre ese tema.

Este plan sigue el método de roadmap de ENG-014 (manual 40): diagnóstico medido, hallazgos
priorizados, decisiones pendientes, olas con lotes, puertas y definición de terminado.

## 1. Diagnóstico

Se revisó la documentación técnica y operativa de los tres sistemas estudiados: el de
eventos y multimedia, el de operación comercial y el de operación hotelera. Se leyeron sus
guías de montos y pagos, migración y corte a producción, evolución del esquema, proveedores
externos, procesos programados y colas, incidentes, puertas de salida a producción,
acompañamiento posterior, notificaciones, costo por plan, ramas y soporte. Después se buscó
cada concepto en `manuales/`, `specification/`, los capítulos del libro, el currículo, las
prácticas y `replication/examples/`.

La búsqueda es por palabras clave: un conteo bajo señala una brecha probable y se confirmó
leyendo el material de COBRIA que aparecía. Un conteo alto no prueba que el tema se enseñe.

### Lo que COBRIA ya cubre

| Tema | Dónde |
|---|---|
| Idempotencia, reintentos y bandeja de salida | `manuales/03-pattern-design.md`, `manuales/04-bases-de-datos.md`, `manuales/18-cloud-operations.md` |
| Webhooks con firma, marca temporal y antirrepetición | `manuales/16-security.md` |
| Principios de migración y lectura multiversión (siete reglas) | `manuales/04-bases-de-datos.md` |
| Corrección verificable de un defecto, del reporte al cierre | `manuales/23-metodologia-de-correccion-verificable.md` |
| Respaldo y restauración probados | `manuales/31-calidad-rendimiento-y-operacion.md`, taller `operacion-c6` |
| Tareas nocturnas por lotes y límites del almacén | `manuales/36-capacidad-y-escala.md` |
| Privacidad, retención, roles y accesibilidad | `manuales/16-security.md`, `manuales/30-api-ux-seguridad-y-privacidad.md`, `manuales/areas/` |

### Hallazgos

Conteo de archivos de COBRIA que mencionan cada concepto (búsqueda del 8 de diciembre de
2026, sobre las carpetas nombradas arriba):

| Id | Prioridad | Hallazgo | Evidencia |
|---|---|---|---|
| H1 | P0 | Dinero sin contrato: no se enseña a guardar montos en la unidad mínima, a redondear en un solo lugar, a separar el valor guardado del formato visible ni a registrar movimientos en un libro que solo se anexa. | Unidad mínima: 0. Libro solo anexar: 0. Los sistemas comercial y hotelero tienen contratos de montos y reembolsos en unidades menores. |
| H2 | P0 | Pagos con proveedor sin práctica: falta el ciclo intención → autorización → captura → reembolso, el reembolso parcial que no excede la captura, los eventos fuera de orden y la conciliación contra el corte del proveedor. | 13 menciones de conciliación, ninguna como práctica; los webhooks sí están cubiertos. Fuentes: sistemas hotelero y de eventos. |
| H3 | P0 | Migrar datos con la operación en marcha: COBRIA da siete principios, pero no enseña el plan con huella, el simulacro, los lotes reanudables, la conciliación por lote, la activación gradual por inquilino ni la reversión por compensación. | Activación gradual: 0. Compensación: 2, solo en borradores. Punto de control: 4. Fuentes: corte de inventario (eventos) y conciliación histórica (comercial). |
| H4 | P1 | No hay datos maestros: qué datos reales exige una empresa antes de operar y qué campos no se llenan con valores inventados. | 0. Fuente: sistema hotelero. |
| H5 | P1 | Proveedores externos sin marco común: falta el contrato por ambiente con referencia de secreto, tiempo límite, reintentos acotados y cortacircuito, y la distinción entre prueba sintética, sandbox, certificación y producción. | Cortacircuito: 0. Fuente: sistema hotelero. |
| H6 | P1 | Trabajo en segundo plano incompleto: faltan el reclamo de un trabajo con vencimiento (lease), las reservas temporales que vencen, el worker autenticado detrás de una cola y el monitor de atraso. | Lease: 1. Fuentes: colas de render (eventos) y procesos programados (hotelero). |
| H7 | P1 | El tiempo del negocio no se enseña: «hoy» según la zona horaria de la propiedad, fechas sin hora y vencimientos. | 1, solo en el currículo. Fuente: sistema hotelero. |
| H8 | P1 | Salir a producción con personas: faltan las puertas con estado (documentada, probada en staging, en producción), la aceptación con usuarios, la decisión de salir con sus estados, la ventana de producción y el acompañamiento posterior por puntos de control. | Decisión de salida: 1. Acompañamiento: 0. Fuente: sistema hotelero. |
| H9 | P1 | Incidentes en operación: falta la guía por síntoma («venta cobrada sin confirmación») con prioridades P0 a P3 y la bitácora con error observable, causa, impacto, decisión y prueba. | La corrección verificable existe (manual 23); guías por síntoma: 0. Fuente: sistema comercial. |
| H10 | P2 | Soporte sin método: faltan los datos mínimos de un caso, qué nunca se pide (contraseñas, tokens) y la guía por síntoma para soporte. | 2 menciones de paso. Fuente: sistema hotelero. |
| H11 | P2 | Comunicación con usuarios: faltan el centro de notificaciones, los canales, las preferencias por rol y la bandeja de entrega auditada sin duplicados. | 1, solo en el currículo. Fuente: sistema de eventos. |
| H12 | P2 | Costo por cliente: falta un modelo ejecutable de costo de infraestructura por plan frente a un tope, y cómo un defecto técnico dispara el costo. | 0 en manuales. Fuente: sistema de eventos. |
| H13 | P1 | Trabajo en equipo con git: no se enseñan ramas permanentes y de trabajo, pull requests, revisión de código ni una rama de liberación separada de la integración. | 0. Fuente: sistema de eventos. |
| H14 | P2 | Faltan casos de dominio: punto de venta (caja, arqueo que distingue cero de vacío, impresión local, apartados), multimedia (cola de render, lectura por rangos, no agrandar el video) y reservas (sobreventa). | Impresión, video y sobreventa: 0. Fuentes: los tres sistemas. |

## 2. Temas nuevos

Cada tema produce un contrato, un manual, módulos de taller y su lugar en libro y sitio,
salvo el tema H, que no lleva contrato (D2).

| Tema | Contrato | Manual | Cubre |
|---|---|---|---|
| A. Dinero y pagos | ENG-015, ENG-016 | `manuales/41-dinero-y-pagos.md` | H1, H2 |
| B. Migrar datos sin detener la operación | ENG-017 | `manuales/42-migrar-datos-en-produccion.md` | H3, H4 |
| C. Proveedores externos | ENG-018 | `manuales/43-proveedores-externos.md` | H5 |
| D. Trabajo en segundo plano y tiempo | ENG-019 | `manuales/44-trabajo-en-segundo-plano.md` | H6, H7 |
| E. Salir a producción y operar | ENG-020 | `manuales/45-salir-a-produccion.md` | H8, H9, H10 |
| F. Comunicación con usuarios | ENG-021 | `manuales/46-notificaciones.md` | H11 |
| G. Costo por cliente | ENG-022 | `manuales/47-costo-por-cliente.md` | H12 |
| H. Trabajo en equipo con git | Sin contrato (D2) | `manuales/48-trabajo-en-equipo-con-git.md` | H13 |
| I. Casos de dominio | Sin contrato | Casos del libro | H14 |

### Contratos propuestos

Se redactan con el formato de `specification/phase-19/REQUISITOS-ENGINEERING.md`:
identidad, problema, obligación, aceptación, prueba, responsable, costo y criterio de retiro.

- **ENG-015 Dinero.** Todo monto **DEBE** guardarse como entero en la unidad mínima de su
  moneda, junto con el código de la moneda. El redondeo **DEBE** ocurrir en una sola
  función declarada, y el formato visible no cambia el valor guardado. Los movimientos
  **DEBEN** registrarse en un libro que solo se anexa; una corrección es un movimiento
  nuevo, nunca una edición.
- **ENG-016 Pagos.** Un pago con proveedor **DEBE** seguir una máquina de estados
  declarada (intención, autorizado, capturado, cancelado, reembolsado). Toda transición
  **DEBE** ser idempotente. Un reembolso nunca excede lo capturado, y un evento que llega
  fuera de orden no retrocede el estado. La conciliación **DEBE** comparar referencia,
  monto y moneda contra el corte del proveedor y abrir un caso por cada diferencia.
- **ENG-017 Migración en producción.** Una migración de datos **DEBE** partir de un plan
  determinista con huella del origen y del plan. Primero se ejecuta un simulacro, luego
  lotes reanudables con punto de control y conciliación por lote. La activación es
  gradual por inquilino, y la reversión **DEBE** ser por compensación, sin borrar ni editar
  lo escrito. Los datos maestros reales se exigen antes de operar y nunca se inventan.
- **ENG-018 Proveedores externos.** Cada integración **DEBE** declarar ambiente, referencia
  de secreto (nunca el secreto), tiempo límite, reintentos acotados y cortacircuito. El
  estado de cada proveedor (sintético, sandbox, certificado, producción) **DEBE** ser
  explícito, y una prueba sintética nunca se presenta como certificación.
- **ENG-019 Trabajo en segundo plano.** Un trabajo que puede llegar más de una vez **DEBE**
  reclamarse con un lease que vence, y reconocer un resultado ya completado. Una reserva
  temporal **DEBE** tener vencimiento y un proceso que la libere sin duplicar eventos. Los
  procesos programados leen por páginas acotadas. «Hoy» se calcula con la zona horaria
  declarada del negocio.
- **ENG-020 Salida a producción.** Antes de producción **DEBE** existir una lista de puertas,
  cada una con estado y evidencia. La aceptación con usuarios **DEBE** registrarse por
  persona y escenario, y la decisión de salir **DEBE** elegir entre estados declarados:
  no salir, salir con restricciones, listo, bloqueado interno o bloqueado externo.
  Después de salir hay acompañamiento con puntos de control y una guía por síntoma para
  incidentes y soporte. Ninguna puerta se marca en producción sin evidencia real.
- **ENG-021 Notificaciones.** Cada notificación **DEBE** pasar por una bandeja de entrega
  que registra intento, canal y resultado, y respeta las preferencias del usuario por canal
  y tipo. La misma notificación no se entrega dos veces.
- **ENG-022 Costo por cliente.** Un producto con planes **DEBE** tener un modelo ejecutable
  del costo de infraestructura por plan, con un tope declarado frente al precio. Un cambio
  que altera el consumo **DEBE** volver a calcularlo.

## 3. Productos por tema

| Producto | Ubicación | Nota |
|---|---|---|
| Fase nueva | `specification/phase-38/` con README, `requirements.json`, `status.json` y ENG-015 a ENG-022 | Las fases 19 y 37 no cambian |
| Procedencia | `specification/phase-38/PROCEDENCIA.md` | Designa los sistemas por dominio; no copia código ni los nombra |
| Manuales | `manuales/41-` a `manuales/48-` | Mismo formato que los manuales 36 a 40 |
| Taller | `replication/examples/negocio-c11/` | Sin paquetes externos, red ni proveedores reales; datos sintéticos |
| Validador | `replication/scripts/validate-phase38.py` y `make verificar-fase-38` dentro de `make verificar` | |
| Prácticas | OP19 en adelante en `editorial/engineering-practices.json` | Una por tema A a H |
| Libro y sitio | Según D3 | Se generan desde fuentes compartidas, nunca a mano |

### Taller `negocio-c11`

Ejemplo según D5: la tienda y las visitas guiadas de la reserva natural del proyecto
integrador. Cada módulo trae un caso aceptado y uno rechazado.

| Módulo | Qué demuestra | Límite declarado |
|---|---|---|
| `dinero.mjs` | Montos enteros en unidad mínima, un único redondeo, formato aparte y libro que solo se anexa | No calcula impuestos de ningún país |
| `pagos.mjs` | Máquina de estados de un pago, reembolso parcial acotado, evento fuera de orden y conciliación con casos | Proveedor simulado; no certifica ninguna pasarela |
| `migracion.mjs` | Plan con huella, simulacro, lotes reanudables, conciliación, activación por inquilino y compensación | En memoria; no mide un motor real |
| `proveedor.mjs` | Contrato por ambiente, tiempo límite, reintentos y cortacircuito | Sin red |
| `trabajos.mjs` | Lease con vencimiento, trabajo repetido, reservas temporales que vencen y «hoy» por zona horaria | Reloj inyectado |
| `salida.mjs` | Puertas con estado y evidencia, decisión de salida y puntos de acompañamiento | Revisa la estructura; no reemplaza a las personas que deciden |
| `notificaciones.mjs` | Bandeja de entrega con preferencias y sin duplicados | Canales simulados |
| `costo.mjs` | Costo por plan frente a un tope, con supuestos marcados | Precios supuestos, no tarifas de un proveedor |

## 4. Decisiones de Billy

Billy aceptó las siete propuestas el 8 de diciembre de 2026. Puede cambiar cualquiera
antes de la ola que la usa.

| Id | Decisión | Elegida | Usada en |
|---|---|---|---|
| D1 | Número de fase | Fase 38 nueva | Ola 0 |
| D2 | ¿El trabajo con git lleva contrato? | No: manual y práctica, porque es una forma de trabajar y no una propiedad del sistema | Ola 6 |
| D3 | Lugar en libro y sitio | Casos nuevos dentro de las áreas existentes; se conservan las 17 | Ola 7 |
| D4 | Orden de las olas | El de la sección 5 | Todas |
| D5 | Dominio del ejemplo | La tienda y las visitas guiadas de la reserva natural del proyecto integrador | Ola 1 |
| D6 | Versión | Acumular hasta la versión estable, sin etiqueta nueva, como en la fase 37 | Ola 8 |
| D7 | Casos de dominio (H14) | Tres casos del libro: punto de venta, multimedia y reservas, sin contrato | Ola 7 |

## 5. Olas

| Ola | Prioridad | Contenido | Puerta | Reversión |
|---|---|---|---|---|
| 0 | P0 | Decisiones D1 a D7 (tomadas) y esqueleto de la fase 38 con `status.json` en `proposal`. Cerrada | `make verificar` en verde; ningún producto existente cambia | Revertir el commit; la fase no tiene consumidores |
| 1 | P0 | Tema A (H1, H2): ENG-015 y ENG-016, manual 41, módulos `dinero` y `pagos`. Cerrada | Pruebas del taller, con un reembolso excesivo y un evento fuera de orden rechazados | Revertir el lote; los contratos vuelven a propuesto |
| 2 | P0 | Tema B (H3, H4): ENG-017, manual 42, módulo `migracion`. Cerrada | Una interrupción a mitad de lote se reanuda sin duplicar; la compensación deja el estado anterior conciliado | Revertir el lote |
| 3 | P1 | Tema D (H6, H7): ENG-019, manual 44, módulo `trabajos`. Cerrada | El trabajo entregado dos veces escribe una sola vez; el cambio de día respeta la zona horaria | Revertir el lote |
| 4 | P1 | Tema C (H5): ENG-018, manual 43, módulo `proveedor` | Un secreto directo se rechaza; el cortacircuito abre y se recupera | Revertir el lote. Cerrada |
| 5 | P1 | Tema E (H8, H9, H10): ENG-020, manual 45, módulo `salida` | Una puerta sin evidencia no pasa a producción; la decisión no supera su evidencia | Revertir el lote. Cerrada |
| 6 | P2 | Temas F, G y H (H11, H12, H13): ENG-021, ENG-022, manuales 46 a 48, módulos `notificaciones` y `costo` | Pruebas del taller; el costo marca cada precio como supuesto | Revertir el lote. Cerrada |
| 7 | P1 | Tema I (H14), libro y sitio según D3 y D7, currículo, prácticas, procedencia y validador de la fase 38. Cerrada: prácticas OP19-OP26 en datos, seguridad, operaciones, API, construir y documentación; casos de punto de venta, multimedia y reservas en el libro | `make verificar`; regeneración sin diferencias manuales | Regenerar libro y sitio desde el commit anterior |
| 8 | P1 | Cierre: estado honesto de la fase y republicación sin etiqueta nueva (D6). Cerrada | Árbol público idéntico; Actions deshabilitado | Republicar el árbol anterior en un commit nuevo, sin forzar |

Cada lote termina con `make verificar`, un commit sin coautoría y la lista de lo que queda
sin demostrar.

### Calendario

No hay fechas comprometidas. La ola 0 va primero. Las olas 1 a 6 dependen solo de la ola 0
y pueden reordenarse si Billy lo pide. La ola 7 necesita las olas 1 a 6, y la ola 8 cierra.
Cada ola se aprueba antes de empezar la siguiente.

### Definición de terminado

- Los ocho contratos tienen aceptación, prueba, responsable, costo y criterio de retiro.
- Cada manual tiene un recorrido ejecutable, un caso adverso, un ejercicio y su solución.
- El taller pasa sus pruebas sin red, paquetes externos ni proveedores reales.
- Libro, sitio y manuales comparten la fuente y se regeneran con su comando declarado.
- Ningún texto nombra los sistemas observados ni trata la facturación electrónica de
  Costa Rica.
- Lo no demostrado queda escrito: pagos con un proveedor real, migración sobre datos
  reales, aceptación con usuarios reales y costo con tarifas reales.

## 6. Riesgos

| Riesgo | Mitigación |
|---|---|
| Confundir un proveedor simulado con una integración certificada | El estado de cada proveedor es explícito y el taller nunca se presenta como certificación (ENG-018) |
| Que el material de dinero parezca asesoría financiera, contable o fiscal | Se enseña a representar y mover montos en software; no se dan reglas de impuestos ni contabilidad de ningún país |
| Que los ejemplos parezcan copiados de un sistema observado | Dominio de la reserva natural, código escrito desde cero y procedencia por dominio |
| Ocho temas a la vez alargan la fase | Olas independientes que se aprueban una por una; la ola 6 puede posponerse |
| Ampliar sin cerrar las revisiones humanas pendientes de fases anteriores | La fase 38 nace como propuesta y no cambia el estado de la candidata |

## 7. Qué no hace este plan

- No trata la facturación electrónica ni el cumplimiento fiscal de Costa Rica.
- No modifica `specification/COBRIA-CORE-1.0.md`, `replication/results/` ni las evidencias selladas.
- No conecta proveedores de pago ni de ningún otro tipo, ni usa secretos.
- No despliega el sitio ni crea etiquetas.
- No consulta ni ejecuta GitHub Actions.
