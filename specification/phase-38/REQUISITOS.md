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
| ENG-017 | datos | propuesto | Migración con plan, simulacro, lotes reanudables, conciliación, activación por inquilino y compensación. |
| ENG-018 | integraciones | propuesto | Proveedores con ambiente, secreto por referencia, tiempo límite, reintentos acotados, cortacircuito y estado explícito. |
| ENG-019 | operación | propuesto | Leases que vencen, reservas temporales con vencimiento, lecturas acotadas y zona horaria declarada. |
| ENG-020 | liberación | propuesto | Puertas con evidencia, aceptación con usuarios, decisión de salida y acompañamiento. |
| ENG-021 | comunicación | propuesto | Notificaciones con preferencias y bandeja de entrega auditada sin duplicados. |
| ENG-022 | costos | propuesto | Modelo ejecutable de costo por plan frente a un tope declarado. |

ENG-015 y ENG-016 se desarrollan abajo; los demás, cuando se implementen.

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
