# Taller de datos del negocio

Taller de los contratos ENG-023 a ENG-027 de la
[fase 39](../../../specification/phase-39/README.md). Con datos sintéticos de la reserva
natural (ventas de la tienda y visitas guiadas), enseña a medir el negocio sin engañarse:
cuándo el promedio miente, qué hacer con los faltantes y cuándo un cambio es solo ruido.
Las olas siguientes del plan agregan experimentos, pronóstico, un modelo predictivo y su
vigilancia.

Guías paso a paso: [Medir el negocio](../../../manuales/49-medir-el-negocio.md) ,
[Experimentos de producto](../../../manuales/50-experimentos-de-producto.md) ,
[Pronosticar la demanda](../../../manuales/51-pronosticar-la-demanda.md),
[Modelo predictivo de punta a punta](../../../manuales/52-modelo-predictivo-de-punta-a-punta.md),
[Vigilar un modelo](../../../manuales/53-vigilar-un-modelo.md) y
[Algoritmos desde cero](../../../manuales/54-algoritmos-desde-cero.md).

Desde la raíz de COBRIA, con Node.js 22.13 o superior y sin paquetes externos:

```sh
npm test --prefix replication/examples/datos-c12
npm start --prefix replication/examples/datos-c12
```

No usa red ni escribe archivos. Los datos se regeneran iguales con la misma semilla.

## Mapa de archivos

| Archivo | Qué hace | Límite |
|---|---|---|
| `azar.mjs` | `crearAzar(semilla)`: uniforme, entero, normal, lognormal, Poisson y remuestreo | No es criptográfico |
| `datos.mjs` | `ventasTienda` (montos con cola larga y faltantes como `null`) y `visitasDiarias` (personas por día con fin de semana y tendencia opcional) y `reservasSinteticas` (reservas con cancelación, faltantes y un cambio opcional del mundo) | Datos sintéticos; no describen a nadie |
| `describir.mjs` | `describir`, `percentil`, `total`, `publicarMetrica` y `soloPromedio`: mediana, percentiles, DAM, atípicos, faltantes aparte y métrica declarada | La regla de cola larga (media mayor que 1,2 veces la mediana) es didáctica |
| `incertidumbre.mjs` | `errorEstandar`, `bootstrap`, `compararPeriodos`, `anunciarCambio` y `simularRegresionALaMedia` | Supone observaciones independientes |
| `experimento.mjs` | `registrarExperimento`, `tamanoMuestra`, `asignar` (hash estable), `revisarTamanos`, `permutacion`, `analizar`, `holm` y `simularMirarAntes` | Regla de parada fija y dos grupos parejos; no sustituye a un estadístico |
| `pronostico.mjs` | Líneas base (`ingenuo`, `estacional`, `mediaGlobal`), `regresion` con tendencia y fin de semana, `validarEnElTiempo`, `compararConBase`, `pronosticar` con intervalo y `crearBitacoraPronostico` | Series cortas y sintéticas; sin feriados ni clima |
| `modelo.mjs` | `particionar` (prueba sellada de un uso), `ajustarPreparacion`, `reglaSimple`, `logistica`, `perdidaLog`, `validacionCruzada`, `elegirModelo`, `elegirUmbral` por costos y `calidadPorGrupo` | Regresión logística escrita a mano; no compite con bibliotecas |
| `vigilancia.mjs` | `psi`, `cortesDe` y `crearVigilancia`: deriva de entradas, error real, revisión humana y vuelta a la línea base | Sin datos de producción |
| `demo.mjs` | Recorrido con salida JSON | |
| `calibracion.mjs` | `curvaDeCalibracion`, `errorDeCalibracion`, `brier`, `ajustarPrevalencia`, `pruebaContrafactual` y `explicar` (aporte por variable) | Solo para la logística del taller |
| `supervivencia.mjs` | `kaplanMeier` con censura y `tasaIngenua` para comparar | Sin covariables |
| `desde-cero/` | `regresion` (fórmula y descenso de gradiente), `vecinos` (con estandarización), `bayes` (ingenuo, con suavizado y logaritmos), `kmedias` (con semilla) y `arbol` (entropía y profundidad) | Didácticos y sin optimizar; para trabajo real se usa una biblioteca |
| `test/` | 44 pruebas: un caso aceptado y uno adverso por mecanismo | |

## Códigos de error

| Código | Cuándo |
|---|---|
| `SEED_REQUIRED` | Se pidió azar sin semilla |
| `METRIC_VALUE_INVALID` | Un valor no es número ni faltante |
| `METRIC_DECLARATION_INCOMPLETE` | Falta unidad, población, período o el trato de faltantes o atípicos |
| `METRIC_NO_DATA` | No hay valores presentes |
| `METRIC_INTERVAL_REQUIRED` | Una cifra de muestra sin intervalo |
| `METRIC_TAIL_WITHOUT_MEDIAN` | Solo el promedio de una métrica con cola larga |
| `METRIC_SAMPLE_TOO_SMALL` | Muy pocos valores para el error estándar o el bootstrap |
| `METRIC_CHANGE_WITHIN_NOISE` | El intervalo de la diferencia incluye el cero |
| `EXP_REGISTRATION_INCOMPLETE` | Falta hipótesis, métrica, protección, unidad, duración o regla de parada |
| `EXP_STOPPING_RULE_UNSUPPORTED`, `EXP_EFFECT_INVALID`, `EXP_PROBABILITY_INVALID` | Regla de parada, efecto o probabilidad no admitidos |
| `EXP_NOT_REGISTERED` | Se intentó analizar sin registro previo |
| `EXP_EARLY_LOOK` | Se miró antes de cumplir la duración |
| `EXP_SAMPLE_INCOMPLETE` | Un grupo no alcanzó el tamaño calculado |
| `EXP_SAMPLE_RATIO_MISMATCH` | Los grupos no tienen el tamaño esperado |
| `FORECAST_NOT_BETTER_THAN_BASELINE` | El modelo no supera a la línea base en la validación en el tiempo |
| `FORECAST_OUT_OF_RANGE` | Se pidió un día fuera del horizonte validado |
| `MODEL_TEST_REUSED`, `MODEL_TEST_REASON_REQUIRED` | La prueba se abre una vez y con motivo |
| `MODEL_NOT_BETTER_THAN_BASELINE` | El modelo no supera a la regla simple |
| `MODEL_COSTS_REQUIRED` | Falta el costo de algún tipo de error |
| `MONITOR_BASELINE_REQUIRED`, `MONITOR_THRESHOLD_REQUIRED` | Vigilancia sin línea base o sin umbral |
| `MONITOR_NO_PREDICTIONS` | Llegó la verdad de filas sin predicción registrada |
| `MONITOR_DECISION_REQUIRED` | Volver a la línea base sin persona o sin motivo |
| `FORECAST_SERIES_TOO_SHORT`, `FORECAST_SINGULAR`, `FORECAST_NOT_REGISTERED` | Serie corta, variables redundantes o dato real sin pronóstico |

## Qué no demuestra

Nada de esto usa datos reales. Los intervalos suponen observaciones independientes; con
compras agrupadas por persona o días seguidos que se parecen, salen demasiado estrechos. No
reemplaza la revisión de un estadístico en decisiones de alto impacto.
