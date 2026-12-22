# Requisitos de la fase 40

Estos contratos continúan ENG-001 a ENG-022 de las fases
[19](../phase-19/REQUISITOS-ENGINEERING.md), [37](../phase-37/REQUISITOS.md) y
[38](../phase-38/REQUISITOS.md) y no amplían COBRIA Core 1.0. Un equipo adopta solo los que
correspondan a sus riesgos.

| ID | Área | Estado | Obligación |
|---|---|---|---|
| ENG-028 | datos | implementado | Ver abajo. |
| ENG-029 | seguridad | implementado | Ver abajo. |
| ENG-030 | seguridad | propuesto | Criptografía aplicada. |
| ENG-031 | seguridad | propuesto | Abuso y controles internos. |
| ENG-032 | operación | propuesto | Caché HTTP y plazos. |
| ENG-033 | experiencia | propuesto | Probar con personas. |
| ENG-034 | analítica | propuesto | Búsqueda evaluada. |
| ENG-035 | analítica | propuesto | Modelos de lenguaje en el producto. |
| ENG-036 | decisión | propuesto | Decidir y asignar. |

ENG-028 y ENG-029 se desarrollan abajo; los demás, cuando se implementen.

## ENG-028 — Escrituras simultáneas

**Problema.** Con una instancia en memoria, comprobar y escribir ocurren sin interrupción.
Con dos instancias y un almacén compartido, entre la lectura y la escritura pasa tiempo: las
dos leen «queda un cupo» y se venden dos plazas; dos personas guardan la misma revisión y la
última pisa a la primera sin aviso. Una guía que trabajó sin conexión reenvía su cambio
sobre un registro que otra persona ya modificó.

**Obligación.**

1. Una regla de revisión o de capacidad **DEBE** comprobarse y escribirse en una sola
   operación condicional del almacén (escribir si la revisión coincide, descontar si
   alcanza). Leer y después escribir es un defecto.
2. Cada adaptador de almacenamiento **DEBE** pasar una prueba de conformidad con dos
   escrituras simultáneas de la misma revisión: una gana y la otra recibe
   `STALE_REVISION`. Un conflicto del motor (clave duplicada, 409) se informa como
   `STALE_REVISION`, nunca como fallo del proveedor.
3. Una retención de capacidad **DEBE** ser idempotente por su id: repetirla, incluso a la
   vez, no descuenta dos veces.
4. Una operación sin conexión **DEBE** encolarse con su revisión base y su clave
   idempotente. Al reconectar, un `STALE_REVISION` pasa a una lista de conflictos para que
   la persona decida; no se reintenta a ciegas ni se descarta en silencio. Un reenvío de un
   cambio ya aplicado devuelve el mismo resultado y no es un conflicto.

**Aceptación observable.** Con un cupo y dos instancias que leen y después escriben, las
dos retenciones tienen éxito: es la sobreventa que el contrato prohíbe. Con la operación
condicional, una gana y la otra falla con `HOLD_NO_CAPACITY`; diez retenciones sobre cinco
cupos dejan exactamente cinco. La misma retención enviada dos veces a la vez descuenta una
sola. Un cambio sin conexión sobre la revisión 1, cuando el registro ya va en la 2, falla
con `STALE_REVISION` y queda en `conflicts`. En los adaptadores de MongoDB y CouchDB, dos
escrituras simultáneas dan una sola aceptada y un `STALE_REVISION`.

**Prueba.** `replication/examples/negocio-c11/test/concurrencia.test.mjs`,
`replication/examples/ecosistema-app/test/concurrencia-adaptadores.test.mjs` y
`replication/examples/engineering-lab/test/engineering.test.mjs`.

**Responsable.** Quien diseña el almacenamiento y quien escribe cada adaptador.

**Costo.** Un índice único o una condición por escritura, una prueba de conformidad por
adaptador, guardar las claves idempotentes y una pantalla para resolver conflictos.

**Límite.** El almacén del taller es simulado con pausas: muestra la carrera, pero no prueba
el aislamiento de un motor real. La prueba de los adaptadores usa dobles fieles, no un
MongoDB ni un CouchDB en ejecución.

**Retiro.** No se retira mientras haya más de un escritor posible sobre el mismo dato.

## ENG-029 — Identidad y sesiones

**Problema.** Una contraseña guardada con un hash rápido se rompe en horas si la tabla se
filtra. Un login que dice «ese correo no existe» entrega la lista de clientes. Sin límite de
intentos, cualquiera prueba contraseñas sin fin. Un enlace de restablecimiento que no vence
sirve a quien lea un correo viejo. Una sesión que no rota al entrar se puede fijar de
antemano, y una que solo se borra en el navegador sigue viva para quien copió la cookie.

**Obligación.**

1. Una contraseña **DEBE** guardarse con una función de derivación lenta (scrypt, argon2id
   o bcrypt), sal por usuario y parámetros versionados. Al subir la versión, la contraseña
   se vuelve a derivar en el siguiente ingreso correcto. La comparación es en tiempo
   constante.
2. El login **DEBE** responder el mismo error, con el mismo mensaje y el mismo trabajo,
   exista o no la cuenta, y limitar los intentos por cuenta contándolos también para
   correos sin cuenta.
3. El restablecimiento **DEBE** responder lo mismo exista o no la cuenta y usar un token
   aleatorio de un uso, con vencimiento, guardado como huella. Al usarlo se cierran las
   sesiones de la cuenta.
4. La sesión del navegador **DEBE** usar una cookie `HttpOnly`, `Secure` y `SameSite`, con
   identificador aleatorio que rota al entrar. Vence por inactividad y por duración
   máxima, y salir la revoca en el servidor.
5. Toda petición que cambia estado **DEBE** traer el token CSRF de su sesión y venir del
   origen propio. Una petición GET no cambia estado.
6. Se **DEBE** declarar cuándo se delega en un proveedor de identidad (OIDC): varias
   aplicaciones, cuentas de terceros, MFA o auditoría externa.

**Aceptación observable.** La tabla de cuentas no contiene la contraseña, y la misma
contraseña con otra sal da otra huella. El ingreso fallido con y sin cuenta da el mismo
código y mensaje. Tras cinco fallos, el correo queda bloqueado 15 minutos, tenga cuenta o
no. Entrar con una sesión anterior la revoca y entrega otro identificador. Una cuenta con
parámetros de la versión 1 queda en la versión 2 después de entrar. Un POST sin token o
desde otro origen falla con `ID_CSRF_REJECTED`. Después de salir, la sesión falla con
`ID_SESSION_INVALID`; después de 30 minutos sin uso, con `ID_SESSION_EXPIRED`. Un token de
restablecimiento falla al segundo uso y después de vencer, y su uso cierra las sesiones
abiertas.

**Prueba.** `replication/examples/escala-c10/test/identidad.test.mjs`.

**Responsable.** Quien diseña la autenticación de la aplicación.

**Costo.** Tiempo de derivación en cada ingreso (decenas de milisegundos por diseño), un
almacén de sesiones y de intentos compartido entre instancias, envío de correo y una
decisión escrita sobre el proveedor de identidad.

**Límite.** El taller vive en memoria y en un proceso. No implementa MFA, OIDC, envío real
de correo ni recuperación sin acceso al correo, y sus parámetros de scrypt son de ejemplo.

**Retiro.** Las obligaciones 1 a 3 se trasladan al proveedor cuando la aplicación delega
la identidad en OIDC. Las 4 y 5 siguen siendo de la aplicación.
