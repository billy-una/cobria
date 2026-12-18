# Requisitos de la operación de negocio

Estos contratos continúan ENG-001 a ENG-014 de las fases
[19](../phase-19/REQUISITOS-ENGINEERING.md) y [37](../phase-37/REQUISITOS.md) y no amplían
COBRIA Core 1.0. Un equipo adopta solo los que correspondan a sus riesgos. La fase no trata
la facturación electrónica ni el cumplimiento fiscal de ningún país, y sus ejemplos no son
asesoría financiera ni contable.

| ID | Área | Estado | Obligación |
|---|---|---|---|
| ENG-015 | dinero | implementado | Ver abajo. |
| ENG-016 | finanzas | implementado | Ver abajo. |
| ENG-017 | datos | implementado | Ver abajo. |
| ENG-018 | integraciones | implementado | Ver abajo. |
| ENG-019 | operación | implementado | Ver abajo. |
| ENG-020 | liberación | implementado | Ver abajo. |
| ENG-021 | comunicación | implementado | Ver abajo. |
| ENG-022 | costos | implementado | Ver abajo. |

ENG-015 a ENG-022 se desarrollan abajo; los demás, cuando se implementen.

## ENG-015 — Dinero

**Problema.** En coma flotante, 0,10 + 0,20 da 0,30000000000000004. Cada pantalla que
redondea por su cuenta, cada campo que acepta «1.250,50» o «1,250.50» según quién lo
escriba y cada saldo que se corrige editando el registro anterior producen diferencias de
céntimos que nadie puede explicar al cerrar la caja.

**Obligación.** Un sistema que maneja dinero **DEBE**:

1. guardar cada monto como entero en la unidad mínima de su moneda, junto con el código
   de la moneda;
2. rechazar en la captura un texto con más decimales de los que tiene la moneda o con
   separadores ambiguos, en lugar de redondearlo sin avisar;
3. no sumar monedas distintas sin una conversión explícita;
4. redondear en una sola función declarada, con una regla escrita, y una sola vez por
   operación;
5. convertir monedas solo con un tipo de cambio que declara fuente y fecha, y conservar
   esa procedencia junto al resultado;
6. repartir un monto sin perder ni inventar unidades mínimas;
7. tratar el formato visible como presentación: nunca se vuelve a leer como dato;
8. registrar los movimientos en un libro que solo se anexa. Un movimiento repetido con el
   mismo identificador no se duplica, y una corrección es un movimiento nuevo que revierte
   al anterior.

**Aceptación observable.** `desdeTexto('1250.5', 'CRC')` da 125 050 céntimos y
`desdeTexto('10.255', 'USD')` falla con `MONEY_PRECISION_EXCEEDED`. `repartir` de ₡100,00
entre tres suma exactamente ₡100,00. Una conversión sin fuente falla con
`MONEY_RATE_SOURCE_REQUIRED`. Revertir dos veces el mismo movimiento falla con
`LEDGER_ALREADY_REVERSED`, y el saldo refleja el movimiento y su reversión.

**Prueba.** `replication/examples/negocio-c11/test/dinero.test.mjs`.

**Responsable.** Quien diseña el modelo de datos; el área financiera del negocio aprueba
la regla de redondeo y la fuente de los tipos de cambio.

**Costo.** Convertir en cada frontera (captura, presentación, proveedor) y mantener la
tabla de monedas. Migrar un sistema que ya guarda decimales exige una migración con
conciliación (ENG-017).

**Límite.** El taller no calcula impuestos ni aplica normas contables o fiscales de ningún
país. La regla de redondeo (mitad al par) es una elección didáctica; cada negocio adopta la
que exija su contexto y la escribe.

**Retiro.** No se retira mientras el sistema maneje dinero. La regla de redondeo cambia
solo con una decisión registrada y una migración de los cálculos afectados.

## ENG-016 — Pagos con proveedor

**Problema.** Un pago con tarjeta no ocurre de un golpe. El proveedor avisa varias veces,
tarde o en otro orden: la captura puede llegar antes que la autorización, un aviso viejo
puede llegar después de uno nuevo y un reintento puede repetir un reembolso. Si cada aviso
se aplica tal como llega, el sistema cobra dos veces, reembolsa de más o da por cancelado
un pago que sí se cobró. Y sin comparar con el proveedor, nadie se entera.

**Obligación.** Un sistema que cobra por medio de un proveedor **DEBE**:

1. registrar la intención de cobro antes de llamar al proveedor, con identificador propio
   y referencia;
2. seguir una máquina de estados declarada: intención, autorizado, capturado,
   reembolsado parcial o total, y cancelado solo desde intención o autorizado;
3. aplicar cada aviso una sola vez, por su identificador, y tratar como conflicto el mismo
   identificador con otro contenido;
4. guardar el aviso que llega antes de tiempo y aplicarlo cuando el estado lo permita, sin
   dejar que un aviso viejo haga retroceder el pago;
5. rechazar una captura mayor que lo autorizado y un reembolso que, sumado a los
   anteriores, supere lo capturado, y abrir un incidente;
6. anexar cada captura y cada reembolso al libro de movimientos (ENG-015);
7. conciliar con el corte del proveedor por referencia y tipo, comparando monto y moneda, y
   abrir un caso por cada diferencia, sin corregirla de forma automática.

Los avisos llegan ya verificados: firma, marca temporal y antirrepetición siguen el
[manual 16](../../manuales/16-security.md).

**Aceptación observable.** Una captura que llega antes de la autorización queda pendiente
(`PAYMENT_EVENT_EARLY`) y se aplica sola al llegar la autorización. Un aviso repetido
devuelve `PAYMENT_EVENT_DUPLICATE` y no agrega un movimiento. Un reembolso excesivo
devuelve `PAYMENT_REFUND_EXCEEDS_CAPTURE` y abre un incidente. La conciliación informa
`RECON_MISSING_IN_PROVIDER`, `RECON_MISSING_IN_SYSTEM`, `RECON_AMOUNT_MISMATCH` o
`RECON_CURRENCY_MISMATCH`.

**Prueba.** `replication/examples/negocio-c11/test/pagos.test.mjs`.

**Responsable.** Quien integra el proveedor; el área financiera revisa los casos de
conciliación.

**Costo.** Guardar intenciones, avisos e incidentes; procesar la cola de avisos pendientes;
conciliar cada día y atender los casos.

**Límite.** El proveedor es simulado. El taller no certifica ninguna pasarela ni prueba su
sandbox; esa evidencia es externa
([ADR-0018](../ADR-0018-EVIDENCIA-EXTERNA-NO-SIMULABLE.md)). Tampoco cubre contracargos,
pagos en cuotas ni monedas distintas entre intención y captura.

**Retiro.** Se retira con el proveedor, después de conciliar sus últimos cortes.

## ENG-017 — Migrar datos en producción

**Problema.** Cambiar cómo se guardan los datos de un sistema que está en uso no se puede
hacer cerrando todo un fin de semana y corriendo un script. Si el script falla a la mitad,
nadie sabe qué quedó escrito. Si se vuelve a correr, duplica. Si sale mal en una sola
empresa, se revierte a todas. Y si se «revierte» borrando, se pierde la evidencia de lo que
pasó. A eso se suma que muchas empresas empiezan a operar con datos maestros de relleno
(«pendiente», «0000») que nadie vuelve a corregir.

**Obligación.** Una migración de datos en producción **DEBE**:

1. partir de un plan determinista, con la huella del origen y la huella del plan: los
   mismos datos y argumentos producen el mismo plan;
2. detener el plan si el origen tiene datos inválidos; el dato se corrige en el origen, no
   dentro de la migración;
3. ensayarse en simulacro, que informa qué escribiría sin escribir nada;
4. escribir por lotes acotados, con una confirmación exacta que nombra el inquilino, el run
   y la huella del plan, y en orden;
5. guardar el avance al terminar cada lote, de modo que uno interrumpido se repita sin
   duplicar, y rechazar que el mismo run continúe con otro plan;
6. no modificar ni borrar el origen mientras dure la migración;
7. conciliar lo escrito con el plan antes de activar;
8. activar por inquilino, uno a la vez, mientras los demás siguen leyendo el formato viejo;
9. exigir los datos maestros reales del inquilino antes de activarlo, y tratar un valor de
   relleno como dato inventado;
10. revertir por compensación: desactivar el inquilino y anexar movimientos contrarios,
    sin borrar ni editar lo escrito, de forma que repetir la reversión sea seguro.

**Aceptación observable.** Dos planes con el mismo origen tienen la misma huella. Un origen
con existencias negativas bloquea el plan y el simulacro con `MIGRATION_PLAN_BLOCKED`. Un
lote interrumpido (`MIGRATION_INTERRUPTED`) se repite y escribe solo lo que faltaba. Activar
antes de terminar falla con `MIGRATION_NOT_RECONCILED`, y con datos maestros de relleno, con
`MASTER_DATA_INCOMPLETE`. Después de compensar, la suma de movimientos del inquilino es cero
y el origen sigue igual.

**Prueba.** `replication/examples/negocio-c11/test/migracion.test.mjs`.

**Responsable.** Quien diseña la migración la ejecuta; el dueño del producto aprueba cada
activación y los responsables del negocio aportan los datos maestros.

**Costo.** Escribir el plan y su conciliación, mantener dos formatos de lectura durante la
transición, ensayar con una copia y avanzar inquilino por inquilino. Es más lento que un
script único, y esa lentitud es lo que permite detenerse.

**Límite.** El taller migra una tienda en memoria: no mide un motor real, no hace el
respaldo previo ni prueba el ensayo sobre una copia de producción. La evolución del esquema
(lectura multiversión) sigue el [manual 4](../../manuales/04-bases-de-datos.md). Migrar
datos reales es evidencia externa, pendiente y declarada en la fase.

**Retiro.** El formato viejo se retira cuando todos los inquilinos están activados,
conciliados y estables durante el período acordado, y ningún consumidor lo lee.

## ENG-018 — Proveedores externos

**Problema.** Cada integración nueva (pagos, mensajería, mapas) se conecta a su manera. La
clave queda escrita en la configuración, o la de pruebas termina en producción. Una
llamada sin tiempo límite deja colgado al sistema cuando el proveedor tarda; reintentar
sin límite ni espera empeora una caída; y si el proveedor está caído, cada usuario espera
el tiempo límite completo. Además, «ya lo probamos» suele significar una prueba contra un
simulador, que se presenta como si el proveedor estuviera certificado.

**Obligación.** Cada integración con un proveedor externo **DEBE** declarar un contrato y un
cliente que lo cumpla:

1. dominio, proveedor y ambiente (local, staging o producción);
2. el secreto por referencia, con el ambiente dentro de la referencia, nunca su valor; la
   referencia de un ambiente no se usa en otro;
3. un tiempo límite por llamada;
4. reintentos con un máximo declarado y espera creciente, solo para errores transitorios;
   un rechazo del proveedor no se reintenta;
5. una clave idempotente por operación, igual en todos los reintentos;
6. un cortacircuito: tras un número de fallos deja de llamar durante un enfriamiento,
   después permite una prueba, y se cierra si la prueba sale bien;
7. el estado del proveedor (sintético, sandbox, certificado o producción), que avanza de
   uno en uno con su evidencia. Una prueba sintética nunca es evidencia de sandbox ni de
   certificación;
8. en producción, estado certificado o superior y una aprobación con referencia y fecha;
9. un registro de llamadas sin el secreto ni los datos enviados.

**Aceptación observable.** Un contrato con `apiKey` o `secreto.valor` falla con
`PROVIDER_DIRECT_SECRET`; uno con un secreto de producción en staging, con
`PROVIDER_SECRET_ENV_MISMATCH`. Dos fallos transitorios seguidos de un éxito se reintentan
con la misma clave y esperas de 100 y 200 ms; un rechazo se intenta una sola vez. Una
llamada colgada termina con `PROVIDER_TIMEOUT`. Con el circuito abierto, la llamada falla
con `PROVIDER_CIRCUIT_OPEN` sin llegar al proveedor; pasado el enfriamiento y con el
proveedor sano, el circuito se cierra. Promover a certificado con una prueba sintética falla
con `PROVIDER_SYNTHETIC_NOT_EVIDENCE`.

**Prueba.** `replication/examples/negocio-c11/test/proveedor.test.mjs`.

**Responsable.** Quien integra el proveedor; seguridad custodia los secretos y el dueño del
producto firma la aprobación de producción.

**Costo.** Un gestor de secretos con referencias por ambiente, un contrato por proveedor,
el seguimiento de su estado y la evidencia de cada paso. El cortacircuito necesita un
estado compartido entre instancias; el del taller vive en memoria.

**Límite.** El adaptador es inyectado y no hay red: el taller no prueba un proveedor real,
su sandbox ni su certificación, que son evidencia externa
([ADR-0018](../ADR-0018-EVIDENCIA-EXTERNA-NO-SIMULABLE.md)). La verificación de avisos
entrantes (webhooks) sigue el [manual 16](../../manuales/16-security.md).

**Retiro.** El contrato se retira con el proveedor, después de revocar sus secretos y
conciliar sus últimas operaciones.

## ENG-019 — Trabajo en segundo plano y tiempo del negocio

**Problema.** Las colas entregan cada trabajo «al menos una vez»: puede llegar dos veces, y
el trabajador que lo tomó puede colgarse y despertar cuando otro ya lo terminó. Si los dos
escriben, el resultado se duplica. Los cupos retenidos mientras alguien paga quedan
bloqueados para siempre si nadie los libera, y una pasada que lee toda la base cada cinco
minutos se vuelve cara y lenta. Además, «hoy» calculado con la hora del servidor (casi
siempre UTC) cambia de día seis horas antes que en Costa Rica, y un día con cambio de
horario de verano no dura 24 horas.

**Obligación.** Un sistema con trabajo en segundo plano **DEBE**:

1. encolar con un identificador estable, de modo que encolar dos veces no cree dos trabajos;
2. entregar cada trabajo con un lease que vence y una ficha que cambia en cada entrega;
3. rechazar la escritura de un trabajador cuyo lease venció o pertenece a otro, y reconocer
   un trabajo ya completado sin volver a escribir su resultado;
4. reintentar los fallos con espera creciente y un máximo de intentos, y apartar los que lo
   agotan en una lista de trabajos muertos;
5. vigilar el atraso: trabajos esperando demasiado, leases vencidos y trabajos muertos;
6. dar a toda reserva temporal de cupo un vencimiento, no aceptar una retención que exceda
   el cupo disponible y liberar las vencidas con una pasada que no duplica eventos;
7. leer en las pasadas programadas por páginas acotadas, en orden, y hacer fallar la
   pasada de forma visible ante un error de lectura, sin confundirlo con «no había
   trabajo»;
8. calcular «hoy» y los límites de un día con la zona horaria declarada del negocio, y
   contar noches o días por fechas de calendario, no dividiendo milisegundos entre 24
   horas.

**Aceptación observable.** Un trabajo encolado dos veces y completado dos veces deja un
solo resultado. Un trabajador lento que perdió el lease recibe `LEASE_LOST`. Tras tres
fallos, el monitor informa `QUEUE_DEAD_LETTER`. Una retención mayor que el cupo falla con
`HOLD_NO_CAPACITY`, y una vencida, con `HOLD_EXPIRED`. La pasada con límite 3 libera tres
retenciones e informa cuántas quedan; repetida, no emite eventos nuevos. A las 03:30 UTC del
9 de diciembre de 2026, «hoy» en `America/Costa_Rica` es el 8 de diciembre. En
`Europe/Madrid`, el 29 de marzo de 2026 dura 23 horas.

**Prueba.** `replication/examples/negocio-c11/test/trabajos.test.mjs`.

**Responsable.** Quien diseña el procesamiento en segundo plano; operaciones atiende las
alertas del monitor y los trabajos muertos.

**Costo.** Guardar leases, intentos y estados; renovar el lease en trabajos largos;
mantener un índice por vencimiento; revisar la lista de muertos. Cada fecha guardada
necesita saber si es un instante o una fecha sin hora.

**Límite.** La cola y el reloj del taller son simulados: no prueban un servicio de colas
real, su orden de entrega ni su autenticación del trabajador. La zona horaria depende de
los datos de zonas que trae el entorno de ejecución.

**Retiro.** No se retira mientras haya trabajo en segundo plano. Una pasada se retira
cuando su trabajo pasa a otro mecanismo que cumple las mismas reglas.

## ENG-020 — Salida a producción y operación

**Problema.** «Ya está en producción» suele significar que el código se subió. Nadie
comprobó el respaldo, las personas que usarán el sistema no lo probaron con sus tareas, y la
decisión de salir la tomó quien tenía prisa. Después de salir nadie mira hasta que llega la
primera queja. Cuando algo falla, el incidente se resuelve de palabra y vuelve a pasar, y
soporte pide la contraseña para «revisar la cuenta».

**Obligación.** Antes y después de salir a producción **DEBE** existir:

1. una lista de puertas con responsable, criticidad y estado (pendiente, documentada,
   probada en staging, en producción); cada paso exige su evidencia con referencia y fecha,
   y ninguna puerta se marca en producción con evidencia sintética;
2. la aceptación de cada escenario por persona y rol, con el resultado (aprobado, con
   observaciones o rechazado) y una explicación cuando no es aprobado;
3. una decisión firmada con fecha, elegida entre estados declarados (no salir, bloqueado
   interno, bloqueado externo, salir con restricciones o listo), que no supera lo que permite
   la evidencia; salir con restricciones exige escribirlas;
4. acompañamiento con puntos de control después de salir, cada uno revisado por una persona;
5. una guía por síntoma, con prioridad P0 a P3 según el impacto, y una bitácora de
   incidentes que no se cierra sin causa, decisión y prueba;
6. casos de soporte con datos mínimos (rol, qué esperaba, qué pasó, cuándo, dónde), que
   nunca piden ni guardan contraseñas, códigos ni datos de tarjeta.

**Aceptación observable.** Saltar de pendiente a probada en staging falla con
`GATE_STATE_SKIP`; una verificación sintética en producción, con `GATE_SYNTHETIC_EVIDENCE`.
Con una puerta crítica sin probar, proponer «listo» falla con `DECISION_EXCEEDS_EVIDENCE` y
la decisión permitida es «no salir». Con una puerta no crítica pendiente, la decisión
permitida es «salir con restricciones», y sin restricciones escritas falla con
`DECISION_RESTRICTIONS_REQUIRED`. Un bloqueo externo manda sobre todo lo demás. Un día
después de salir, los puntos de 1 h y 24 h sin revisar aparecen como pendientes. «Venta
cobrada sin confirmación» es P0. Cerrar un incidente sin prueba falla con
`INCIDENT_CLOSE_INCOMPLETE`; un caso de soporte con contraseña, con
`SUPPORT_SECRET_REQUESTED`.

**Prueba.** `replication/examples/negocio-c11/test/salida.test.mjs`.

**Responsable.** El responsable del producto firma la decisión; cada puerta tiene su
responsable; operaciones revisa los puntos de control y mantiene la bitácora; soporte atiende
los casos.

**Costo.** Preparar y mantener la lista de puertas y su evidencia, organizar la aceptación
con personas reales, reservar tiempo de acompañamiento después de salir y escribir la causa
y la prueba de cada incidente.

**Límite.** El módulo revisa estructura y evidencia: no sabe si la evidencia es verdadera ni
reemplaza a las personas que deciden. La aceptación con usuarios reales y una salida real
son evidencia externa ([ADR-0018](../ADR-0018-EVIDENCIA-EXTERNA-NO-SIMULABLE.md)). La
corrección verificable de un defecto sigue el [manual 23](../../manuales/23-metodologia-de-correccion-verificable.md).

**Retiro.** No se retira mientras el sistema tenga usuarios. Una puerta se retira cuando su
riesgo deja de existir, con la razón escrita.

## ENG-021 — Notificaciones con preferencias y entrega auditada

**Problema.** El aviso de pago llega dos veces porque el evento se procesó dos veces; el de
una salida nueva llega por SMS a quien lo apagó; el de un cambio de contraseña no llega y
nadie sabe si se intentó; un correo lleva el código de acceso en el texto.

**Obligación.** Todo aviso **DEBE**:

1. declararse en un catálogo de tipos con sus canales, y marcarse como transaccional cuando
   la persona necesita saberlo (pago, seguridad); un tipo transaccional no se puede apagar;
2. respetar las preferencias por persona, tipo y canal; un canal apagado o sin contacto
   queda registrado como suprimido, con su motivo, y no desaparece en silencio;
3. entrar por una bandeja con clave de idempotencia; la misma clave no se entrega dos veces
   por el mismo canal, y la clave por canal viaja al proveedor para que también descarte un
   reenvío; la misma clave con otro contenido falla;
4. registrar cada intento con fecha, canal y resultado; un fallo transitorio se reintenta
   con espera creciente y un tope, uno permanente se detiene; los avisos que nadie recibió
   se listan para operación;
5. no llevar contraseñas, códigos, tokens ni datos de tarjeta, y no copiar el contenido en el
   registro de auditoría.

**Aceptación observable.** Encolar dos veces `pago-77` y procesar dos veces produce un solo
correo con clave `pago-77:correo`. Apagar el correo de un pago falla con
`NOTIFY_PREFERENCE_LOCKED`. Con el SMS apagado, la entrega por SMS figura como suprimida por
preferencia. Dos fallos transitorios y un éxito dejan tres intentos registrados en ese orden.
Un aviso con `contrasena` falla con `NOTIFY_SECRET_IN_PAYLOAD`.

**Prueba.** `replication/examples/negocio-c11/test/notificaciones.test.mjs`.

**Responsable.** Quien diseña la comunicación con usuarios; operación revisa los avisos sin
entregar.

**Costo.** Guardar la bandeja y los intentos, mantener el catálogo de tipos y la pantalla de
preferencias, y autenticar el dominio de correo (SPF, DKIM y DMARC) para que no llegue como
correo no deseado.

**Límite.** Los canales del taller son simulados: no prueban la entrega real, los rebotes de
un proveedor de correo ni la autenticación del dominio.

**Retiro.** Un tipo se retira cuando deja de enviarse, conservando el registro de los avisos
ya entregados durante el plazo de retención.

## ENG-022 — Costo de infraestructura por cliente y plan

**Problema.** La factura del proveedor llega un mes tarde y sumada. Nadie sabe cuánto cuesta
atender a un cliente de cada plan, si el plan básico pierde dinero ni qué cambio del código
multiplicó las escrituras.

**Obligación.** Cada producto con planes **DEBE** tener un modelo ejecutable que:

1. use precios con unidad, fuente y fecha, y declare de cada uno si es un supuesto;
2. calcule el costo mensual por cliente de cada plan a partir de su consumo, en unidades
   menores enteras y con un solo redondeo por recurso;
3. compare ese costo con un tope declarado y con el precio de venta, y alerte cuando lo
   supera, diciendo si el cálculo usa supuestos;
4. se corrija con el consumo medido: un recurso que se desvía más que la tolerancia, o que
   no tiene medición, se informa;
5. permita simular un defecto (un factor sobre un recurso con su causa) para mostrar cómo
   un error técnico se convierte en costo.

**Aceptación observable.** Con 300 000 lecturas a 6 céntimos por millón, 40 000 escrituras
a 18 y medio GB-mes a 18 dólares supuestos, el costo es 12 céntimos y el almacenamiento
figura como supuesto. Con las escrituras multiplicadas por 1000 el plan supera su tope y la
alerta es `COST_OVER_CAP`. Un precio sin fuente falla con `COST_PRICE_UNSOURCED`.

**Prueba.** `replication/examples/negocio-c11/test/costo.test.mjs`.

**Responsable.** Quien define los planes; ingeniería mantiene el consumo por plan y revisa
las desviaciones con la medición.

**Costo.** Medir el consumo por cliente o por plan, actualizar los precios cuando cambian y
revisar el modelo con cada factura.

**Límite.** El modelo estima con los precios y el consumo que recibe; no lee la factura del
proveedor ni reemplaza la medición.

**Retiro.** Se retira con el plan o el recurso; un precio vencido se actualiza con su nueva
fuente y fecha.

