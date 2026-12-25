# Escrituras simultáneas: comprobar y escribir en una sola operación

Un programa que funciona con una persona falla con dos que escriben a la vez. La salida de
las 06:00 tiene un cupo libre y dos personas lo reservan en el mismo segundo. Dos guías
corrigen la misma observación y la última borra el cambio de la primera sin que nadie se
entere. Una guía sin señal en el sendero guarda un cambio que, al volver, cae sobre un
registro que otra persona ya modificó. Esta guía enseña a evitar los tres casos.

Responsable: Billy Jak Cordero Porras. Versión local: 0.1.0, propuesta independiente.
Contrato: [ENG-028](../specification/phase-40/REQUISITOS.md). Talleres:
[`negocio-c11`](../replication/examples/negocio-c11/README.md),
[`ecosistema-app`](../replication/examples/ecosistema-app/) y
[`engineering-lab`](../replication/examples/engineering-lab/README.md). Esta guía no amplía
Core 1.0.

## Abrir y probar

```sh
node --test replication/examples/negocio-c11/test/concurrencia.test.mjs
node --test replication/examples/ecosistema-app/test/concurrencia-adaptadores.test.mjs
make verificar-fase-40
```

## 1. Por qué leer y después escribir falla

`retenerLeyendoYEscribiendo` lee la salida, comprueba que queda cupo y escribe el nuevo
total. Con una sola instancia en memoria funciona. Con dos instancias y un almacén
compartido, cada operación tarda: las dos leen «libres: 1», las dos comprueban que alcanza y
las dos escriben «libres: 0». La prueba lo muestra: con un cupo, las dos retenciones tienen
éxito. Nada falló por separado; falló el intervalo entre leer y escribir.

Este defecto existía en COBRIA. El adaptador de MongoDB leía la revisión con `findOne`, la
comparaba y escribía con un filtro que no la incluía. Dos escrituras simultáneas con la
misma revisión pasaban la comprobación y la segunda pisaba a la primera.

## 2. Una sola operación condicional

La regla se le entrega al almacén para que la compruebe y escriba en un paso:

| Regla | Operación condicional | En un motor real |
|---|---|---|
| «Solo si nadie cambió el registro» | `escribirSi(clave, revisionEsperada, valor)` | Filtro con la revisión más índice único; `_rev` en CouchDB; `UPDATE … WHERE revision = ?` |
| «Solo si queda cupo» | `descontarSi(clave, 'libres', n)` | Decremento condicional que no baja de cero; `UPDATE … SET libres = libres - n WHERE libres >= n` |

`retenerCupo` usa `descontarSi`. Con un cupo y dos retenciones simultáneas, una gana y la
otra falla con `HOLD_NO_CAPACITY`. Diez retenciones sobre cinco cupos dejan exactamente
cinco.

## 3. El conflicto tiene nombre

Cuando la condición no se cumple, el almacén responde con un conflicto y el adaptador lo
traduce a `STALE_REVISION`. En MongoDB, el conflicto llega como clave duplicada (11000); en
CouchDB, como 409. Informarlo como `PROVIDER_FAILURE` hace que el cliente reintente algo
que nunca va a funcionar. Cada adaptador pasa la misma prueba de conformidad: dos
escrituras simultáneas, una aceptada y un `STALE_REVISION`.

## 4. Repetir no es duplicar

Una red inestable reenvía. `retenerCupo` exige un id estable y marca la retención con una
escritura condicional antes de descontar. La misma retención enviada dos veces a la vez
descuenta una sola: la segunda devuelve `repetido: true`. El mismo id con otro contenido
falla con `HOLD_ID_CONFLICT`.

## 5. Volver a tener conexión

La cola sin conexión (`ColaOffline`) exige en cada elemento su `revisionBase`, la revisión
que la persona vio al editar, y una `claveIdempotencia` propia. Al reconectar:

- si el registro sigue en esa revisión, el cambio se aplica;
- si otra persona lo cambió, el servidor responde `STALE_REVISION` y el elemento pasa a
  `conflicts`. No se reintenta a ciegas ni se descarta: la persona decide;
- si el cambio ya se había aplicado (un reenvío), el servidor reconoce la clave y devuelve
  el mismo resultado. Un reenvío no es un conflicto.

El servidor guarda las claves en el almacén compartido, así que cualquier instancia
reconoce un reenvío, incluso si llega a la vez que el original.

Qué ve la persona ante un conflicto lo resuelve el módulo `api-ux-c5/conflicto.mjs`.
Compara la versión que cargó, la suya y la actual; reaplica lo que no choca y, si hay
campos en choque, los muestra en una tabla. El servidor de C5 ya lo usa en su API: cuando la
revisión enviada quedó atrás, el 409 lleva `revisionActual`, un error por cada campo en
choque con los tres valores y, si nada choca, el aviso de que la propuesta combinada solo
espera confirmación. Nada se guarda sin que la persona vuelva a enviar.

## 6. Fusionar clientes duplicados

La misma persona se registró dos veces, con un correo en mayúsculas y otro sin ellas. Para
fusionar sus registros:

- los candidatos salen de datos normalizados, como el correo o el teléfono, nunca del
  nombre solo, y una persona decide;
- la fusión conserva una identidad y registra la otra como alias, para que las reservas y
  los eventos antiguos sigan resolviendo;
- se puede deshacer, porque la historia se conserva;
- las proyecciones se reconstruyen después.

Esta sección viene de la fase 40 (H25): no tiene contrato ni taller.

## Caso adverso y recuperación

Dos instancias venden el último cupo de la salida de las 06:00. Primero se detiene la venta
de esa salida. Después se cuentan las retenciones confirmadas frente a la capacidad y se
avisa a la persona sobrante con alternativas (manual 46). La causa se corrige reemplazando
la lectura y escritura por `descontarSi`. Para cerrar, se agrega la prueba de diez
retenciones simultáneas y se buscan otras lecturas seguidas de escritura en el código: un
defecto así suele tener hermanos (manual 23).

## Tu ejercicio

Un cupón de descuento se puede usar 100 veces. El código lee `usos`, comprueba que es menor
que 100 y escribe `usos + 1`. ¿Qué pasa en un día de promoción con varias instancias? ¿Cómo
lo escribirías?

## Solución explicada

Varias instancias leen el mismo `usos` y todas escriben el mismo valor más uno. El cupón
termina usado más de 100 veces y el contador muestra menos usos de los reales. La
corrección es una sola operación condicional: incrementar solo si `usos < 100`, con
`descontarSi` sobre un campo de restantes o con su equivalente en el motor. Además, cada uso
lleva la clave idempotente de su pedido para que un reenvío no cuente dos veces.

## Límites

El almacén del taller simula la carrera con pausas; no prueba el aislamiento de un motor
real. La conformidad de los adaptadores usa dobles fieles, no un MongoDB ni un CouchDB en
ejecución. El servidor de C5 explica el conflicto con las versiones que guardó en memoria
desde que arrancó; un servidor real las leería del historial del almacén. La página
muestra la tabla comparativa y apunta el formulario a la revisión actual, con JavaScript y
sin él. En C8 la tabla aparece solo sin JavaScript; con él, el 409 se muestra como errores
por campo. Ningún lector de pantalla se ha probado con esta tabla.
