# Criptografía aplicada: firmar, cifrar y rotar sin inventar nada

Nadie debería escribir su propio algoritmo de cifrado, y casi nadie lo hace. Los errores
reales están en cómo se usan las piezas: verificar la firma de un aviso después de leerlo,
cifrar un teléfono que después se puede copiar a otro cliente, usar una clave para todo o
confiar en un SHA-256 que el atacante recalcula. Esta guía recorre cuatro usos comunes con
`node:crypto`.

Responsable: Billy Jak Cordero Porras. Versión local: 0.1.0, propuesta independiente.
Contrato: [ENG-030](../specification/phase-40/REQUISITOS.md). Taller:
[`negocio-c11`](../replication/examples/negocio-c11/README.md), módulos `webhook.mjs`,
`claves.mjs` y `cifrado-campos.mjs`. Continúa el [manual 16](16-security.md) y el
[manual 41](41-dinero-y-pagos.md). Esta guía no amplía Core 1.0.

## Abrir y probar

```sh
node --test replication/examples/negocio-c11/test/webhook.test.mjs replication/examples/negocio-c11/test/cifrado-campos.test.mjs
npm start --prefix replication/examples/negocio-c11
make verificar-fase-40
```

## 1. Un aviso firmado se verifica antes de leerlo

El proveedor de pagos avisa «pago capturado» con una petición HTTP. Cualquiera puede enviar
esa petición, así que el proveedor la firma con un secreto compartido: HMAC-SHA256 sobre la
marca de tiempo y el cuerpo. `crearVerificador().verificar(cuerpoCrudo, cabecera)` hace, en
este orden:

1. Lee de la cabecera `kid`, `t` y `v1`.
2. Busca el secreto de ese `kid`. Uno desconocido o retirado da `WEBHOOK_KEY_UNKNOWN`.
3. Comprueba que `t` esté a menos de 300 segundos del reloj. Si no, da
   `WEBHOOK_TIMESTAMP_OUT_OF_WINDOW`; así un aviso grabado no sirve mañana.
4. Calcula el HMAC sobre los **bytes recibidos** y lo compara en tiempo constante. Si no
   coincide, da `WEBHOOK_SIGNATURE_INVALID`.
5. Solo entonces interpreta el JSON.

La prueba lo demuestra: con una firma alterada y un cuerpo que ni siquiera es JSON, el error
es de firma, no de JSON. Y hay una trampa común: si el servidor primero interpreta el JSON y
después lo vuelve a serializar para verificar, los espacios y el orden cambian y la firma
legítima deja de coincidir. Se verifica sobre el cuerpo crudo.

`pagos.mjs` ya no acepta avisos sin verificar. `crearPagos` exige un verificador,
`recibirAviso` verifica y aplica, y `registrarEvento` rechaza con
`PAYMENT_EVENT_UNVERIFIED` cualquier objeto que no haya salido del verificador.

**Rotar el secreto.** Se agrega `k-2` mientras `k-1` sigue vigente. El proveedor empieza a
firmar con `k-2`, y cuando ya no llegan avisos con `k-1`, se retira. Así no se pierde
ningún aviso.

## 2. Cifrar un campo atado a su contexto

El teléfono de un cliente se guarda con AES-256-GCM, que cifra y autentica: si alguien
cambia un byte, descifrar falla en lugar de devolver basura. Dos detalles hacen la
diferencia:

- **IV aleatorio en cada cifrado.** El mismo teléfono cifrado dos veces da dos sobres
  distintos. Repetir un IV con la misma clave rompe GCM.
- **Datos asociados.** El ámbito, el id, la revisión y el campo no se cifran, pero quedan
  atados al sobre. Si alguien copia el teléfono cifrado del cliente 7 al cliente 8, o al
  campo correo, o a otra reserva, descifrar falla con `CRYPTO_DECRYPT_FAILED`.

El error es uno solo y no dice si falló la clave, el contexto o la integridad: dar la
causa ayuda a quien ataca.

## 3. Claves con versión y propósito

`crearAnillo` guarda claves maestras con su `kid`. De cada una deriva con HKDF una subclave
por propósito: `campos` para cifrar y `huellas` para firmar. Así, una huella nunca usa la
misma clave que un cifrado, y un propósito no declarado da `CRYPTO_KEY_PURPOSE`. Una clave
de menos de 32 bytes se rechaza.

**Rotar.** `rotar('k-2')` hace vigente la nueva clave; lo cifrado con `k-1` se sigue
leyendo. `necesitaRecifrar` encuentra lo viejo y `recifrar` lo pasa a `k-2`.

**Retirar es borrar.** Al retirar `k-1`, su material desaparece y todo lo que no se recifró
queda ilegible, también en los respaldos. Eso es el **borrado criptográfico**: para olvidar
los datos de una persona en todos los respaldos basta con destruir la clave que los cifra.
Por la misma razón, retirar una clave sin recifrar antes es perder datos.

## 4. Una huella que el atacante no puede recalcular

El modelo de amenazas de COBRIA (T-05, proyección manipulada) protegía las proyecciones con
una huella SHA-256. Quien puede reescribir la proyección también puede recalcular su
SHA-256, así que esa huella detecta errores, pero no ataques. `huellaConClave` usa HMAC con
una subclave de `huellas` sobre la **forma canónica** del dato (claves ordenadas, sin
espacios), de modo que el mismo dato da siempre los mismos bytes. Sin la clave, el atacante
no puede producir una huella que verifique. T-05 se corrigió en el modelo de amenazas.

## 5. Aleatoriedad

Todo valor que no debe adivinarse (identificadores de sesión, tokens de restablecimiento,
IV, claves) sale de `randomBytes`. `Math.random` y el generador con semilla del taller
`datos-c12` sirven para simular, nunca para seguridad.

## Caso adverso y recuperación

Un empleado copió el secreto del webhook a un canal de chat. Primero se agrega un secreto
nuevo y se pide al proveedor que firme con él. Mientras tanto se revisa la bitácora de
avisos recibidos desde la fuga y se concilia con el corte del proveedor (manual 41). Cuando
ya no llegan avisos con el secreto viejo, se retira. Para cerrar, se agrega un detector de
secretos en los mensajes y el secreto pasa a vivir solo en el servicio de secretos.

## Tu ejercicio

Un equipo cifra los números de cédula con AES-GCM usando un IV fijo de ceros «para poder
buscar por cédula», sin datos asociados y con la misma clave que firma sus tokens. ¿Qué
falla?

## Solución explicada

Fallan tres cosas.

- **IV fijo.** Con la misma clave, GCM pierde la confidencialidad y la autenticación. Para
  buscar se guarda aparte un HMAC de la cédula con una subclave propia, no un cifrado
  determinista improvisado.
- **Sin datos asociados.** Un valor cifrado se puede mover de un registro a otro: se atan
  el ámbito, el id, la revisión y el campo.
- **Una clave para dos propósitos.** Una fuga compromete las dos cosas y no se pueden rotar
  por separado: se deriva una subclave por propósito.

## Límites

Las claves viven en memoria; en producción viven en un servicio de claves con acceso
auditado. El taller no cifra la base entera ni gestiona respaldos. La antirrepetición fina
de los avisos depende del `eventoId` en pagos. Nada de esto reemplaza una revisión
criptográfica externa.
