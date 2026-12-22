# Medir el negocio: cuándo el promedio miente y cuándo un cambio es ruido

La dueña de la reserva pregunta cuánto gasta una persona en la tienda. El tablero dice
«promedio: 6080 colones». Pero la mitad de las ventas son de 4200 colones o menos, y unas
pocas compras grandes arrastran el promedio hacia arriba. La semana siguiente la mediana
sube 525 colones y alguien quiere celebrar la nueva vitrina. Con los mismos datos, esa
subida puede ser azar. Esta guía enseña a describir una métrica y a decidir si un cambio se
anuncia.

Responsable: Billy Jak Cordero Porras. Versión local: 0.1.0, propuesta independiente.
Contrato: [ENG-023](../specification/phase-39/REQUISITOS.md). Taller:
[`datos-c12`](../replication/examples/datos-c12/README.md). Esta guía no amplía Core 1.0 ni
cambia la política de `specification/analytics-ai/`.

## Abrir y probar

```sh
npm test --prefix replication/examples/datos-c12
npm start --prefix replication/examples/datos-c12
make verificar-fase-39
```

Las cifras de esta guía salen de `npm start` con las semillas del taller. Son datos
sintéticos: 400 ventas generadas con una distribución de cola larga.

## 1. Declarar antes de calcular

Una cifra sin contexto no se puede leer. `publicarMetrica` se niega a publicar si falta
alguno de estos datos:

| Dato | Ejemplo |
|---|---|
| Nombre y unidad | Monto por venta, en colones |
| Población | Ventas de la tienda, sin las de la cafetería |
| Período | Diciembre de 2026 |
| Tamaño | 389 ventas con monto y 11 sin él |
| Trato de faltantes y atípicos | Los faltantes se excluyen y se cuentan aparte; los atípicos se conservan y se cuentan |

## 2. El promedio y la cola larga

En el taller, la media es 6080 y la mediana es 4200; el percentil 90 es 12 570 y el máximo,
41 050. Cuando la media supera claramente a la mediana, unas pocas ventas grandes la
dominan. Una persona típica no gasta 6080 colones.

`describir` calcula la media, la mediana, los percentiles 25, 75, 90 y 95, y la desviación
absoluta mediana (DAM), una dispersión que los valores extremos no arrastran. Con cola larga,
`publicarMetrica` usa la **mediana como cifra principal** y publica los percentiles. Publicar
solo el promedio (`soloPromedio`) falla con `METRIC_TAIL_WITHOUT_MEDIAN`.

**Atípicos.** Un valor es atípico si se aleja de la mediana más de 3,5 veces la DAM
escalada. En el taller hay 29. No se borran: una compra de 41 050 colones es real. Se cuentan
y se declara qué se hizo con ellos.

## 3. Un faltante no es cero

Once ventas llegaron sin monto porque el datáfono no lo envió. Si se guardan como 0, la media
baja, el total parece completo y nadie se entera. `separarFaltantes` los aparta: la media de
`[10, null, 20]` es 15, no 10. `total` devuelve la suma de lo presente con `completo: false`
y cuántos faltan. Un reporte con faltantes lo dice.

## 4. La cifra trae ruido

Las 400 ventas son una muestra: otra semana da otras. El **error estándar** mide cuánto
variaría la media de una muestra a otra. Para la mediana y otras cifras sin fórmula sencilla
se usa el **bootstrap**: se remuestrean las ventas con reemplazo 2000 veces, se calcula la
mediana en cada remuestra y se toman los percentiles 2,5 y 97,5. Para la mediana del taller,
el intervalo al 95 % va de 3700 a 4850 colones. Con la misma semilla, el intervalo sale
igual.

Una cifra sacada de una muestra se publica con su intervalo. Sin él, `publicarMetrica` falla
con `METRIC_INTERVAL_REQUIRED`.

## 5. ¿Cambió o es azar?

`compararPeriodos` calcula el intervalo de la **diferencia** entre dos períodos. En el
taller, dos semanas del mismo proceso dan una mediana 525 colones más alta. El intervalo va
de −175 a 1425: incluye el cero. `anunciarCambio` falla con `METRIC_CHANGE_WITHIN_NOISE`,
porque no hubo ningún cambio real; la diferencia es solo azar. Cuando los montos de la
segunda semana se multiplican por 1,6, el intervalo queda por encima de cero y el cambio sí
se anuncia.

## 6. Dos trampas que no se ven en la fórmula

**Regresión a la media.** `simularRegresionALaMedia` elige los 20 peores días de un período.
Sin hacer nada, al período siguiente su promedio sube de 17,4 a 24 personas, porque parte de
su mala racha era azar. Si ese mes se cambió el letrero de la entrada, el letrero se lleva un
mérito que no tiene. Para atribuir una mejora hace falta un grupo de control (manual 50).

**Sesgo de selección.** Una encuesta de satisfacción enviada solo a quien dejó correo no
describe a todos los visitantes, sino a quienes dejan su correo. Se declara la población real
de la muestra, no la que se quisiera tener.

## 7. Lo que todavía no pasó: censura

¿Qué proporción de reservas se cancela? Contar canceladas sobre todas engaña cuando muchas
reservas son recientes: todavía no tuvieron tiempo de cancelarse y cuentan como «no
canceladas». `kaplanMeier` (en `supervivencia.mjs`) usa a cada reserva solo mientras se la
observó. La que llega al corte sin cancelar sale del grupo en riesgo sin contar como éxito
ni como fracaso: está **censurada**.

En la prueba, 3000 reservas hechas en los últimos 60 días se cancelan con 1 % diario. La
proporción real que cancela antes de 50 días es 0,395. La tasa ingenua da 0,252, y
Kaplan-Meier, 0,402. Esta enmienda viene de la fase 40 (H24).

## 8. Exportar sin delatar a nadie

Una tabla de visitas por comunidad y mes parece anónima. Pero si una celda dice «1», esa
persona queda identificada. Antes de exportar un agregado:

- se fija un tamaño mínimo de celda y se suprimen las menores;
- se suprime también alguna otra celda, porque con el total se despeja la que falta;
- no se permiten filtros libres que, restando dos consultas, aíslen a una persona.

El umbral es una decisión con quien responde por los datos, no una cifra universal.

Esta sección viene de la fase 40 (H25): no tiene contrato ni taller.

## Caso adverso y recuperación

Un tablero publicó durante un mes «gasto promedio» con los faltantes como cero. Primero se
retira la cifra y se avisa a quien la usó. Después se recalcula con faltantes aparte y
mediana. Se publica la cifra corregida con su declaración y la diferencia frente a la
anterior. Para cerrar, se agrega una prueba que rechace un 0 donde debía haber un faltante y
se buscan otros tableros con el mismo cálculo.

## Tu ejercicio

Las visitas guiadas duran entre 40 y 90 minutos, pero algunos grupos se quedan cinco horas.
El reporte dice «duración promedio: 95 minutos (n = 60)». El mes siguiente dice 88 minutos y
se concluye que el nuevo recorrido es más ágil. ¿Qué cambiarías?

## Solución explicada

La duración tiene cola larga: unos pocos grupos de cinco horas suben el promedio por encima
de lo que dura una visita típica. Se publica la mediana con el percentil 90, y los grupos
muy largos se cuentan como atípicos, sin borrarlos. Con 60 visitas por mes, la diferencia
entre 95 y 88 puede ser azar: se calcula el intervalo de la diferencia con `compararPeriodos`
y, si incluye el cero, no se anuncia. Además, si el nuevo recorrido se probó solo en los
grupos más rápidos, hay sesgo de selección. Para atribuirle el cambio hace falta un
experimento (manual 50).

## Límites

Todo usa datos sintéticos con semilla. Los intervalos suponen observaciones independientes:
con varias compras de la misma persona o días seguidos que se parecen, salen demasiado
estrechos. La regla de cola larga es una convención didáctica, no una prueba estadística.
Para decisiones de alto impacto, pida la revisión de un estadístico.
