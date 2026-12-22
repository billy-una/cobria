# Dinero y pagos: céntimos que cuadran y cobros que se pueden explicar

Al cerrar la caja faltan ₡0,01, o el proveedor de tarjetas dice que cobró algo que el
sistema no tiene. Casi siempre la causa está en dos lugares: cómo se guardan los montos y
cómo se procesan los avisos del proveedor. Esta guía enseña a guardar dinero como enteros,
redondear en un solo lugar, registrar movimientos que no se editan, seguir un pago paso a
paso y conciliarlo con el proveedor.

Responsable: Billy Jak Cordero Porras. Versión local: 0.1.0, propuesta independiente.
Contratos: [ENG-015 y ENG-016](../specification/phase-38/REQUISITOS.md). Taller:
[`negocio-c11`](../replication/examples/negocio-c11/README.md). Esta guía no amplía Core 1.0.
No es asesoría financiera, contable ni fiscal, y no trata impuestos de ningún país.

## Abrir y probar

Desde la raíz de COBRIA, con Node.js 22.13 o superior y sin paquetes externos:

```sh
npm test --prefix replication/examples/negocio-c11
npm start --prefix replication/examples/negocio-c11
```

El ejemplo es la tienda y las visitas guiadas de la reserva natural del proyecto
integrador. Las cifras son didácticas y el tipo de cambio no es una cotización real.

## 1. Un monto es un entero

En JavaScript, `0.1 + 0.2` da `0.30000000000000004`. Con un decimal así, cada operación
puede dejar una fracción de céntimo, y cien ventas después la caja no cuadra.

La regla es guardar enteros en la unidad mínima de la moneda, junto con su código:

| Se escribe | Se guarda |
|---|---|
| ₡1 250,50 | `{ unidades: 125050, moneda: 'CRC' }` |
| $45,00 | `{ unidades: 4500, moneda: 'USD' }` |
| ¥1 500 | `{ unidades: 1500, moneda: 'JPY' }` (el yen no tiene decimales) |

`crearMonto` rechaza `12.5` con `MONEY_NOT_INTEGER`. `sumar` rechaza mezclar colones y
dólares con `MONEY_CURRENCY_MISMATCH`: para sumarlos hay que convertir primero.

## 2. Capturar sin adivinar

«1.250,50» es mil doscientos cincuenta con cincuenta en Costa Rica y uno con veinticinco
en otros países. `desdeTexto` acepta un solo formato (punto decimal, sin separadores de
miles) y rechaza lo demás:

- `desdeTexto('1250.5', 'CRC')` da 125 050 céntimos;
- `desdeTexto('1.250,50', 'CRC')` falla con `MONEY_TEXT_INVALID`;
- `desdeTexto('10.255', 'USD')` falla con `MONEY_PRECISION_EXCEEDED`: el dólar tiene dos
  decimales, y redondear sin avisar escondería un error de quien escribió.

La pantalla puede ayudar con una máscara, pero lo que llega al dominio pasa por esta
función.

## 3. Un solo redondeo

Cuando hay que multiplicar (un descuento, una tarifa por noche), el resultado puede tener
fracciones de céntimo. El taller redondea en un solo lugar, `redondear`, con la regla
«mitad al par»: una mitad exacta va al número par más cercano.

| Cálculo | Resultado exacto | Redondeado |
|---|---|---|
| $10,05 × 0,5 | $5,025 | $5,02 |
| $10,15 × 0,5 | $5,075 | $5,08 |

Con «mitad hacia arriba», muchas mitades empujan siempre en la misma dirección; con «mitad
al par», se compensan. La regla concreta la decide el negocio: lo obligatorio es que sea
una sola y esté escrita.

`multiplicar` exige el factor como texto (`'0.85'`), porque un número de JavaScript ya
pasó por coma flotante. Con `0.85` sin comillas falla con `MONEY_FACTOR_INVALID`.

## 4. Repartir sin perder céntimos

¿Cómo se reparten ₡100,00 entre tres? 33,33 × 3 = 99,99: se pierde un céntimo. `repartir`
calcula la parte entera de cada uno y entrega los céntimos sobrantes a quien tenga mayor
resto: 33,34 + 33,33 + 33,33 = 100,00.

En el recorrido, una visita de $38,25 se reparte con pesos `[2, 1, 1]` entre la guía
principal y dos asistentes: 19,13 + 9,56 + 9,56 = 38,25.

## 5. Convertir con procedencia

Un turista paga en dólares y la caja lleva colones. `convertir` exige el tipo de cambio
como texto, con fuente y fecha, y devuelve el resultado junto con esa procedencia:

```js
convertir(montoUsd, { a: 'CRC', tasa: '512.35', fuente: 'tasa didáctica del taller', fecha: '2026-12-08' })
```

Sin fuente o sin fecha falla con `MONEY_RATE_SOURCE_REQUIRED`. Meses después, alguien
podrá rehacer la cuenta y saber qué tasa se usó.

## 6. El formato es solo presentación

`formatear` produce «₡1 250,50» o «$1,234,567.89» según el idioma, sin pasar por coma
flotante. Ese texto va a la pantalla o al tiquete y nunca se vuelve a leer como dato.
Cambiar el formato de la empresa no modifica ningún monto guardado.

## 7. Un libro que solo se anexa

Si una venta se registró dos veces, la tentación es borrarla o cambiarle el monto. Pero
entonces nadie puede explicar qué pasó. `crearLibro` no permite editar ni borrar:

1. `anexar` agrega un movimiento con su identificador. Si el mismo movimiento llega dos
   veces (un reintento), no se duplica. Si el mismo identificador llega con otro
   contenido, falla con `LEDGER_ID_CONFLICT`.
2. `revertir` corrige un movimiento agregando su contrario, con el motivo. Revertir dos
   veces falla con `LEDGER_ALREADY_REVERSED`.
3. `saldo` suma por cuenta y moneda. Los dos movimientos, el error y su corrección, quedan
   a la vista.

## 8. Un pago tiene estados

Cobrar con tarjeta pasa por varios estados:

```text
intención → autorizado → capturado → reembolsado parcial → reembolsado
     ↘            ↘
       cancelado (solo antes de capturar)
```

Primero se registra la intención con `crearIntencion`, antes de llamar al proveedor. Así,
si la llamada se corta, el sistema sabe qué intentaba cobrar y puede reintentarlo con la
misma intención en lugar de crear otra.

## 9. Avisos repetidos, tempranos y viejos

El proveedor avisa cada cambio por un webhook. `recibirAviso` verifica primero la firma
sobre el cuerpo crudo con `webhook.mjs` ([manual 57](57-criptografia-aplicada.md)); un aviso
sin firma válida no llega a interpretarse. Después, `registrarEvento` decide qué hacer con
cada uno y rechaza con `PAYMENT_EVENT_UNVERIFIED` cualquier objeto que no venga del
verificador:

| Situación | Resultado |
|---|---|
| El aviso ya se aplicó | `PAYMENT_EVENT_DUPLICATE`; no se agrega otro movimiento |
| Llega la captura antes que la autorización | `PAYMENT_EVENT_EARLY`; queda pendiente y se aplica sola cuando llega la autorización |
| Llega una autorización cuando el pago ya se capturó | `PAYMENT_EVENT_STALE`; el pago no retrocede |
| Un reembolso superaría lo capturado | `PAYMENT_REFUND_EXCEEDS_CAPTURE` e incidente |
| Se cancela un pago ya capturado | `PAYMENT_CANCEL_AFTER_CAPTURE` e incidente |

Cada captura y cada reembolso aplicados se anexan al libro de la sección 7.

## 10. Conciliar con el proveedor

Al final del día, el proveedor entrega su corte: qué capturó y qué reembolsó, por
referencia. `conciliar` lo compara con el sistema por referencia y tipo:

| Código | Qué pasó |
|---|---|
| `RECON_MISSING_IN_PROVIDER` | El sistema tiene un cobro que el proveedor no reporta |
| `RECON_MISSING_IN_SYSTEM` | El proveedor reporta un cobro que el sistema no tiene |
| `RECON_AMOUNT_MISMATCH` | Los dos lo tienen, con otro monto |
| `RECON_CURRENCY_MISMATCH` | Los dos lo tienen, en otra moneda |

Cada diferencia abre un caso para una persona. La conciliación no corrige nada sola: un
ajuste automático escondería justo el error que se quiere encontrar.

## Caso adverso y recuperación

En el recorrido, el proveedor reporta un reembolso de $9,00 y el sistema tiene $10,00. La
conciliación devuelve `RECON_AMOUNT_MISMATCH` para `VIS-0042`. Se recupera revisando los
dos registros del reembolso; si el sistema está mal, se anexa un movimiento de corrección
con el motivo. Nunca se edita el monto anterior.

## Alternativa y costo

Un negocio que solo cobra en efectivo y en una moneda no necesita la máquina de estados ni
la conciliación con un proveedor, pero sí montos enteros y un libro que solo se anexa. La
contabilidad de partida doble, donde cada movimiento afecta dos cuentas, es la evolución
natural del libro del taller; cuesta más diseño y suele resolverse con un sistema contable.

Lo obligatorio cuesta: convertir en cada frontera (captura, presentación y proveedor),
guardar intenciones y avisos, y revisar casos de conciliación todos los días.

## Tu ejercicio

Un hospedaje cobra $120,00 por dos noches con un descuento del 7,5 %, y el turista paga la
mitad con tarjeta y la mitad en colones. Escriba con las funciones del taller el total, las
dos partes y el monto en colones, e indique qué datos debe guardar para rehacer la cuenta
un año después.

## Solución explicada

`multiplicar(desdeTexto('120.00', 'USD'), '0.925')` da $111,00 exactos. `repartir` con
`[1, 1]` da $55,50 y $55,50. `convertir` de una mitad necesita la tasa como texto, con
fuente y fecha. Para rehacer la cuenta se guardan los montos en unidades mínimas, el factor
del descuento, los pesos del reparto, la tasa con su procedencia y los movimientos del libro
con sus identificadores. Si el descuento hubiera dejado fracción de céntimo, el redondeo
ocurre una sola vez, dentro de `multiplicar`.

## Límites

El taller no calcula impuestos ni aplica normas contables o fiscales de ningún país. El
proveedor de pagos es simulado: no certifica ninguna pasarela, no prueba un sandbox real y
no cubre contracargos ni pagos en cuotas. Probar con un proveedor real es evidencia
externa, pendiente y declarada en la fase 38.
