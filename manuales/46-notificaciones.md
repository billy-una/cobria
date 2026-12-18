# Notificaciones: avisar una vez, por el canal correcto y con constancia

Un aviso parece la parte fácil de un sistema. Los problemas aparecen en operación. El
aviso de pago llega dos veces. El de una salida nueva llega por SMS a quien lo había
apagado. El de un cambio de contraseña no llega y nadie sabe si se intentó. Esta guía
enseña a pasar cada aviso por una bandeja que decide los canales, registra cada intento y
no entrega dos veces.

Responsable: Billy Jak Cordero Porras. Versión local: 0.1.0, propuesta independiente.
Contrato: [ENG-021](../specification/phase-38/REQUISITOS.md). Taller:
[`negocio-c11`](../replication/examples/negocio-c11/README.md). Esta guía no amplía Core 1.0.

## Abrir y probar

```sh
npm test --prefix replication/examples/negocio-c11
npm start --prefix replication/examples/negocio-c11
```

La sección `notificaciones` del recorrido encola dos veces el mismo aviso de pago y muestra
que sale un solo correo.

## 1. Tipos y canales

Cada aviso tiene un tipo declarado en un catálogo con sus canales: `app` (el centro de
notificaciones dentro del sistema), `correo` y `sms`. Un tipo es **transaccional** cuando
la persona necesita saberlo aunque no quiera más mensajes. Son transaccionales la
confirmación de un pago, el cambio de contraseña o el acceso desde un dispositivo nuevo.
Los demás, como una salida guiada nueva o una promoción, son informativos.

## 2. Preferencias

La persona elige por tipo y por canal. `crearPreferencias` no deja apagar un tipo
transaccional: la operación falla con `NOTIFY_PREFERENCE_LOCKED`, y la pantalla debe explicar por qué.
Un canal apagado o sin contacto no desaparece en silencio: el registro lo muestra como
`suprimida`, con el motivo `preferencia` o `sin-contacto`.

## 3. La bandeja y la clave de idempotencia

El sistema nunca llama al proveedor de correo desde el caso de uso. Encola un aviso con una
clave estable, por ejemplo `pago-77`, y una pasada lo entrega. Si el evento de pago se
procesa dos veces, el segundo encolado devuelve `repetido`. Una clave repetida con otro
contenido falla con `NOTIFY_KEY_CONFLICT`. Al proveedor le llega la clave por canal
(`pago-77:correo`) para que también pueda descartar un reenvío.

## 4. Intentos y resultados

Cada intento queda registrado con fecha, canal y resultado. El adaptador del canal decide
qué clase de fallo es:

- **Transitorio** (tiempo agotado, 429): se reintenta con espera creciente hasta un tope y
  después queda `agotada`.
- **Permanente** (dirección inexistente, número dado de baja): se detiene y queda `fallida`.

`sinEntregar()` lista los avisos que nadie recibió por ningún canal. Es la cola que revisa
operación, distinta de los avisos suprimidos a propósito.

## 5. Lo que un aviso nunca lleva

Un correo o un SMS se reenvían, se ven en la pantalla bloqueada y quedan en buzones ajenos.
Un aviso con `contrasena`, `token`, `pin` o `tarjeta` falla con `NOTIFY_SECRET_IN_PAYLOAD`.
El registro de auditoría guarda canales e intentos, pero no copia el contenido.

## 6. Correo que llega

El correo de un dominio sin autenticar termina como correo no deseado. Antes de salir a
producción hay que publicar en el DNS los registros SPF, DKIM y DMARC del dominio que envía.
También hay que separar el envío transaccional del promocional y atender los rebotes: una
dirección que rebota de forma permanente no se vuelve a intentar.

## Caso adverso y recuperación

El proveedor de correo responde «tiempo agotado» dos veces. La bandeja reintenta a los 60 y a
los 120 segundos y entrega al tercer intento; el registro muestra los tres. Si la dirección
no existe, el aviso queda en `sinEntregar()`. Soporte pide a la persona que corrija su correo,
sin pedirle nunca la contraseña (manual 45).

## Tu ejercicio

Una visitante apagó los SMS de «salida nueva» y no tiene correo registrado. ¿Qué queda en el
registro cuando se anuncia una salida? ¿Y si el aviso fuera la confirmación de su pago?

## Solución explicada

El SMS queda suprimido por preferencia y el correo, suprimido por falta de contacto. Si
`app` está en los canales del tipo, el aviso llega al centro de notificaciones. La
confirmación del pago es transaccional: el SMS no se puede apagar, así que se intenta.
Si no tiene teléfono ni correo, solo queda el centro de notificaciones, y conviene pedirle
un contacto al pagar.

## Límites

Los canales del taller son simulados. No prueban la entrega real, los rebotes de un
proveedor, la autenticación del dominio ni el horario silencioso por zona horaria de la
persona.
