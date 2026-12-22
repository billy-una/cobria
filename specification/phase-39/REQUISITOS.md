# Requisitos de la fase 39

Estos contratos continúan ENG-001 a ENG-022 de las fases
[19](../phase-19/REQUISITOS-ENGINEERING.md), [37](../phase-37/REQUISITOS.md) y
[38](../phase-38/REQUISITOS.md) y no amplían COBRIA Core 1.0. Se suman a
`specification/analytics-ai/policy.json` sin contradecirla: ante un conflicto, prevalece la
política vigente.

| ID | Área | Estado | Obligación |
|---|---|---|---|
| ENG-023 | analítica | implementado | Ver abajo. |
| ENG-024 | analítica | implementado | Ver abajo. |
| ENG-025 | analítica | implementado | Ver abajo. |
| ENG-026 | analítica | propuesto | Modelo predictivo de punta a punta. |
| ENG-027 | analítica | propuesto | Vigilancia de un modelo. |

ENG-023 a ENG-025 se desarrollan abajo; los demás, cuando se implementen.

## ENG-023 — Métricas del negocio

**Problema.** Un promedio de montos o duraciones con cola larga no describe a nadie. Un dato
faltante guardado como cero baja el promedio y hace parecer completo un total que no lo es.
Una cifra sacada de una muestra cambia de una semana a otra por azar, y un tablero anuncia
mejoras que no existieron.

**Obligación.**

1. Toda métrica publicada **DEBE** declarar nombre, unidad, población, período, tamaño y
   cómo trata faltantes y atípicos.
2. Un dato faltante **DEBE** contarse aparte y nunca como cero. Un total con faltantes se
   informa como incompleto.
3. Una métrica de cola larga **DEBE** publicarse con mediana y percentiles, no solo con el
   promedio. Los atípicos se cuentan; no se borran sin declararlo.
4. Una cifra sacada de una muestra **DEBE** llevar su intervalo, con su nivel, método y
   semilla.
5. Un cambio entre períodos **NO DEBE** anunciarse si el intervalo de la diferencia incluye
   el cero.

**Aceptación observable.** Con las 400 ventas sintéticas, la media (6080) supera a la
mediana (4200) y publicar solo el promedio falla con `METRIC_TAIL_WITHOUT_MEDIAN`; la
métrica publicada usa la mediana como cifra principal. La media de `[10, null, 20]` es 15 y
su total se informa con un faltante y `completo: false`. Una métrica sin unidad falla con
`METRIC_DECLARATION_INCOMPLETE`, y una muestra sin intervalo, con
`METRIC_INTERVAL_REQUIRED`. Dos semanas del mismo proceso difieren en 525 colones con un
intervalo de −175 a 1425, y anunciarlo falla con `METRIC_CHANGE_WITHIN_NOISE`.

**Prueba.** `replication/examples/datos-c12/test/describir.test.mjs` y
`replication/examples/datos-c12/test/incertidumbre.test.mjs`.

**Responsable.** Quien publica la métrica en un tablero o un reporte.

**Costo.** Declarar cada métrica, guardar los faltantes como faltantes, y calcular
percentiles e intervalos en lugar de una sola cifra.

**Límite.** Los intervalos suponen observaciones independientes. La regla de cola larga del
taller es didáctica. Los datos son sintéticos.

**Retiro.** No se retira mientras alguien tome decisiones con las métricas publicadas.

## ENG-024 — Experimentos de producto

**Problema.** «Cambiamos el botón y las reservas subieron» no separa el cambio de la
temporada, del azar ni de otro cambio simultáneo. Un experimento sin registro previo se
analiza hasta que algo «da significativo»: se elige la métrica a posteriori, se mira cada
día y se para cuando conviene. Una asignación inestable mezcla a las personas entre grupos,
y un registro de exposición que pierde eventos de un grupo produce un resultado falso.

**Obligación.**

1. Un experimento **DEBE** registrarse antes de empezar con hipótesis, métrica principal,
   métricas de protección, unidad de asignación, tasa base, efecto mínimo de interés,
   tamaño de muestra por potencia, duración de al menos una semana completa y regla de
   parada.
2. La asignación **DEBE** ser determinista y estable por unidad: la misma unidad cae
   siempre en el mismo grupo, en cualquier instancia.
3. El análisis **DEBE** seguir lo registrado. No se analiza antes de cumplir la duración
   ni con menos del tamaño calculado.
4. Antes de leer el resultado se **DEBE** revisar que los grupos tengan el tamaño esperado;
   un desajuste detiene el análisis.
5. Con varias métricas o variantes, los valores p se **DEBEN** corregir por comparaciones
   múltiples (Holm u otra corrección declarada).

**Aceptación observable.** Pasar de una tasa del 10 % al 12 % con alfa 0,05 y potencia 0,8
exige 3839 personas por grupo. Un registro sin métricas de protección o con menos de siete
días falla con `EXP_REGISTRATION_INCOMPLETE`, y una copia no registrada falla con
`EXP_NOT_REGISTERED`. La misma unidad recibe el mismo grupo en dos registros iguales.
Repartir 5000 y 4600 se marca como desbalance, y perder exposiciones del tratamiento falla
con `EXP_SAMPLE_RATIO_MISMATCH`. Analizar el día 6 de 14 falla con `EXP_EARLY_LOOK`. En
400 experimentos A/A simulados, mirar solo al final da un 3,5 % de falsos positivos, y
mirar cada día y parar al primer p < 0,05 da un 17,25 %. Sin efecto, el análisis no es
significativo; con 13 % frente a 10 %, sí. Holm sobre `[0,01; 0,04; 0,03; 0,2]` rechaza
solo la primera.

**Prueba.** `replication/examples/datos-c12/test/experimento.test.mjs`.

**Responsable.** Quien propone el cambio de producto y quien analiza el experimento.

**Costo.** Registrar antes, esperar la duración completa aunque el resultado «ya se vea»,
y tráfico suficiente para el tamaño calculado.

**Límite.** El taller solo admite la regla de parada fija y dos grupos con reparto parejo;
no implementa diseños secuenciales ni métricas de razón con varianza agrupada. Los datos
son sintéticos. Un experimento con impacto alto se revisa con un estadístico.

**Retiro.** No se retira mientras se tomen decisiones de producto con experimentos.

## ENG-025 — Pronóstico

**Problema.** Un pronóstico de visitantes sin comparación no dice si sirve: puede ser peor
que copiar la semana pasada. Validarlo mezclando días al azar deja que el modelo «vea el
futuro» y promete un error que nunca se alcanza. Una cifra sin intervalo se toma como
segura, y un modelo que se usa a tres meses cuando se validó a una semana inventa.

**Obligación.**

1. Un pronóstico **DEBE** compararse con una línea base ingenua (el mismo día de la semana
   anterior, si hay estacionalidad semanal) y adoptarse solo si la supera.
2. La validación **DEBE** hacerse en el tiempo: entrenar con el pasado y medir con los días
   siguientes, con origen móvil. Nunca con una partición al azar.
3. Cada pronóstico **DEBE** publicar su intervalo, con su nivel.
4. Un pronóstico **DEBE** negarse a ir más allá del horizonte validado.
5. Cuando llega el dato real, se **DEBE** registrar el error y si cayó dentro del intervalo.

**Aceptación observable.** Sobre 84 días sintéticos con tendencia y fin de semana, el
error absoluto medio en el tiempo es de 15,88 para el ingenuo, 6,82 para el estacional,
8,73 para la media global y 5,41 para la regresión con tendencia y fin de semana. Adoptar
la media global falla con `FORECAST_NOT_BETTER_THAN_BASELINE`, y la regresión se adopta.
Cada origen de la validación entrena solo con los días anteriores. Pedir el día 92 con un
horizonte validado de 7 días desde el 84 falla con `FORECAST_OUT_OF_RANGE`. Con la semana
siguiente, la bitácora registra un error medio de 6,18 y una cobertura de 5 de 7 días
dentro del intervalo del 90 %.

**Prueba.** `replication/examples/datos-c12/test/pronostico.test.mjs`.

**Responsable.** Quien publica el pronóstico para planificar personal o compras.

**Costo.** Mantener la línea base, repetir la validación en el tiempo al cambiar el modelo
y registrar el dato real.

**Límite.** Series cortas y sintéticas, una regresión lineal con dos variables y un
intervalo empírico calculado con pocos errores. La cobertura de una sola semana no prueba
que el intervalo esté bien calibrado. Feriados, clima y eventos no se modelan.

**Retiro.** No se retira mientras alguien planifique con el pronóstico.
