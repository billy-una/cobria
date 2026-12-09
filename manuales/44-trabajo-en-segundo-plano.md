# Trabajo en segundo plano: tareas que llegan dos veces y días que no duran 24 horas

No todo ocurre mientras la persona espera. Las miniaturas de las fotos, los correos, las
exportaciones y la liberación de cupos corren después, en segundo plano. Ahí aparecen
errores que no se ven en una pantalla: un trabajo que se hace dos veces, un cupo que queda
bloqueado para siempre, una pasada que lee toda la base cada cinco minutos o un «hoy» que
cambia de día a las seis de la tarde. Esta guía enseña a evitarlos.

Responsable: Billy Jak Cordero Porras. Versión local: 0.1.0, propuesta independiente.
Contrato: [ENG-019](../specification/phase-38/REQUISITOS.md). Taller:
[`negocio-c11`](../replication/examples/negocio-c11/README.md). Esta guía no amplía Core 1.0.

## Abrir y probar

Desde la raíz de COBRIA, con Node.js 22.13 o superior y sin paquetes externos:

```sh
npm test --prefix replication/examples/negocio-c11
npm start --prefix replication/examples/negocio-c11
```

La sección `trabajos` del recorrido usa un reloj simulado: el taller no espera minutos
reales.

## 1. «Al menos una vez»

Una cola de trabajos promete entregar cada trabajo, pero no exactamente una vez. Si el
trabajador no confirma a tiempo, la cola lo entrega de nuevo. Por eso el diseño parte de
dos hechos:

- el mismo trabajo puede llegar dos veces;
- un trabajador puede quedarse colgado y despertar cuando otro ya terminó.

`encolar` usa un identificador estable (`miniatura-foto-7`): encolar dos veces el mismo id
no crea dos trabajos.

## 2. El lease: quién tiene el trabajo y hasta cuándo

`reclamar` entrega el trabajo más antiguo disponible junto con un **lease**: un préstamo
con vencimiento (por ejemplo, 30 segundos) y una **ficha**, un número que cambia en cada
entrega. Mientras el lease está vigente, nadie más puede tomar ese trabajo. Un trabajo largo
llama a `renovar` antes de que venza.

Si el trabajador se cuelga, el lease vence y otro trabajador puede tomar el trabajo, con
una ficha nueva.

## 3. Escribir el resultado una sola vez

`completar` exige la ficha vigente:

| Situación | Resultado |
|---|---|
| El lease es del trabajador y está vigente | Escribe el resultado |
| El trabajo ya se completó | `repetido: true`; no escribe otra vez |
| El lease venció o lo tiene otro trabajador | `LEASE_LOST`; no escribe |

En el recorrido, el trabajador lento pierde el lease, el rápido termina, y cuando el lento
despierta recibe `repetido: true`. Hay un solo resultado.

## 4. Reintentos, espera y trabajos muertos

Cuando un trabajo falla (sin red, un servicio caído), `fallar` lo devuelve a la cola, pero
no de inmediato: espera 1 segundo, después 2, después 4. Reintentar al instante solo
golpea al servicio que ya está caído.

Después de `maxIntentos`, el trabajo pasa a **muertos**. No se pierde ni se reintenta para
siempre: queda apartado para que una persona lo revise.

## 5. El monitor de atraso

`atraso` informa lo que una alerta debe mirar:

| Código | Qué significa |
|---|---|
| `QUEUE_BACKLOG` | Hay trabajos esperando más de lo aceptable |
| `QUEUE_LEASE_EXPIRED` | Hay trabajadores que tomaron trabajos y no responden |
| `QUEUE_DEAD_LETTER` | Hay trabajos muertos que nadie ha revisado |

Una cola sin monitor falla en silencio: los trabajos se acumulan y nadie se entera hasta
que un usuario reclama.

## 6. Cupos que se retienen y vencen

La salida de las 6:00 para ver colibríes tiene 10 cupos. Mientras alguien paga,
`retener` aparta sus cupos durante unos minutos (de 1 a 30). Si no confirma, la retención
vence y los cupos vuelven a estar libres.

- Una retención que pide más cupo del que hay falla con `HOLD_NO_CAPACITY`: así se evita
  la sobreventa.
- Confirmar una retención vencida falla con `HOLD_EXPIRED`.
- Retener o confirmar dos veces con el mismo id no duplica.

Para contar cupos libres, una retención vencida ya no cuenta, aunque la pasada todavía no
la haya liberado.

## 7. La pasada programada

Cada pocos minutos, `liberarVencidas` libera las retenciones vencidas y emite un evento por
cada una. Tres reglas:

1. **Lee por páginas acotadas.** Recorre las retenciones en orden de vencimiento y se
   detiene en `limite`. No lee toda la base: lo que no alcanzó queda para la siguiente
   pasada, y la respuesta dice cuántas `quedan`.
2. **No duplica eventos.** Una retención liberada ya no se vuelve a leer.
3. **Un error no parece «sin trabajo».** `ejecutarPasada` envuelve la pasada: si la lectura
   falla (sin permiso, sin red), responde `ok: false` con `JOB_PASS_FAILED` y la causa. Una
   pasada que devuelve «0 liberadas» ante un error esconde el problema.

## 8. El «hoy» del negocio

El servidor casi siempre trabaja en UTC. A las 03:30 UTC del 9 de diciembre, en Costa Rica
todavía son las 21:30 del 8 de diciembre. Si el cierre de caja usa la fecha del servidor,
las ventas de la noche quedan en el día equivocado.

`hoyEn('America/Costa_Rica', instante)` da la fecha en la zona declarada del negocio. Sin
zona, falla con `TIME_ZONE_REQUIRED`; con un nombre que no existe, como «Costa Rica», con
`TIME_ZONE_INVALID`. La zona se guarda una vez en los datos maestros (manual 42) y todos los
cálculos la usan.

## 9. Instantes y fechas sin hora

Hay dos clases de fechas:

- **un instante:** el momento en que se cobró, en UTC;
- **una fecha sin hora:** el día de la visita o la noche de hospedaje, `2026-12-08`.

Confundirlas produce errores de un día. `inicioDelDia(fecha, zona)` da el instante en que
empieza una fecha en la zona del negocio: el 8 de diciembre en Costa Rica empieza a las
06:00 UTC.

## 10. Días de 23 y 25 horas

Costa Rica no cambia de horario, pero muchos países sí. En Madrid, el 29 de marzo de 2026
dura 23 horas y el 25 de octubre, 25. Contar noches dividiendo milisegundos entre
86 400 000 da resultados con decimales esos días. `nochesEntre` cuenta por fechas de
calendario: del 28 al 30 de marzo son 2 noches, siempre.

## Caso adverso y recuperación

En las pruebas, el trabajador 1 toma una foto y se cuelga 31 segundos. El trabajador 2 la
toma con una ficha nueva y la completa. Cuando el 1 intenta renovar o completar con su ficha
vieja, recibe `LEASE_LOST`. Sin la ficha, los dos habrían escrito y la foto tendría dos
miniaturas. La recuperación no es manual: el diseño ya la impide.

## Alternativa y costo

Un sistema con pocas tareas puede hacerlas mientras la persona espera, sin cola. Un
servicio de colas administrado ofrece leases y trabajos muertos; aun así, el resultado debe
escribirse de forma idempotente, porque ese servicio también entrega «al menos una vez».

Lo obligatorio cuesta: guardar leases, intentos y estados; un índice por vencimiento;
revisar la lista de muertos; y decidir, para cada fecha, si es un instante o una fecha sin
hora.

## Tu ejercicio

Un hospedaje envía un correo de recordatorio el día antes de la llegada, a las 8:00 en su
zona horaria. Diseñe el trabajo: su identificador estable, cuándo se encola, cómo se evita
enviar dos correos si el trabajador se cuelga y cómo se calcula «el día antes».

## Solución explicada

El identificador es `recordatorio:<reserva>:<fecha-de-llegada>`, así encolar dos veces no
duplica y un cambio de fecha crea otro trabajo. Se encola al confirmar la reserva, con
`disponibleEn` igual a `inicioDelDia(fechaAnterior, zona)` más 8 horas. El trabajador
reclama con lease; marca el envío como completado con su ficha y el proveedor de correo
recibe una clave idempotente con el mismo identificador, porque el correo es un efecto
externo que no se puede deshacer. «El día antes» se calcula con fechas de calendario sobre
la fecha de llegada, nunca restando 24 horas a un instante.

## Límites

La cola y el reloj del taller son simulados: no prueban un servicio de colas real, su orden
de entrega ni la autenticación del trabajador que lo invoca. Las zonas horarias dependen de
los datos que trae el entorno de ejecución, que cambian cuando un país modifica su horario.
