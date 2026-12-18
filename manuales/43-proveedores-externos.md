# Proveedores externos: integrar pagos, mensajes o mapas sin depender de la suerte

Casi todo sistema termina hablando con otro: una pasarela de pagos, un servicio de
mensajería, un proveedor de mapas. Cada integración nueva trae los mismos riesgos: la clave
escrita donde no debe, la de pruebas en producción, llamadas que se cuelgan, reintentos que
empeoran una caída y la frase «ya está probado» cuando solo se probó un simulador. Esta
guía enseña a declarar un contrato por proveedor y a usar un cliente que lo cumpla.

Responsable: Billy Jak Cordero Porras. Versión local: 0.1.0, propuesta independiente.
Contrato: [ENG-018](../specification/phase-38/REQUISITOS.md). Taller:
[`negocio-c11`](../replication/examples/negocio-c11/README.md). Esta guía no amplía Core 1.0.

## Abrir y probar

Desde la raíz de COBRIA, con Node.js 22.13 o superior y sin paquetes externos:

```sh
npm test --prefix replication/examples/negocio-c11
npm start --prefix replication/examples/negocio-c11
```

La sección `proveedor` del recorrido declara una pasarela simulada, rechaza un secreto
escrito en el contrato y abre el cortacircuito. No hay red ni proveedor real.

## 1. Un contrato por proveedor

`declararProveedor` recibe lo que la integración promete y lo valida:

```js
declararProveedor({
  dominio: 'pagos', proveedor: 'pasarela-demo', ambiente: 'staging', estado: 'sandbox',
  secreto: { referencia: 'secretos/pagos/staging/clave-api' },
  timeoutMs: 2000,
  reintentos: { max: 1, esperaBaseMs: 100 },
  cortacircuito: { umbralFallos: 2, enfriamientoMs: 60000 },
})
```

Cada campo responde una pregunta que, sin contrato, nadie se hace hasta el primer
incidente: dónde corre, con qué clave, cuánto se espera, cuántas veces se reintenta y qué
pasa si el proveedor se cae.

## 2. El secreto por referencia

El contrato guarda dónde está el secreto, nunca su valor. Un contrato con `apiKey`,
`token`, `password` o `secreto.valor` escritos falla con `PROVIDER_DIRECT_SECRET`. El
cliente pide el valor con `resolverSecreto(referencia)` en el momento de llamar, y no lo
guarda en ningún registro.

La referencia incluye el ambiente: `secretos/pagos/staging/clave-api`. Un secreto de
producción en un proveedor de staging, o al revés, falla con
`PROVIDER_SECRET_ENV_MISMATCH`. Cobrar de verdad desde un ambiente de pruebas es uno de los
errores más caros.

## 3. Tiempo límite

Sin tiempo límite, una llamada al proveedor puede quedarse esperando para siempre, y con
ella la persona que está pagando. El cliente corta la llamada a los `timeoutMs` con
`PROVIDER_TIMEOUT`. Un tiempo límite es una decisión: corto deja sin respuesta a un
proveedor lento pero sano, y largo hace esperar a todos cuando está caído.

## 4. Reintentar solo lo que puede salir bien

No todos los errores se reintentan:

| Error | ¿Se reintenta? | Por qué |
|---|---|---|
| El proveedor no respondió o devolvió 503 | Sí, con espera | Puede ser momentáneo |
| La tarjeta fue rechazada | No | Volver a intentar da el mismo rechazo |
| Los datos están mal | No | Hay que corregirlos |

El adaptador marca los errores momentáneos con `transitorio: true`. El cliente los
reintenta hasta `reintentos.max` veces, esperando cada vez el doble (100 ms, 200 ms). Un
máximo es obligatorio: más de 5 falla con `PROVIDER_RETRY_UNBOUNDED`.

## 5. La misma clave en cada reintento

Si el proveedor sí cobró pero la respuesta se perdió, un reintento sin cuidado cobra dos
veces. Por eso cada llamada lleva una `claveIdempotente` (por ejemplo `p-1:captura`), y el
cliente la repite igual en todos los reintentos: el proveedor reconoce la operación y no la
duplica. Una llamada sin clave falla con `PROVIDER_IDEMPOTENCY_KEY_REQUIRED`.

## 6. El cortacircuito

Cuando el proveedor está caído, cada llamada espera el tiempo límite y falla. Con muchos
usuarios, el sistema entero se vuelve lento por algo que no puede arreglar. El cortacircuito
funciona como el de una casa:

```text
cerrado ──(N fallos)──▶ abierto ──(enfriamiento)──▶ semiabierto
   ▲                       ▲                          │
   └──────(prueba bien)────┼──────────────────────────┤
                           └──────(prueba mal)────────┘
```

- **Cerrado:** las llamadas pasan.
- **Abierto:** las llamadas fallan al instante con `PROVIDER_CIRCUIT_OPEN`, sin tocar al
  proveedor. La pantalla puede ofrecer otra forma de pago en lugar de hacer esperar.
- **Semiabierto:** pasado el enfriamiento, se permite una llamada de prueba. Si sale bien,
  el circuito se cierra; si falla, vuelve a abrirse.

## 7. Sintético, sandbox, certificado, producción

«Ya lo probamos» puede significar cosas muy distintas:

| Estado | Qué demuestra | Evidencia para llegar |
|---|---|---|
| sintético | El código funciona contra un simulador propio | — |
| sandbox | Funciona contra el ambiente de pruebas del proveedor | `prueba-en-sandbox` |
| certificado | El proveedor revisó y aprobó la integración | `certificacion-del-proveedor` |
| producción | Se aprobó su uso con dinero o datos reales | `aprobacion-de-salida` |

`promover` avanza un paso a la vez (`PROVIDER_STATE_SKIP` si se salta uno) y exige la
evidencia del paso, con referencia y fecha. Una prueba sintética nunca cuenta como sandbox
ni como certificación: falla con `PROVIDER_SYNTHETIC_NOT_EVIDENCE`. Todo el taller está en
estado sintético, y lo dice.

## 8. Producción exige certificación y aprobación

Un contrato en ambiente `produccion` con estado sintético o sandbox falla con
`PROVIDER_NOT_CERTIFIED`. Aun certificado, necesita una aprobación con referencia y fecha
(`PROVIDER_APPROVAL_REQUIRED`): alguien con autoridad decidió encenderlo.

## 9. Un registro sin secretos

El cliente registra cada llamada: operación, clave idempotente, resultado e intentos. No
registra el secreto ni los datos enviados. Ese registro sirve para investigar un incidente
sin convertirse en una fuga.

## Caso adverso y recuperación

En el recorrido, el proveedor responde 503 dos veces seguidas. El circuito se abre y la
llamada siguiente falla con `PROVIDER_CIRCUIT_OPEN` sin llegar al proveedor (`intentos: 0`
en el registro). La recuperación no exige intervenir: pasado el enfriamiento, una prueba
exitosa cierra el circuito. Lo que sí exige una persona es la alerta: un circuito abierto
debe avisar a operaciones.

## Alternativa y costo

Una biblioteca de resiliencia o una malla de servicios ofrece tiempo límite, reintentos y
cortacircuito ya hechos; el contrato sigue siendo necesario para los secretos y los estados.
En un sistema con varias instancias, el cortacircuito necesita un estado compartido; el del
taller vive en memoria.

Lo obligatorio cuesta: un gestor de secretos con referencias por ambiente, un contrato por
proveedor y la evidencia de cada paso de estado.

## Tu ejercicio

Una reserva quiere enviar por mensajería la confirmación de cada visita guiada. Escriba el
contrato del proveedor de mensajes para staging: referencia del secreto, tiempo límite,
reintentos, cortacircuito y estado. Diga qué errores reintenta, qué clave idempotente usa y
qué evidencia necesita para usarlo en producción.

## Solución explicada

La referencia es `secretos/mensajes/staging/clave-api`. Un tiempo límite de unos 3 s basta
para un mensaje que no bloquea a la persona; se reintentan como máximo 2 veces los errores
de red y los 5xx, nunca un número inválido. La clave idempotente es
`confirmacion:<reserva>`, así un reintento no envía dos mensajes. El circuito se abre tras
pocos fallos y la confirmación queda en la cola de trabajos (manual 44) para enviarse
después. El estado empieza en sintético; para producción necesita la prueba en el sandbox
del proveedor, su certificación si la exige y la aprobación de salida.

## Límites

El adaptador es inyectado y no hay red: el taller no prueba un proveedor real, su sandbox ni
su certificación, que son evidencia externa pendiente en la fase 38. El cortacircuito vive
en memoria. La verificación de avisos entrantes (webhooks) está en el
[manual 16](16-security.md).
