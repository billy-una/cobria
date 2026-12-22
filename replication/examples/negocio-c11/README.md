# Taller de operación de negocio

Taller de los contratos de la [fase 38](../../../specification/phase-38/REQUISITOS.md). El
ejemplo es la tienda y las visitas guiadas de la reserva natural del proyecto integrador:
cobran en colones y en dólares, reparten el pago de una visita entre guías, aceptan
tarjetas por medio de un proveedor y al final del día comparan sus cobros con el corte del
proveedor. Además, cada tienda pasa su inventario de un contador que se sobrescribe a un
libro de movimientos, una reserva a la vez y sin cerrar. Las fotos de la reserva se
procesan en segundo plano y los cupos de las visitas se retienen unos minutos mientras se
paga. Cada proveedor externo (pagos, mensajería) se declara con un contrato, y salir a
producción es una decisión con puertas y evidencia.

Guías paso a paso: [Dinero y pagos](../../../manuales/41-dinero-y-pagos.md),
[Migrar datos en producción](../../../manuales/42-migrar-datos-en-produccion.md),
[Proveedores externos](../../../manuales/43-proveedores-externos.md),
[Salir a producción](../../../manuales/45-salir-a-produccion.md),
[Notificaciones](../../../manuales/46-notificaciones.md),
[Costo por cliente](../../../manuales/47-costo-por-cliente.md),
[Trabajo en segundo plano](../../../manuales/44-trabajo-en-segundo-plano.md) y
[Abuso y controles internos](../../../manuales/58-abuso-y-controles-internos.md).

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
| `pagos.mjs` | `crearPagos`: intención, autorización, captura, cancelación y reembolso; avisos repetidos, tempranos y viejos; incidentes y conciliación por referencia y tipo | Proveedor simulado; solo acepta avisos que pasaron por `webhook.mjs` |
| `migracion.mjs` | `planificar`, `crearMigrador` (simulacro, lotes, conciliación, activación y compensación), `crearTienda` y `revisarDatosMaestros` | Tienda en memoria; no mide un motor real |
| `trabajos.mjs` | `crearCola` (leases con ficha, reintentos con espera, muertos y monitor de atraso), `crearCupos` (retenciones que vencen y pasada acotada), `ejecutarPasada`, `hoyEn`, `inicioDelDia` y `nochesEntre` | Reloj inyectado; cola en memoria |
| `proveedor.mjs` | `declararProveedor`, `promover` y `crearCliente`: secreto por referencia y por ambiente, tiempo límite, reintentos acotados de lo transitorio, cortacircuito y estados con evidencia | Adaptador inyectado; ningún proveedor real |
| `salida.mjs` | Puertas con evidencia, aceptación por persona y escenario, decisión de salida que no supera su evidencia, acompañamiento, bitácora de incidentes y casos de soporte | Revisa estructura y evidencia; no reemplaza a quienes deciden |
| `concurrencia.mjs` | `crearAlmacenCompartido`, `retenerCupo` y `crearServidorDocumentos`: retención y escritura con una sola operación condicional, idempotentes por id o clave; `retenerLeyendoYEscribiendo` conserva el defecto para mostrarlo | Almacén simulado con pausas; no es un motor real |
| `webhook.mjs` | `crearVerificador` y `firmarAviso`: HMAC-SHA256 sobre el cuerpo crudo, comparación en tiempo constante, ventana de tiempo, `kid` y dos secretos durante la rotación | Secretos en memoria; la antirrepetición fina la hace pagos por `eventoId` |
| `claves.mjs` | `crearAnillo` (clave con versión, subclave por propósito con HKDF, rotación y retiro), `formaCanonica` y `huellaConClave` | Material en memoria; en producción vive en un servicio de claves |
| `cifrado-campos.mjs` | `cifrarCampo` y `descifrarCampo` con AES-256-GCM y ámbito, id, revisión y campo como datos asociados; `recifrar` tras rotar | No cifra la base entera ni gestiona respaldos |
| `notificaciones.mjs` | `declararTipos`, `crearPreferencias` y `crearBandeja`: canales según tipo y preferencias, lo transaccional no se apaga, reintento de lo transitorio, registro por intento y ninguna entrega doble | Canales inyectados; no envía correos ni SMS |
| `costo.mjs` | `declararPrecios`, `costoPorPlan`, `alertas`, `compararConMedicion` y `conDefecto`: costo por cliente frente a un tope, con cada precio marcado como supuesto o no | Precios didácticos; no lee la factura del proveedor |
| `contabilidad.mjs` | `crearLibroMayor` de partida doble: cada asiento cuadra en una moneda, se corrige con su espejo y `verificarIntegridad` encuentra una alteración directa; `asientosDePago` asienta captura y liquidación y concilia el corte | Plan de cuentas didáctico; no es asesoría contable ni fiscal |
| `importacion.mjs` | `analizarCsv`, `validarFilas`, `importar` y `exportarCsv`: comillas y saltos dentro de campos, BOM, Latin-1 rechazado, errores por línea, todo-o-nada con clave de lote, fórmulas neutralizadas y huella contra el truncado | Almacén en memoria; montos solo con coma decimal |
| `reposicion.mjs` | `registrarConteo` (el conteo genera un ajuste, nunca sobrescribe), `tasaDeMerma`, `puntoDePedido` con bootstrap y semilla, `sugerirPedido` y `tasaConPrevia` | Supone días independientes; intervalo por aproximación normal |
| `cola-justa.mjs` | `crearColaJusta`: turno por déficit entre inquilinos con peso y tope de atraso; un inquilino con mil trabajos no deja esperando al resto | Solo ordena; los leases siguen en `trabajos.mjs` |
| `flujos.mjs` | `declararFlujo`, `revisarCobertura` (saltar, repetir, concurrencia), `crearMaquina` con escritura condicional, `cotizar` con precio del servidor y `crearCupones` de un uso | Almacén en memoria |
| `doble-control.mjs` | `crearDobleControl` (dos personas distintas, rol, datos aprobados y vencimiento) y `crearSuplantacion` (motivo, caso, plazo, aviso y acciones negadas) | Roles en memoria; no es un proveedor de identidad |
| `auditoria.mjs` | `crearAuditoria` y `verificarAuditoria`: cadena con HMAC, numeración y ancla contra el corte de la cola | La clave vive aparte en producción |
| `url-saliente.mjs` | `crearGuardian` (https, puerto, sin credenciales, direcciones internas, IP fija y redirecciones revalidadas), `destinoDeRegreso`, `origenParaEnlaces` y `escaparPara` por contexto | Resolutor inyectado; no reemplaza un cortafuegos de salida |
| `riesgos.mjs` | `revisarGobierno`: riesgos con dueño y apetito, aceptación firmada, revisión vencida, proveedores críticos con plan de salida, canal de divulgación y brechas del perfil | Revisa estructura, no evalúa el riesgo |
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
| `PAYMENT_VERIFIER_REQUIRED` | Los pagos se crearon sin verificador de avisos |
| `PAYMENT_EVENT_UNVERIFIED` | Un aviso no pasó por el verificador |
| `WEBHOOK_HEADER_INVALID`, `WEBHOOK_KEY_UNKNOWN` | Cabecera sin kid, t o v1, o kid retirado |
| `WEBHOOK_TIMESTAMP_OUT_OF_WINDOW` | El aviso es más viejo o más nuevo que la ventana |
| `WEBHOOK_SIGNATURE_INVALID` | La firma no corresponde al cuerpo crudo |
| `WEBHOOK_BODY_INVALID` | El cuerpo firmado no es un objeto JSON |
| `CRYPTO_DECRYPT_FAILED` | Clave, contexto o integridad no coinciden |
| `CRYPTO_CONTEXT_REQUIRED`, `CRYPTO_KEY_PURPOSE`, `CRYPTO_KEY_WEAK`, `CRYPTO_KEY_IN_USE` | Falta contexto, propósito no declarado, clave corta o retiro de la vigente |
| `PAYMENT_EVENT_DUPLICATE` | El aviso ya se había aplicado |
| `PAYMENT_EVENT_EARLY` | El aviso llegó antes de tiempo y espera su turno |
| `PAYMENT_EVENT_STALE` | El aviso es viejo y no hace retroceder el pago |
| `PAYMENT_REFUND_EXCEEDS_CAPTURE` | El reembolso superaría lo capturado |
| `PAYMENT_CANCEL_AFTER_CAPTURE` | Se pidió cancelar un pago ya capturado |
| `MIGRATION_SOURCE_INVALID` | Un dato de origen impide planificar; se corrige en el origen |
| `MIGRATION_CONFIRMATION_REQUIRED` | Falta la confirmación exacta del plan |
| `MIGRATION_BATCH_OUT_OF_ORDER` | Se pidió un lote que no es el siguiente |
| `MIGRATION_PLAN_CHANGED` | El mismo run intentó seguir con otro plan |
| `MIGRATION_NOT_RECONCILED` | Se intentó activar una migración incompleta o con diferencias |
| `MASTER_DATA_INCOMPLETE` | Faltan datos maestros o tienen valores de relleno |
| `MIGRATION_COMPENSATED` | El run ya se revirtió; hay que planificar otro |
| `LEASE_LOST` | El trabajador perdió el lease: otro tomó el trabajo |
| `QUEUE_BACKLOG`, `QUEUE_LEASE_EXPIRED`, `QUEUE_DEAD_LETTER` | Alertas del monitor de atraso |
| `HOLD_NO_CAPACITY` | No hay cupo: se evitó una sobreventa |
| `HOLD_EXPIRED` | La retención venció antes de confirmar |
| `JOB_PASS_FAILED` | La pasada programada falló; no significa «sin trabajo» |
| `TIME_ZONE_REQUIRED`, `TIME_ZONE_INVALID` | Falta la zona horaria del negocio o no existe |
| `DATE_INVALID`, `DATE_RANGE_INVALID` | Fecha sin hora inválida o rango vacío |
| `PROVIDER_DIRECT_SECRET` | El contrato trae un secreto escrito en lugar de una referencia |
| `PROVIDER_SECRET_ENV_MISMATCH` | El secreto es de otro ambiente |
| `PROVIDER_NOT_CERTIFIED`, `PROVIDER_APPROVAL_REQUIRED` | Producción sin certificación o sin aprobación |
| `PROVIDER_SYNTHETIC_NOT_EVIDENCE` | Se presentó una prueba sintética como evidencia de sandbox o certificación |
| `PROVIDER_TIMEOUT` | El proveedor no respondió dentro del tiempo límite |
| `PROVIDER_CIRCUIT_OPEN` | El cortacircuito está abierto: no se llama al proveedor |
| `GATE_EVIDENCE_REQUIRED`, `GATE_SYNTHETIC_EVIDENCE` | La puerta no tiene la evidencia que su paso exige, o es sintética en producción |
| `DECISION_EXCEEDS_EVIDENCE` | Se propuso una decisión más alta que la que permite la evidencia |
| `DECISION_RESTRICTIONS_REQUIRED` | Salir con restricciones sin escribirlas |
| `INCIDENT_CLOSE_INCOMPLETE` | Cerrar un incidente sin causa, decisión o prueba |
| `SUPPORT_SECRET_REQUESTED` | Un caso de soporte trae una contraseña, un código o una tarjeta |
| `LEDGER_UNBALANCED`, `LEDGER_CURRENCY_MIXED`, `LEDGER_UNKNOWN_ACCOUNT` | El asiento no cuadra, mezcla monedas o usa una cuenta que no existe |
| `LEDGER_OUT_OF_BALANCE` | Un asiento guardado dejó de cuadrar: alguien lo alteró fuera del dominio |
| `IMPORT_FIELD_INVALID`, `IMPORT_BATCH_REJECTED`, `IMPORT_ENCODING_INVALID` | Una fila no pasa, el lote todo-o-nada se rechaza o el archivo no es UTF-8 |
| `EXPORT_TRUNCATED` | El archivo recibido no coincide con la huella de lo exportado |
| `COUNT_INVALID`, `ADJUSTMENT_REASON_REQUIRED` | Conteo físico inválido o ajuste sin motivo |
| `INSUFFICIENT_HISTORY`, `HORIZON_SHORTER_THAN_LEAD_TIME` | Poco historial para el punto de pedido, o un horizonte menor que el plazo |
| `QUEUE_SCOPE_REQUIRED`, `QUEUE_TENANT_BACKLOG_EXCEEDED` | Trabajo sin inquilino, o el inquilino superó su tope de atraso |
| `HOLD_ID_CONFLICT` | La misma retención llegó con otro contenido |
| `STALE_REVISION` | Otra persona cambió el registro: la escritura no se aplica |
| `NOTIFY_PREFERENCE_LOCKED` | Se intentó apagar un aviso transaccional |
| `NOTIFY_SECRET_IN_PAYLOAD` | El aviso traía una contraseña, un token o una tarjeta |
| `NOTIFY_KEY_CONFLICT` | La misma clave de aviso llegó con otro contenido |
| `COST_PRICE_UNSOURCED` | Un precio sin fuente, fecha o sin decir si es supuesto |
| `COST_OVER_CAP` | El costo por cliente de un plan supera su tope |
| `FLOW_STEP_SKIPPED`, `FLOW_STEP_REPEATED`, `FLOW_KEY_REQUIRED` | Paso fuera de orden, paso ya hecho con otra clave o sin clave de idempotencia |
| `FLOW_QUANTITY_INVALID`, `FLOW_PRODUCT_UNKNOWN` | Cantidad inválida o producto inexistente al cotizar |
| `COUPON_ALREADY_USED`, `COUPON_EXHAUSTED` | La persona ya usó el cupón o no quedan usos |
| `DUAL_SAME_PERSON`, `DUAL_ALREADY_APPROVED`, `DUAL_ROLE_REQUIRED` | Aprobación propia, repetida o sin rol |
| `DUAL_NOT_APPROVED`, `DUAL_DATA_CHANGED`, `DUAL_EXPIRED`, `DUAL_REASON_REQUIRED` | Faltan aprobaciones, los datos no son los aprobados, venció o no tiene motivo |
| `IMPERSONATION_REASON_REQUIRED`, `IMPERSONATION_TOO_LONG`, `IMPERSONATION_EXPIRED`, `IMPERSONATION_ACTION_FORBIDDEN` | Suplantación sin motivo, demasiado larga, vencida o con una acción sensible |
| `AUDIT_KEY_WEAK`, `AUDIT_ENTRY_INCOMPLETE` | Clave de auditoría corta o entrada sin quién, qué o sobre qué |
| `URL_SCHEME_FORBIDDEN`, `URL_PORT_FORBIDDEN`, `URL_CREDENTIALS_FORBIDDEN`, `URL_INTERNAL_ADDRESS`, `URL_TOO_MANY_REDIRECTS` | La URL saliente no pasa el guardián |
| `HOST_NOT_ALLOWED`, `ESCAPE_CONTEXT_UNKNOWN` | Host no permitido o contexto de escape no previsto |
| `RISK_INCOMPLETE` | Riesgo sin dueño, apetito, tratamiento o revisión |
| `RECON_*` | Diferencia al conciliar: con el corte del proveedor o con el plan de migración |
