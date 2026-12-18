# Salir a producción: una decisión con evidencia, no un despliegue

Desplegar es copiar código a un servidor. Salir a producción es otra cosa: decidir que
personas reales van a depender del sistema para cobrar, reservar o atender. Esa decisión
necesita evidencia de que lo importante funciona, la aceptación de quienes lo usarán y un
plan para las primeras semanas. Esta guía enseña a ordenar todo eso con la tienda y las
visitas guiadas de la reserva natural.

Responsable: Billy Jak Cordero Porras. Versión local: 0.1.0, propuesta independiente.
Contrato: [ENG-020](../specification/phase-38/REQUISITOS.md). Taller:
[`negocio-c11`](../replication/examples/negocio-c11/README.md). Esta guía no amplía Core 1.0.

## Abrir y probar

Desde la raíz de COBRIA, con Node.js 22.13 o superior y sin paquetes externos:

```sh
npm test --prefix replication/examples/negocio-c11
npm start --prefix replication/examples/negocio-c11
```

La sección `salida` del recorrido intenta declarar la tienda «lista» con una puerta crítica
sin probar, ve el rechazo, prueba la puerta y termina saliendo con una restricción escrita.

## 1. Puertas con estado y evidencia

Una puerta es algo que tiene que ser cierto antes de salir: el respaldo se restaura, los
pagos concilian, hay manual de usuario. Cada puerta tiene responsable, dice si es crítica y
avanza en orden:

| Estado | Qué demuestra | Evidencia que exige |
|---|---|---|
| pendiente | Nada todavía | — |
| documentada | Se sabe qué hay que hacer y cómo comprobarlo | Un documento |
| probada en staging | Funcionó en un ambiente igual al real | Una prueba en staging |
| en producción | Funciona donde están los usuarios | Una verificación en producción |

`avanzarPuerta` no deja saltar estados (`GATE_STATE_SKIP`) y exige la evidencia del paso, con
referencia y fecha (`GATE_EVIDENCE_REQUIRED`). Una prueba sintética nunca marca una puerta en
producción (`GATE_SYNTHETIC_EVIDENCE`): el simulador no es el mundo real.

## 2. Aceptación por persona y escenario

Los escenarios son tareas reales: «reservar una visita», «vender en la tienda». Cada uno
declara qué roles lo aceptan. `registrarAceptacion` guarda quién (un seudónimo y su rol),
qué escenario, el resultado y la fecha. Un resultado distinto de «aprobado» exige explicar
qué falló.

`resumenAceptacion` dice el estado de cada escenario: aprobado si todos los roles lo
aprobaron, pendiente si falta alguno y rechazado si alguien lo rechazó.

## 3. La decisión no supera su evidencia

La decisión es de personas, pero elige entre estados declarados:

| Decisión | Cuándo cabe |
|---|---|
| no salir | Falta una puerta crítica o un escenario crítico |
| bloqueado interno | Algo propio impide salir (capacitación, datos maestros) |
| bloqueado externo | Algo ajeno lo impide (el proveedor no certificó) |
| salir con restricciones | Lo crítico está, pero queda algo menor; las restricciones se escriben |
| listo | Todo probado y aceptado |

`decidirSalida` calcula la decisión más alta que permite la evidencia. Si alguien propone
más, falla con `DECISION_EXCEEDS_EVIDENCE` y devuelve los motivos. La decisión lleva firma y
fecha. Salir con restricciones sin escribirlas falla con `DECISION_RESTRICTIONS_REQUIRED`:
una restricción que nadie escribió es una restricción que nadie cumple.

Salir no exige puertas «en producción»; exige que estén probadas en staging. La
verificación en producción viene después, en el acompañamiento.

## 4. Acompañamiento después de salir

Los primeros días son los de más riesgo. `crearAcompanamiento` fija puntos de control (1 h,
24 h, 72 h y 7 días después de salir) y `pendientes()` muestra los vencidos sin revisar.
Cada revisión la firma una persona y anota lo que encontró. No se puede revisar un punto
antes de su hora (`CHECKPOINT_TOO_EARLY`).

## 5. Incidentes por síntoma

Quien reporta un problema describe lo que ve, no el módulo que falló. La guía se organiza
por síntoma:

| Síntoma | Prioridad | Primera acción |
|---|---|---|
| Venta cobrada sin confirmación | P0 | Conciliar pagos contra el corte del proveedor (manual 41) |
| No se pueden reservar visitas | P1 | Revisar el atraso de la cola y las retenciones vencidas (manual 44) |
| El informe diario muestra el día anterior | P3 | Comprobar la zona horaria del negocio (manual 44) |

La prioridad sale del impacto: P0 si hay dinero o datos incorrectos o nadie tiene servicio;
P1 si la función principal cae sin alternativa; P2 si hay alternativa; P3 en lo demás.

La bitácora se abre con el síntoma y el error observable. Se cierra solo con causa, decisión
y prueba (`INCIDENT_CLOSE_INCOMPLETE`): sin prueba, el mismo incidente vuelve. Para corregir
el defecto, siga el [manual 23](23-metodologia-de-correccion-verificable.md).

## 6. Soporte sin pedir secretos

Un caso de soporte necesita cinco datos: rol de quien reporta, qué esperaba, qué pasó,
cuándo y dónde. Nunca pide contraseñas, códigos de verificación, PIN ni datos de tarjeta:
`abrirCaso` rechaza esos campos con `SUPPORT_SECRET_REQUESTED`. Quien pide la contraseña
«para revisar» enseña a los usuarios a dársela a cualquiera que diga ser soporte.

## Caso adverso y recuperación

En el recorrido, el responsable de producto propone «listo» con el respaldo sin probar. La
decisión falla con `DECISION_EXCEEDS_EVIDENCE` y la permitida es «no salir». Se restaura el
respaldo en staging, la puerta avanza con su evidencia y la decisión permitida sube a «salir
con restricciones», porque el manual de usuario sigue pendiente. La tienda sale con la
restricción escrita: soporte atiende por teléfono hasta publicar el manual.

## Alternativa y costo

Una lista de verificación en un documento compartido sirve para un equipo pequeño. Lo que
no se negocia es la evidencia de cada puerta, la aceptación con las personas reales y la
firma de la decisión. El costo es tiempo: preparar evidencia, organizar la aceptación y
reservar horas de acompañamiento.

## Tu ejercicio

Las visitas guiadas salen el lunes. El respaldo está probado en staging, el cobro en
línea depende de que el proveedor de pagos certifique la integración (todavía no lo hizo) y
recepción aprobó «reservar una visita» pero los guías no la han probado. ¿Qué decisión
permite la evidencia y qué haría para poder salir?

## Solución explicada

El bloqueo del proveedor es externo, así que la decisión permitida es «bloqueado externo»
aunque todo lo demás estuviera listo. Además, «reservar una visita» está pendiente porque
falta el rol de guía. Para salir: pedir la aceptación a los guías y separar el cobro en
línea. Si se ofrece pagar en recepción mientras el proveedor certifica, el bloqueo
desaparece y la salida cabe como «salir con restricciones», con la restricción escrita: sin
cobro en línea hasta la certificación.

## Límites

El módulo revisa estructura y evidencia: no sabe si un documento dice la verdad ni si una
prueba se ejecutó bien. La aceptación con usuarios reales y la salida real son evidencia
externa pendiente. La prioridad por impacto es un punto de partida; cada negocio ajusta sus
criterios.
