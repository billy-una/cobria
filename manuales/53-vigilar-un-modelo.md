# Vigilar un modelo: notar que el mundo cambió sin dejar que el modelo decida solo

Un modelo se entrena con el pasado. Cuando la reserva firma con agencias y empiezan a
llegar reservas con meses de anticipación, el modelo de cancelaciones sigue respondiendo
con la misma seguridad, pero ya no conoce ese mundo. Nadie lo nota hasta que las llamadas
de retención dejan de servir. Esta guía enseña a vigilar las entradas, a medir el error
cuando llega la verdad y a decidir qué hacer sin dejar que el sistema se reentrene solo.

Responsable: Billy Jak Cordero Porras. Versión local: 0.1.0, propuesta independiente.
Contrato: [ENG-027](../specification/phase-39/REQUISITOS.md). Taller:
[`datos-c12`](../replication/examples/datos-c12/README.md), módulo `vigilancia.mjs`. Supone
el [manual 52](52-modelo-predictivo-de-punta-a-punta.md) y continúa el
[manual 19](19-analytics-ai.md), donde una alerta de deriva ya no reentrena sola. Esta guía
no amplía Core 1.0.

## Abrir y probar

```sh
node --test replication/examples/datos-c12/test/vigilancia.test.mjs
npm start --prefix replication/examples/datos-c12
make verificar-fase-39
```

## 1. Comparar las entradas con las del entrenamiento

La verdad (si la reserva se canceló) llega semanas después. Las entradas llegan ya. Por eso
lo primero que se vigila es si las reservas nuevas se parecen a las del entrenamiento.
`revisarEntradas` calcula, para cada variable, el **índice de estabilidad de la población**
(PSI). Compara qué proporción cae en cada tramo o categoría antes y ahora:

| PSI | Lectura habitual |
|---|---|
| Menos de 0,1 | Estable |
| 0,1 a 0,2 | Vigilar |
| Más de 0,2 | Cambio importante |

Con un lote parecido al entrenamiento, el PSI es 0,0003 en canal y 0,02 en anticipación. Con
un lote posterior a la campaña de agencias, sube a 0,61 en canal y 0,60 en anticipación:
las dos variables se desplazaron. Un canal que el modelo nunca vio, como «kiosco», también
se señala.

## 2. Medir el error cuando llega la verdad

`predecir` guarda cada predicción con su identificador. Cuando se sabe qué reservas se
cancelaron, `registrarVerdad` calcula la pérdida logarítmica real de esas predicciones. Es
la única medida que dice si el modelo se equivoca más. La deriva de entradas solo avisa que
podría estar pasando.

## 3. Una alerta abre una revisión, no un reentrenamiento

Cuando una variable supera el umbral de PSI o el error real supera el umbral declarado, la
vigilancia abre una **revisión humana** con el motivo y los números. El modelo activo no
cambia y la vigilancia ni siquiera tiene un método para reentrenar. Reentrenar solo, con
datos recientes que nadie revisó, puede aprender un error de registro, un ataque o una
campaña de una semana, y hacerlo sin que nadie lo decida.

En la revisión, una persona decide:

- si el cambio es real o un error de datos;
- si el modelo sigue sirviendo, comparando su error real con el de la línea base;
- si se reentrena con un proceso completo (manual 52: regla simple, prueba nueva,
  validación cruzada y calidad por grupo);
- si, mientras tanto, se vuelve a la línea base.

## 4. Siempre se puede volver a la línea base

`volverALineaBase` cambia el modelo activo a la regla simple. Exige una persona y un
motivo, y lo registra. Por eso la línea base del manual 52 no se tira después de entrenar:
es el plan de respaldo.

## Caso adverso y recuperación

Tras la campaña con agencias, el PSI de anticipación pasa de 0,02 a 0,60 y se abre una
revisión. La operadora compara el error real de las últimas semanas: el modelo ya pierde
contra la regla del depósito. Primero vuelve a la línea base, con motivo registrado.
Después, el equipo reentrena con datos que incluyen la campaña, una prueba apartada nueva y
calidad por grupo. Para cerrar, publica la versión nueva con su registro (manual 19).

## Tu ejercicio

Un equipo configura su plataforma para reentrenar el modelo cada noche con los datos del
día, sin mirar las entradas, y solo revisa el modelo si alguien se queja. ¿Qué cambiarías?

## Solución explicada

Faltan las tres piezas de la vigilancia:

- **Comparar las entradas** con las del entrenamiento todos los días.
- **Medir el error real** cuando llega la verdad.
- **Abrir una revisión humana** ante una alerta.

Además, el reentrenamiento automático nocturno sale: reentrenar se decide en la revisión y
sigue el proceso completo. La regla simple se mantiene lista para volver a ella, y esperar
a que alguien se queje no es un umbral de alerta.

## Límites

PSI con tramos fijos y tres variables; datos sintéticos, sin producción real. El umbral de
0,2 es una convención, no una prueba estadística. La vigilancia no detecta un cambio en la
relación entre entradas y resultado si las entradas no cambian: para eso está el error real.
