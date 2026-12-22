# Taller de datos del negocio

Taller de los contratos ENG-023 a ENG-027 de la
[fase 39](../../../specification/phase-39/README.md). Con datos sintéticos de la reserva
natural (ventas de la tienda y visitas guiadas), enseña a medir el negocio sin engañarse:
cuándo el promedio miente, qué hacer con los faltantes y cuándo un cambio es solo ruido.
Las olas siguientes del plan agregan experimentos, pronóstico, un modelo predictivo y su
vigilancia.

Guía paso a paso: [Medir el negocio](../../../manuales/49-medir-el-negocio.md).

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
| `datos.mjs` | `ventasTienda` (montos con cola larga y faltantes como `null`) y `visitasDiarias` (personas por día con fin de semana) | Datos sintéticos; no describen a nadie |
| `describir.mjs` | `describir`, `percentil`, `total`, `publicarMetrica` y `soloPromedio`: mediana, percentiles, DAM, atípicos, faltantes aparte y métrica declarada | La regla de cola larga (media mayor que 1,2 veces la mediana) es didáctica |
| `incertidumbre.mjs` | `errorEstandar`, `bootstrap`, `compararPeriodos`, `anunciarCambio` y `simularRegresionALaMedia` | Supone observaciones independientes |
| `demo.mjs` | Recorrido con salida JSON | |
| `test/` | 10 pruebas: un caso aceptado y uno adverso por mecanismo | |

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

## Qué no demuestra

Nada de esto usa datos reales. Los intervalos suponen observaciones independientes; con
compras agrupadas por persona o días seguidos que se parecen, salen demasiado estrechos. No
reemplaza la revisión de un estadístico en decisiones de alto impacto.
