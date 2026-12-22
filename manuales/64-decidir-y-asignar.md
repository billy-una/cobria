# Decidir y asignar: cuentas antes que corazonadas

«Siempre falta alguien, aceptemos 14 reservas para 12 cupos.» «Pidamos las mismas capas
que la semana pasada.» «Los turnos de guías no cierran, ya veremos.» Son decisiones que
se toman todos los días con intuición. Esta guía las convierte en cuentas que se pueden
revisar: qué cuesta equivocarse, qué se supone del azar y si la idea nueva le gana de
verdad a la regla de siempre.

Responsable: Billy Jak Cordero Porras. Versión local: 0.1.0, propuesta independiente.
Contrato: [ENG-036](../specification/phase-40/REQUISITOS.md). Taller:
[`decisiones-c13`](../replication/examples/decisiones-c13/README.md). Supone los manuales
[49](49-medir-el-negocio.md) y [52](52-modelo-predictivo-de-punta-a-punta.md). Esta guía
no amplía Core 1.0.

## Abrir y probar

```sh
npm test --prefix replication/examples/decisiones-c13
npm start --prefix replication/examples/decisiones-c13
```

## 1. Declarar lo que cuesta equivocarse

Sobrevender tiene dos errores posibles, y cada uno tiene su costo:

| Error | Costo supuesto |
|---|---|
| Un cupo queda vacío | 15 000 (el precio de la visita) |
| Una persona llega y no tiene cupo | 60 000 (devolución, vale y mala experiencia) |

`declararPolitica` exige esos costos y la distribución que se supone, aquí que cada
persona llega con probabilidad 0,88, con su fuente y diciendo si es un supuesto. Sin eso,
la decisión no se puede revisar.

## 2. Valor esperado

Con 12 cupos, el costo esperado de aceptar L reservas se puede calcular con la binomial
(`costoEsperadoSobreventa`):

| Reservas aceptadas | Costo esperado |
|---|---|
| 12 (regla actual) | 21 600 |
| 13 | 22 634 |
| 14 | 44 166 |
| 16 | 128 159 |

Con una compensación cuatro veces más cara que el precio, sobrevender no conviene: cada
persona que se queda sin cupo cuesta más que varios cupos vacíos.

## 3. Simular contra la regla actual

La fórmula exacta solo existe en casos sencillos. `compararConRegla` simula las dos
políticas sobre **los mismos** escenarios: para cada uno, quién llega y quién no. Comparar
escenario por escenario reduce mucho el ruido. La simulación declara su semilla, así que se
repite exactamente, y coincide con el valor exacto a menos de 3 %.

Se adopta la política nueva solo si el intervalo al 95 % de la diferencia de costo queda
entero a su favor. Aceptar 13 sale entre 489 y 2097 **más caro** por visita: `adoptar`
falla con `POLICY_NOT_BETTER_THAN_CURRENT`.

El resultado depende de los supuestos. Si llega el 80 % y la compensación es un vale de
20 000, aceptar 14 baja el costo de 35 187 a 20 047 por visita y se adopta. La decisión no
es «sobrevender sí o no», sino qué se sabe de las llegadas y de los costos.

## 4. Reposición: la cantidad crítica

La tienda vende capas para la lluvia, con una demanda semanal Poisson de media 20. Una
capa que sobra cuesta 2000; una venta perdida, 6000. La cantidad que minimiza el costo
esperado es la que deja una probabilidad de no quedarse corto igual a
faltante / (faltante + sobrante) = 0,75. `cantidadCritica` da 23 capas. Pedir 20 «como
siempre» supone que quedarse corto y que sobre cuestan lo mismo. La simulación confirma
que 23 gana.

## 5. Asignar guías a salidas

Un día tiene cinco salidas: cada una necesita cierta cantidad de guías que hablen su
idioma. Un guía no puede estar en dos salidas a la misma hora y tiene un máximo por día.
Los guías de planta no cuestan horas extra; los de fuera cuestan 3 por salida. Así se
plantea:

- **restricciones:** idioma, horario y máximo;
- **objetivo:** el menor costo total.

`asignar` busca la asignación exacta, de costo 6, recortando las ramas que ya superan el
mejor costo encontrado. Después, `verificar`, un código distinto que no comparte nada con
el buscador, comprueba cada restricción. Si los dos no coinciden, se lanza
`ASSIGNMENT_VERIFIER_DISAGREES`: es mucho más fácil verificar una solución que
encontrarla, y por eso el verificador se escribe aparte.

## 6. Cuando no hay solución, decir por qué

Si una salida pide francés y nadie lo habla, `asignar` falla con `ASSIGNMENT_INFEASIBLE` y
`motivos` dice: «s2 necesita 1 guía con fr y solo hay 0». `explicarInfactible` busca
condiciones simples que se pueden comprobar a mano:

- una salida con menos guías aptos que los que necesita;
- una hora en la que se necesitan más guías de un idioma de los que existen;
- un día con más turnos que la capacidad total.

«No encontré solución» y «no existe solución» son afirmaciones distintas; la segunda
necesita una prueba.

## 7. Precio sombra

¿Cuánto valdría que un guía de planta hiciera una salida más? `precioSombra` relaja esa
restricción, vuelve a resolver y mide cuánto baja el costo: 3 para un guía de planta
(ahorra un guía de fuera) y 0 para uno de fuera (su máximo no está limitando nada). Dice
qué restricción conviene negociar primero.

## 8. La consulta frecuente usa su índice

La consulta «reservas del día en este ámbito» se hace cientos de veces. Sin índice, el
planificador del almacén recorre las 1000 reservas. `exigirIndices` revisa la lista de
consultas frecuentes antes de salir y falla con `QUERY_FULL_SCAN`. Con un índice por
ámbito y fecha, revisa menos de 40 y da lo mismo. Un índice por estado no sirve para esa
consulta: el índice tiene que coincidir con el filtro. En un motor real se lee su propio
plan (por ejemplo, con su orden de explicar la consulta).

## Caso adverso y recuperación

La gerencia sube la sobreventa a 14 reservas por visita porque «el mes pasado faltaron
muchas personas». En dos semanas hay seis familias sin cupo. Primero se vuelve a la regla
anterior. Después se mide la tasa real de llegada con los datos del mes y se declaran los
costos con el negocio. Para cerrar, se simula la nueva política contra la regla y se
adopta solo si gana con su intervalo.

## Tu ejercicio

La compensación baja a 30 000 y la llegada medida es 0,85. ¿Cuántas reservas conviene
aceptar? ¿Lo adoptaría solo con el valor esperado o también simularía?

## Solución explicada

Con los nuevos valores, `costoEsperadoSobreventa` da 27 000 para 12, 19 691 para 13,
22 175 para 14 y 34 207 para 15: conviene aceptar 13. Después se compara 13 con 12 en
`compararConRegla`. El valor esperado dice cuál es
mejor si los supuestos son ciertos; la simulación con intervalo dice si la ventaja es
clara o se pierde en el ruido. Y si 0,85 sale de pocas visitas, conviene repetir el
cálculo con 0,80 y 0,90 antes de decidir.

## Límites

Un solo periodo, demanda alta y llegadas independientes entre sí; un grupo familiar que
cancela junto rompe ese supuesto. La búsqueda exacta sirve para problemas pequeños; para
problemas grandes se usa un solucionador de programación entera. El almacén y su
planificador son didácticos. Las cifras son supuestos.
