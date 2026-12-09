# Taller de operación de negocio

Taller de los contratos de la [fase 38](../../../specification/phase-38/REQUISITOS.md). El
ejemplo es la tienda y las visitas guiadas de la reserva natural del proyecto integrador:
cobran en colones y en dólares, reparten el pago de una visita entre guías, aceptan
tarjetas por medio de un proveedor y al final del día comparan sus cobros con el corte del
proveedor.

Guía paso a paso: [Dinero y pagos](../../../manuales/41-dinero-y-pagos.md).

Desde la raíz de COBRIA, con Node.js 22.13 o superior y sin paquetes externos:

```sh
npm test --prefix replication/examples/negocio-c11
npm start --prefix replication/examples/negocio-c11
```

No usa red, no escribe archivos y no necesita otras carpetas. El proveedor de pagos es
simulado y las cifras son didácticas: el tipo de cambio no es una cotización real. El
taller no es asesoría financiera, contable ni fiscal, y no trata impuestos de ningún país.

## Mapa de archivos

| Archivo | Responsabilidad | Límite |
|---|---|---|
| `dinero.mjs` | `crearMonto`, `desdeTexto`, `sumar`, `multiplicar`, `convertir`, `repartir`, `formatear`, `redondear` y `crearLibro`: montos enteros en la unidad mínima, un único redondeo (mitad al par), formato aparte y libro que solo se anexa | Tabla de monedas reducida; no calcula impuestos |
| `pagos.mjs` | `crearPagos`: intención, autorización, captura, cancelación y reembolso; avisos repetidos, tempranos y viejos; incidentes y conciliación por referencia y tipo | Proveedor simulado; supone avisos ya verificados (firma y antirrepetición, manual 16) |
| `demo.mjs` | Recorrido completo con una visita guiada | Cifras didácticas |
| `test/` | Un caso aceptado y uno adverso por regla | Sin red |

## Códigos

| Código | Significa |
|---|---|
| `MONEY_NOT_INTEGER` | El monto no es un entero en la unidad mínima |
| `MONEY_PRECISION_EXCEEDED` | Se escribieron más decimales de los que tiene la moneda |
| `MONEY_TEXT_INVALID` | El texto trae separadores de miles o no es un número |
| `MONEY_CURRENCY_MISMATCH` | Se intentó sumar monedas distintas sin convertir |
| `MONEY_FACTOR_INVALID` | El factor no llegó como texto decimal |
| `MONEY_RATE_SOURCE_REQUIRED` | El tipo de cambio no dice de dónde salió ni de qué fecha es |
| `LEDGER_ID_CONFLICT` | Un movimiento repite id con otro contenido |
| `LEDGER_ALREADY_REVERSED` | Se intentó revertir dos veces el mismo movimiento |
| `PAYMENT_EVENT_DUPLICATE` | El aviso ya se había aplicado |
| `PAYMENT_EVENT_EARLY` | El aviso llegó antes de tiempo y espera su turno |
| `PAYMENT_EVENT_STALE` | El aviso es viejo y no hace retroceder el pago |
| `PAYMENT_REFUND_EXCEEDS_CAPTURE` | El reembolso superaría lo capturado |
| `PAYMENT_CANCEL_AFTER_CAPTURE` | Se pidió cancelar un pago ya capturado |
| `RECON_*` | Diferencia con el corte del proveedor: falta en un lado, otro monto u otra moneda |
