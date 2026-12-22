# Algoritmos desde cero: abrir la caja una vez

Una biblioteca entrena un modelo con una línea. Eso es bueno para trabajar y malo para
aprender: quien nunca escribió una regresión no sabe por qué hay que escalar los datos,
por qué un modelo «memoriza» o por qué cambia con la semilla. Esta guía escribe cinco
algoritmos clásicos en pocas líneas, cada uno con un ejemplo de la reserva y una prueba
cuya respuesta se conoce de antemano.

Responsable: Billy Jak Cordero Porras. Versión local: 0.1.0, propuesta independiente. Sin
contrato (decisión D5 del plan de datos): es material para aprender, no una obligación.
Taller: [`datos-c12`](../replication/examples/datos-c12/README.md), carpeta `desde-cero/`.
Supone el [manual 52](52-modelo-predictivo-de-punta-a-punta.md). Esta guía no amplía
Core 1.0.

## Abrir y probar

```sh
node --test replication/examples/datos-c12/test/desde-cero.test.mjs
```

Los archivos son cortos a propósito: léalos junto a cada sección.

## 1. Regresión lineal: una recta y dos formas de encontrarla

`regresion.mjs` busca la recta y = a + b·x que menos se equivoca.

- **Con la fórmula:** b es la covarianza de x e y dividida por la varianza de x, y a hace
  que la recta pase por los promedios. Con datos exactos de y = 1 + 2x devuelve a = 1 y
  b = 2. Si todas las x son iguales, no hay pendiente que estimar (`SCRATCH_NO_VARIANCE`).
- **Con descenso de gradiente:** empieza en a = 0 y b = 0 y, muchas veces, mueve cada uno
  un paso pequeño en contra de la pendiente del error. Llega al mismo lugar y el error baja
  en cada tramo.

La fórmula solo existe para modelos sencillos. El descenso de gradiente es lo que usan casi
todos los demás, incluida la regresión logística del manual 52. Si el paso es grande, el
error sube en vez de bajar: pruébelo con `paso: 0.2`.

`r2` dice qué parte de la variación explica la recta: 1 es todo, 0 es nada.

## 2. Vecinos más cercanos: parecerse a lo conocido

`vecinos.mjs` clasifica un ave nueva mirando las k aves conocidas más parecidas y votando.
No aprende nada: guarda los datos y mide distancias.

La prueba muestra la trampa. Las aves se describen por el ala en centímetros y el peso en
gramos. Un colibrí grande de 11 cm de ala y 1000 g sale «tucán», porque las diferencias de
peso (decenas de gramos) aplastan a las de ala (unos centímetros). Con `estandarizar`,
cada medida pasa a media 0 y desviación 1, y la respuesta cambia a «colibrí grande». Por
eso el manual 52 escala antes de entrenar, y siempre con los datos de entrenamiento.

## 3. Bayes ingenuo: contar palabras

`bayes.mjs` clasifica comentarios de visitantes como queja o elogio:

1. Cuenta cuántas veces aparece cada palabra en cada clase.
2. Para un texto nuevo, suma los logaritmos de esas frecuencias.
3. Gana la clase con la suma más alta.

Tres detalles que una biblioteca esconde:

- **Ingenuo:** supone que las palabras no dependen unas de otras. Es falso y aun así
  funciona bien con textos cortos.
- **Logaritmos:** multiplicar cientos de probabilidades pequeñas da cero en coma flotante.
  Sumar logaritmos no.
- **Suavizado:** una palabra nunca vista tendría probabilidad cero y anularía la clase
  entera. Sumar 1 a cada cuenta lo evita.

Con cuatro comentarios de ejemplo, «muy sucio y tarde» sale queja y «visita preciosa con
tucanes», elogio.

## 4. k-medias: grupos sin etiquetas

`kmedias.mjs` agrupa puntos sin saber a qué grupo pertenecen:

1. Elige k puntos al azar como centros.
2. Asigna cada punto al centro más cercano.
3. Mueve cada centro al promedio de sus puntos.
4. Repite hasta que ninguna asignación cambie.

La prueba crea tres nubes de 40 puntos alrededor de centros conocidos y comprueba que
k-medias los encuentra a menos de 0,5. La inercia (la suma de distancias al centro) nunca
sube entre vueltas. El resultado depende del inicio: por eso la semilla es explícita, y la
misma semilla da los mismos grupos. Un grupo que se queda vacío conserva su centro en vez
de dividir por cero.

k-medias siempre encuentra k grupos, existan o no. Elegir k y darles sentido es trabajo de
quien analiza.

## 5. Árbol de decisión: preguntas en cadena

`arbol.mjs` aprende preguntas del tipo «¿la anticipación es menor que 60 días?». En cada
paso elige la pregunta que más reduce la **entropía**, el desorden de las etiquetas:

- dos etiquetas iguales tienen entropía 0;
- mitad y mitad, 1;
- cuatro distintas, 2.

En la prueba, una reserva se cancela solo si no tiene depósito **y** tiene mucha
anticipación. Con profundidad 2, el árbol acierta todo. Con profundidad 1 solo puede hacer
una pregunta y acierta el 75 %. Sin límite de profundidad, un árbol sigue preguntando hasta
que cada hoja tenga un caso: acierta todo el entrenamiento y falla con datos nuevos. Ese es
el sobreajuste que la validación cruzada del manual 52 detecta.

## Caso adverso y recuperación

Un análisis con vecinos más cercanos clasifica mal casi todas las aves pequeñas. Al
revisar, el peso estaba en gramos y el ala en centímetros, sin escalar. Primero se
estandariza con los datos conocidos. Después se aplica la misma transformación a cada ave
nueva. Para cerrar, se vuelve a medir con validación cruzada y se agrega una prueba que
falla si alguien quita el escalado.

## Tu ejercicio

Cambie la prueba del árbol para que la cancelación dependa también del número de personas.
¿Qué profundidad necesita ahora para acertar todo? ¿Qué pasa con el acierto si agrega
ruido, cambiando al azar la etiqueta de una fila?

## Solución explicada

Con una tercera condición hacen falta más preguntas encadenadas: la profundidad sube a 3.
Con una etiqueta ruidosa, un árbol sin límite crea una rama solo para ese caso y acierta
el entrenamiento completo, pero esa rama no sirve para datos nuevos. Limitar la
profundidad acepta un pequeño error en entrenamiento a cambio de no aprender el ruido: es
la misma decisión que la regularización del manual 52.

## Límites

El código es didáctico y sin optimizar. Para trabajo real se usa una biblioteca probada,
pero sabiendo qué hace por dentro. Los datos son pequeños y elegidos para que la respuesta
se conozca de antemano.
