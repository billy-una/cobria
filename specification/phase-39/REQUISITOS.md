# Requisitos de la fase 39

Estos contratos continúan ENG-001 a ENG-022 de las fases
[19](../phase-19/REQUISITOS-ENGINEERING.md), [37](../phase-37/REQUISITOS.md) y
[38](../phase-38/REQUISITOS.md) y no amplían COBRIA Core 1.0. Se suman a
`specification/analytics-ai/policy.json` sin contradecirla: ante un conflicto, prevalece la
política vigente.

| ID | Área | Estado | Obligación |
|---|---|---|---|
| ENG-023 | analítica | implementado | Ver abajo. |
| ENG-024 | analítica | propuesto | Experimentos de producto. |
| ENG-025 | analítica | propuesto | Pronóstico de demanda. |
| ENG-026 | analítica | propuesto | Modelo predictivo de punta a punta. |
| ENG-027 | analítica | propuesto | Vigilancia de un modelo. |

ENG-023 se desarrolla abajo; los demás, cuando se implementen.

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
