# Costo por cliente: saber cuánto cuesta atender a cada plan

La factura del proveedor de infraestructura llega un mes tarde y en una sola cifra: no dice
qué cliente ni qué plan la causó. Esta guía enseña a construir un modelo ejecutable del
costo por cliente. El modelo usa precios con fuente, se compara con un tope y se corrige
con la medición. También muestra cómo un defecto técnico se convierte en dinero.

Responsable: Billy Jak Cordero Porras. Versión local: 0.1.0, propuesta independiente.
Contrato: [ENG-022](../specification/phase-38/REQUISITOS.md). Taller:
[`negocio-c11`](../replication/examples/negocio-c11/README.md). Esta guía no amplía Core 1.0.

## Abrir y probar

```sh
npm test --prefix replication/examples/negocio-c11
npm start --prefix replication/examples/negocio-c11
```

La sección `costo` del recorrido compara el plan básico sano con el mismo plan cuando un
defecto multiplica las escrituras por mil.

## 1. Precios con fuente

`declararPrecios` exige para cada recurso:

- el precio en céntimos por millón de unidades, para no perder precisión con consumos
  pequeños;
- la unidad;
- la fuente y la fecha;
- si es un **supuesto**.

Un precio sin fuente o que no dice si es supuesto falla con `COST_PRICE_UNSOURCED`. Los
precios del taller son didácticos y vienen marcados como supuestos. Antes de decidir con
ellos, se reemplazan por los de la página de precios vigente del proveedor.

## 2. Costo por plan frente a un tope

Cada plan declara su precio de venta, un tope de costo por cliente y el consumo mensual por
cliente de cada recurso. `costoPorPlan` redondea una sola vez por recurso y devuelve:

- el costo por cliente;
- el margen;
- si supera el tope;
- qué entradas son supuestos.

Si hay supuestos, el estado es `estimado-con-supuestos`. El resultado no aparenta más certeza
que sus entradas.

## 3. Un defecto se convierte en costo

Un listener que reescribe el documento en cada cambio, un bucle de reintentos sin tope o
una consulta sin índice multiplican un recurso. `conDefecto` aplica ese factor con su causa
escrita. En el recorrido, las escrituras por mil llevan el plan básico de 3 a 722 céntimos
por cliente, por encima del tope de 300: `alertas` devuelve `COST_OVER_CAP` con el exceso.
Por eso el costo forma parte de la revisión de código: un cambio que multiplica las
escrituras se nota en el modelo antes que en la factura.

## 4. El modelo se corrige con la medición

`compararConMedicion` compara el consumo del modelo con el medido. Informa los recursos que
se desvían más que la tolerancia y los que no tienen medición. Cuando hay una desviación,
se corrige el modelo; la medición no se ajusta para que coincida.

## Caso adverso y recuperación

El plan básico supera el tope por un defecto. Se abre un incidente con su causa (manual 45),
se corrige el código y se agrega una prueba que cuente las escrituras por operación. Después
se recalcula el costo con la medición del día siguiente. Si el exceso viene del consumo real
y no de un defecto, la decisión pasa a producto: subir el precio, limitar el plan o aceptar
el margen.

## Tu ejercicio

El plan gratuito tiene 1000 clientes. Cada uno consume 200 000 lecturas y 10 000 escrituras
al mes, con los precios del taller. ¿Cuánto cuesta el plan al mes? ¿Qué cambia si una
pantalla vuelve a leer toda la colección cada vez que se abre?

## Solución explicada

Por cliente: 200 000 × 6 / 1 000 000 = 1,2, que redondea a 1 céntimo, y 10 000 × 18 /
1 000 000 = 0,18, que redondea a 0. En total, 1 céntimo por cliente y 1000 céntimos (10
dólares) al mes. Si la pantalla lee toda la colección, las lecturas se multiplican por el
tamaño de la colección. Con 500 documentos el costo sube a unos 600 céntimos por cliente,
y el plan gratuito pasa a costar miles de dólares. La corrección es paginar y escuchar solo
los cambios (manual 39). La cifra está calculada con precios supuestos y así debe
presentarse.

## Límites

El modelo estima con los precios y el consumo que recibe. No lee la factura del proveedor,
no incluye impuestos ni descuentos por volumen y no reemplaza la medición real.
