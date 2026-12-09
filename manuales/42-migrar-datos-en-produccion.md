# Migrar datos en producción: cambiar el formato sin cerrar el negocio

Llega el día de cambiar cómo se guardan los datos, y el sistema está en uso. Un script
único que corre de noche parece suficiente, hasta que se detiene a la mitad, alguien lo
vuelve a correr y duplica, o sale mal en una sola empresa y hay que deshacerlo en todas.
Esta guía enseña a migrar con un plan que se puede repetir, lotes que se reanudan,
conciliación antes de activar, una empresa a la vez y una reversión que no borra nada.

Responsable: Billy Jak Cordero Porras. Versión local: 0.1.0, propuesta independiente.
Contrato: [ENG-017](../specification/phase-38/REQUISITOS.md). Taller:
[`negocio-c11`](../replication/examples/negocio-c11/README.md). Esta guía no amplía Core 1.0.

## Abrir y probar

Desde la raíz de COBRIA, con Node.js 22.13 o superior y sin paquetes externos:

```sh
npm test --prefix replication/examples/negocio-c11
npm start --prefix replication/examples/negocio-c11
```

La sección `migracion` del recorrido migra la tienda de una reserva, con un lote
interrumpido y su reanudación.

## 1. El caso

Cada reserva de la red tiene una tienda. Su inventario se guarda como un contador:
`{ "mapa": { "nombre": "Mapa de senderos", "existencias": 45 } }`. Cada venta sobrescribe el
número, así que nadie sabe por qué hay 45 y no 47.

El formato nuevo es un libro de movimientos que solo se anexa: entradas y salidas con su
motivo. Las existencias son la suma de los movimientos. La migración crea, para cada
producto, una «entrada inicial» con las existencias que tenía el contador.

Las tiendas siguen vendiendo durante la migración. Por eso no basta con un script.

## 2. Un plan determinista

`planificar` lee una copia del origen de una reserva y produce un plan con:

- `huellaOrigen`: la huella SHA-256 del origen, con las claves ordenadas;
- `lotes`: las operaciones repartidas en lotes de 1 a 100;
- `hallazgos`: lo que el plan encontró en el origen;
- `huellaPlan`: la huella de todo lo anterior.

Con el mismo origen y los mismos argumentos, el plan es idéntico byte a byte. Así se puede
revisar antes de ejecutar y comprobar después que se ejecutó ese plan y no otro.

## 3. Lo inválido se corrige en el origen

Si un producto tiene existencias negativas o le falta el nombre, el plan sale con
`bloqueado: true` y el hallazgo `MIGRATION_SOURCE_INVALID` o `MIGRATION_SOURCE_NAMELESS`.
El simulacro y los lotes se niegan a correr con `MIGRATION_PLAN_BLOCKED`.

La tentación es «arreglarlo» dentro de la migración, por ejemplo convirtiendo −3 en 0. Eso
inventa un dato. El hallazgo se lleva a quien conoce la tienda, se corrige en el origen y se
planifica de nuevo. Un producto con existencias en cero no bloquea: queda como aviso y no
genera movimiento.

## 4. Simulacro antes de escribir

`simulacro(plan)` responde cuántos lotes, operaciones y unidades escribiría el plan, y
cuántas operaciones son nuevas. No escribe nada (`escribio: false`). Es el momento de
comparar esas cifras con lo que el negocio espera.

## 5. Lotes con confirmación y en orden

`aplicarLote` escribe un lote a la vez y exige:

- la confirmación exacta, que nombra la reserva, el run y el comienzo de la huella del plan
  (`reserva-sur:inv-2026-12-08:d620413322de`). Copiar un «sí» no basta
  (`MIGRATION_CONFIRMATION_REQUIRED`);
- el lote que sigue, ni uno antes ni uno después (`MIGRATION_BATCH_OUT_OF_ORDER`).

Cada lote informa cuántas operaciones escribió, cuántas ya estaban y cuántos lotes quedan.

## 6. Interrumpir y reanudar sin duplicar

El avance se guarda solo cuando un lote termina. Si el proceso muere a la mitad
(`MIGRATION_INTERRUPTED`), el lote se repite entero. Cada movimiento tiene un identificador
derivado del run y del producto, y anexar uno que ya existe con el mismo contenido no hace
nada. El resultado: el lote repetido escribe solo lo que faltaba.

Si alguien intenta continuar el mismo run con un plan distinto, por ejemplo con otro origen,
falla con `MIGRATION_PLAN_CHANGED`. Un plan nuevo necesita un run nuevo.

## 7. Conciliar antes de activar

`conciliar(plan)` compara, sin escribir:

| Código | Qué encontró |
|---|---|
| `RECON_MOVEMENT_MISSING` | Una operación de un lote aplicado no tiene su movimiento |
| `RECON_QUANTITY_MISMATCH` | El movimiento tiene otra cantidad |
| `RECON_NEGATIVE_STOCK` | Un producto quedaría con existencias negativas |
| `RECON_SOURCE_CHANGED` | El origen cambió durante la migración: su huella ya no coincide |

## 8. Una reserva a la vez

`activar` cambia una reserva a la lectura nueva solo si el plan terminó y concilia
(`MIGRATION_NOT_RECONCILED` en otro caso). Las demás reservas siguen leyendo el contador
viejo. Si algo sale mal, afecta a una tienda, no a toda la red.

El origen viejo no se borra. Se retira cuando todas las reservas están activadas y estables
durante el período acordado.

## 9. Datos maestros reales

Antes de activar, `activar` también exige que la reserva tenga sus datos maestros: razón
social, moneda, zona horaria, teléfono y lo que el negocio requiera. `revisarDatosMaestros`
distingue dos problemas:

- **faltantes:** el campo está vacío;
- **inventados:** el campo tiene un valor de relleno, como «pendiente», «0000», «ejemplo» o
  «N/A».

Un valor de relleno es peor que uno vacío: parece real y nadie vuelve a corregirlo. Con
cualquiera de los dos, la activación falla con `MASTER_DATA_INCOMPLETE`.

## 10. Revertir por compensación

Si después de activar resulta que el conteo físico no coincide, `compensar` desactiva la
reserva (vuelve a leer el contador viejo) y anexa una «salida compensatoria» por cada
entrada aplicada, con el motivo. No borra ni edita nada: la entrada y su compensación
quedan a la vista. Repetir la compensación es seguro, porque no escribe dos veces. Después,
el run queda cerrado (`MIGRATION_COMPENSATED`) y hay que planificar uno nuevo.

## Caso adverso y recuperación

En las pruebas, el lote 1 se interrumpe después de escribir un movimiento. Al repetirlo, el
resultado es `{ escritas: 1, repetidas: 1 }`: el producto que ya estaba no se duplica. Si en
lugar de repetir el lote alguien hubiera creado otro plan con el mismo run, la migración se
habría detenido con `MIGRATION_PLAN_CHANGED`.

## Alternativa y costo

Un sistema pequeño, sin usuarios activos, puede migrar en una ventana de mantenimiento con
un respaldo y un script; aun así le conviene la huella, el simulacro y la conciliación.
Migrar inquilino por inquilino cuesta mantener dos formatos de lectura durante semanas,
escribir la conciliación y avanzar despacio. A cambio, cada paso se puede detener.

## Tu ejercicio

Un hospedaje guarda sus tarifas como un número por tipo de habitación y quiere pasar a
tarifas por temporada con fecha de inicio y fin. Escriba el plan: qué contiene una
operación, qué hallazgos bloquean, cómo se concilia, en qué orden se activan los hospedajes
y cómo se compensa.

## Solución explicada

Cada operación crea la tarifa de temporada «base» con la tarifa vieja y un identificador
derivado del run y del tipo de habitación. Bloquean una tarifa negativa, un tipo de
habitación sin nombre y una moneda ausente. La conciliación compara cada tarifa nueva con
la vieja y comprueba que ninguna fecha quede sin tarifa. Primero se activa el hospedaje con
menos reservas futuras, después los demás uno a uno. La compensación cierra la tarifa nueva
con una fecha de fin y devuelve la lectura al número viejo, sin borrar la tarifa creada.

## Límites

El taller usa una tienda en memoria: no mide un motor real, no hace el respaldo previo ni
ensaya sobre una copia de producción. La evolución del esquema y la lectura multiversión
están en el [manual 4](04-bases-de-datos.md). Migrar datos reales es evidencia externa,
pendiente y declarada en la fase 38.
