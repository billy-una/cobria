# Requisitos de la fase 40

Estos contratos continúan ENG-001 a ENG-022 de las fases
[19](../phase-19/REQUISITOS-ENGINEERING.md), [37](../phase-37/REQUISITOS.md) y
[38](../phase-38/REQUISITOS.md) y no amplían COBRIA Core 1.0. Un equipo adopta solo los que
correspondan a sus riesgos.

| ID | Área | Estado | Obligación |
|---|---|---|---|
| ENG-028 | datos | implementado | Ver abajo. |
| ENG-029 | seguridad | propuesto | Identidad y sesiones. |
| ENG-030 | seguridad | propuesto | Criptografía aplicada. |
| ENG-031 | seguridad | propuesto | Abuso y controles internos. |
| ENG-032 | operación | propuesto | Caché HTTP y plazos. |
| ENG-033 | experiencia | propuesto | Probar con personas. |
| ENG-034 | analítica | propuesto | Búsqueda evaluada. |
| ENG-035 | analítica | propuesto | Modelos de lenguaje en el producto. |
| ENG-036 | decisión | propuesto | Decidir y asignar. |

ENG-028 se desarrolla abajo; los demás, cuando se implementen.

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
