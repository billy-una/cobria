# Identidad y sesiones: entrar, quedarse y salir sin regalar la cuenta

Casi todas las aplicaciones tienen un formulario de correo y contraseña, y casi todas lo
hacen mal en algún punto. Guardan la contraseña con un hash rápido, avisan «ese correo no
existe», dejan probar contraseñas sin límite, envían enlaces de restablecimiento que sirven
para siempre o, al salir, borran la cookie pero la sesión sigue viva en el servidor. Esta
guía recorre cada punto con un servicio pequeño que hace lo correcto.

Responsable: Billy Jak Cordero Porras. Versión local: 0.1.0, propuesta independiente.
Contrato: [ENG-029](../specification/phase-40/REQUISITOS.md). Taller:
[`escala-c10`](../replication/examples/escala-c10/README.md), módulo `identidad.mjs`. Esta
guía no amplía Core 1.0 y continúa el [manual 30](30-api-ux-seguridad-y-privacidad.md), que
declara la identidad del taller C5 como sesión de demostración.

## Abrir y probar

```sh
node --test replication/examples/escala-c10/test/identidad.test.mjs
make verificar-fase-40
```

## 1. Guardar la contraseña

Una contraseña nunca se guarda en claro ni con un hash rápido como SHA-256. Si alguien roba
la tabla, un hash rápido le permite probar miles de millones de contraseñas por segundo. Se
usa una **función de derivación lenta** (el taller usa scrypt de `node:crypto`; argon2id y
bcrypt son alternativas comunes) con tres reglas:

- **Sal por usuario.** Dos personas con la misma contraseña quedan con huellas distintas.
- **Parámetros versionados.** `guardarContrasena` registra la versión con la huella. Cuando
  se sube el costo, la versión 1 sigue funcionando y la contraseña se vuelve a derivar con
  la versión vigente en el siguiente ingreso correcto, sin pedir nada a la persona.
- **Comparación en tiempo constante.** `timingSafeEqual` tarda lo mismo acierte en el
  primer byte o en el último.

El largo mínimo es de 12 caracteres y se mide en caracteres, no en bytes.

## 2. Entrar sin revelar quién tiene cuenta

`entrar` responde `ID_LOGIN_FAILED` con el mismo mensaje exista o no la cuenta. Si no
existe, igual deriva contra una huella señuelo para que la respuesta tarde lo mismo. Decir
«ese correo no está registrado» le da a un atacante la lista de clientes.

El límite de intentos (5 en 15 minutos) se cuenta **por correo**, exista o no la cuenta;
contarlo solo en las cuentas reales también delataría cuáles existen. Al superar el límite,
la respuesta es `ID_LOGIN_LOCKED` con el tiempo de espera. El límite por cuenta frena a
quien prueba muchas contraseñas contra una persona. Contra quien prueba una contraseña común
en muchas cuentas hace falta además el límite por origen del
[manual 36](36-capacidad-y-escala.md).

## 3. La sesión del navegador

Al entrar se crea una sesión en el servidor con un identificador aleatorio de 32 bytes y un
token CSRF propio. La cookie lleva:

| Atributo | Qué evita |
|---|---|
| `__Host-` en el nombre | Que un subdominio la reemplace; exige `Secure`, `Path=/` y no tener `Domain` |
| `HttpOnly` | Que un script inyectado la lea |
| `Secure` | Que viaje sin cifrar |
| `SameSite=Lax` | Que otro sitio la mande en un formulario POST |

**Rotar al entrar.** Si la persona ya tenía una sesión anónima, `entrar` la revoca y emite
un identificador nuevo. Sin rotación, un atacante que fijó el identificador antes del
ingreso hereda la sesión autenticada (fijación de sesión).

**Vencer.** La sesión vence a los 30 minutos sin uso y a las 12 horas en total.

**Salir revoca en el servidor.** Borrar la cookie no basta: si alguien la copió, la sesión
seguiría viva. `salir` la marca revocada y cualquier uso posterior falla.

## 4. CSRF

Un sitio malicioso puede hacer que el navegador de la persona envíe un formulario a su
aplicación, con su cookie. `SameSite` ayuda, pero no protege en navegadores viejos ni en
peticiones del mismo sitio. `comprobarCsrf` exige en cada petición que cambia algo:

- que el origen sea el propio, cuando el navegador lo envía;
- el token de la sesión, comparado en tiempo constante. El servidor lo pone en un campo
  oculto del formulario y lo compara con el de la sesión.

GET, HEAD y OPTIONS no cambian nada y no lo necesitan. Por eso un GET nunca debe cambiar
nada.

## 5. Restablecer la contraseña

`pedirRestablecimiento` responde siempre lo mismo: «Si el correo tiene una cuenta, le
enviamos un enlace». Con cuenta, el token va al buzón (el correo) y el servidor guarda solo
su huella SHA-256, de modo que una fuga de la tabla no permite usarlo. El token sirve **una
vez** y vence en 30 minutos. Al cambiar la contraseña se cierran todas las sesiones de la
cuenta y se borran los intentos fallidos.

## 6. Cuándo no hacerlo uno mismo

El módulo enseña las piezas. Un producto con varias aplicaciones, inicio con cuentas de
terceros, verificación en dos pasos (MFA) o requisitos de auditoría delega en un
**proveedor de identidad OIDC** y declara esa decisión, con el proveedor, los flujos
permitidos y qué pasa si el proveedor cae. Delegar no quita trabajo: la sesión propia, el
CSRF y la revocación siguen siendo de la aplicación.

## 7. Segundo factor con códigos de un solo uso

Los códigos de seis dígitos de una aplicación de autenticación (TOTP, RFC 6238) salen de un
secreto compartido y de la hora, en pasos de 30 segundos. Si se implementan:

- el secreto se guarda cifrado con su contexto ([manual 57](57-criptografia-aplicada.md));
- se acepta como mucho un paso de desfase y nunca el mismo código dos veces;
- los intentos tienen límite, como la contraseña;
- los códigos de recuperación se guardan como huellas y sirven una vez.

La sección anterior aplica también aquí: una biblioteca probada es mejor que una propia.

Esta sección viene de la fase 40 (H25): no tiene contrato ni taller.

## Caso adverso y recuperación

La tabla de cuentas se filtra. Con scrypt y sal por usuario, cada contraseña hay que
atacarla por separado y con costo alto. Primero se revocan todas las sesiones. Después se
fuerza el restablecimiento de todas las cuentas y se avisa a las personas (manual 46). Si
los parámetros eran viejos, se sube la versión. Para cerrar, se busca la causa de la fuga,
que casi nunca está en el formulario de ingreso.

## Tu ejercicio

Un formulario de restablecimiento responde «Le enviamos el enlace» o «Ese correo no existe».
El enlace lleva el identificador de la cuenta y la fecha, y la base guarda el token tal
cual, sin vencimiento. ¿Cuántos problemas hay?

## Solución explicada

Hay cuatro. Los dos mensajes distintos revelan quién tiene cuenta: se responde lo mismo
siempre. Un enlace hecho con el identificador y la fecha se puede adivinar: el token viene
de un generador criptográfico, como `randomBytes`. Guardar el token tal cual permite usarlo
a quien lea la base: se guarda su huella. Sin vencimiento ni marca de uso, un correo viejo
sigue sirviendo: el token vence y sirve una vez. Además, al restablecer se cierran las
sesiones abiertas.

## Límites

El servicio vive en memoria y en un solo proceso: el límite de intentos y las sesiones no
se comparten entre instancias. No implementa MFA, OIDC, envío real de correo ni recuperación
sin acceso al correo. Los parámetros de scrypt son de ejemplo; en producción se ajustan
midiendo el tiempo en el servidor real.
