# Un buscador que se puede evaluar

Los visitantes escriben en el buscador de la reserva «tukan», «qué pasa si llueve» o
«silla de ruedas». Escribir un buscador es lo fácil. Lo difícil es saber si un cambio lo
mejora: subir el promedio no basta, y una corrección que arregla una consulta puede romper
otra. Esta guía construye un buscador con BM25 y lo evalúa con juicios de relevancia
escritos antes de ejecutarlo.

Responsable: Billy Jak Cordero Porras. Versión local: 0.1.0, propuesta independiente.
Contrato: [ENG-034](../specification/phase-40/REQUISITOS.md). Taller:
[`analitica-c7`](../replication/examples/analitica-c7/README.md), módulo `buscador.mjs` y
`corpus-busqueda.json`. Continúa el [manual 32](32-analitica-e-ia-con-procedencia.md).
Esta guía no amplía Core 1.0.

## Abrir y probar

```sh
node --test replication/examples/analitica-c7/test/buscador.test.mjs
make verificar-fase-40
```

## 1. Normalizar es decidir

Antes de buscar, el texto se convierte en términos. `normalizar` declara lo que hace:

- pasa todo a minúsculas y quita las tildes, así «Colibrí» y «colibri» son lo mismo;
- quita palabras vacías como «de», «los» o «que»;
- recorta un plural simple, así «colibríes» queda en «colibri».

Cada decisión cambia los resultados. Por eso el buscador publica su `declaracion`, y
cambiarla es cambiar el buscador: se vuelve a evaluar.

## 2. Índice invertido

Recorrer todos los documentos en cada búsqueda no escala. Un **índice invertido** guarda,
para cada término, en qué documentos aparece y cuántas veces. Buscar «sendero» es leer una
sola entrada del índice.

## 3. Ordenar con BM25

No todos los términos valen igual. BM25 suma, por cada término de la consulta:

- **cuán raro es** en el corpus (idf): «heliconias» distingue más que «visita»;
- **cuántas veces aparece** en el documento, con un tope que evita premiar la repetición;
- **el largo del documento**, para no favorecer a los textos largos.

## 4. Errores de tecleo

Con tolerancia, un término de cinco letras o más que no existe en el índice se compara con
los que están a una letra de distancia. «tukan» encuentra «tucan». También pasa algo que
nadie pidió: «llueve» encuentra «lleve» («Lleve binoculares»). La tolerancia arregla una
consulta y empeora otra.

## 5. Juicios antes de mirar

Para evaluar se escriben, **antes de ejecutar ningún buscador**, consultas reales con sus
juicios: 2 si el documento responde, 1 si ayuda en parte, 0 si no sirve. El taller trae
ocho consultas en `corpus-busqueda.json`. Con ellos se calculan dos medidas:

- **Precisión en k:** de los k primeros resultados, cuántos sirven.
- **nDCG en k:** premia poner arriba lo que más sirve. Vale 1 si el orden es el ideal.

## 6. ¿Mejoró? Comparación pareada

| Buscador | nDCG@3 |
|---|---|
| Ingenuo: términos en común, sin normalizar | 0,786 |
| BM25 con normalización y tolerancia | 0,847 |

El promedio sube. Pero `compararPareado` mira consulta por consulta: 2 mejoran
(«tukan» y «cancelar reserva reembolso»), 1 empeora («qué pasa si llueve», por la
confusión con «lleve») y 5 quedan iguales. La prueba de permutación exacta da p = 0,75: la
diferencia es compatible con el azar. **No se declara mejora.** Con ocho consultas, solo
una mejora casi unánime sería significativa; lo correcto es ampliar las consultas y
corregir la tolerancia, no anunciar un 8 % más.

## 7. Buscar evidencia no es buscar páginas

El recuperador del manual 32 cita observaciones como evidencia. Ahí, una coincidencia
parcial es peligrosa: «colibri enfermo» citaba la guía del colibrí, aunque nada dice que
esté enfermo. En modo evidencia (`exigirCadaTermino`), el buscador:

- se abstiene si un término de la consulta no existe en el corpus («enfermo»);
- no cita un documento que solo coincide en un término presente en todos («cantidad»).

Medido sobre las mismas diez consultas del manual 32, sin borrar ninguna:

| | Aciertos | Falsos positivos | Falsos negativos |
|---|---|---|---|
| Recuperador actual | 6 | 1 (q9) | 1 (q10) |
| Buscador en modo evidencia | 6 | 0 | 1 (q10) |

q10, «ave pequeña que poliniza», sigue fallando: la relación entre «ave que poliniza» y
«colibrí» es de significado, y un buscador léxico no la conoce. Se deja a la vista, con su
motivo, en lugar de quitarla de los datos.

## 8. Recomendaciones

«Quienes reservaron la caminata nocturna también reservaron el sendero de ranas.» Una
recomendación se evalúa como un buscador:

- la línea base es lo más popular;
- se mide con las reservas posteriores a una fecha, que el modelo no vio (partición en el
  tiempo, [manual 52](52-modelo-predictivo-de-punta-a-punta.md)), con precisión en las
  primeras posiciones;
- se declara mejora solo si supera a la popularidad.

Hay que vigilar el círculo: lo recomendado se reserva más y parece mejor. También hay que
decir por qué se recomienda algo y no usar atributos sensibles.

Esta sección viene de la fase 40 (H25): no tiene contrato ni taller.

## Caso adverso y recuperación

Tras activar la tolerancia, el equipo celebra un nDCG más alto. Una semana después, los
visitantes que preguntan por la lluvia reciben la guía de qué llevar. Primero se busca la
consulta en la comparación pareada: es la que empeoró. Después se ajusta la tolerancia
(por ejemplo, no corregir un término que se parece a una forma verbal común). Para cerrar,
se agrega la consulta al conjunto juzgado y se vuelve a comparar.

## Tu ejercicio

Agregue al conjunto tres consultas con sus juicios, escritos antes de ejecutar: «ranas de
noche», «excursión escolar» y «mariposas». Vuelva a comparar. ¿Cambia la decisión de
declarar mejora?

## Solución explicada

Los resultados de los dos buscadores son:

| Consulta | Ingenuo | BM25 |
|---|---|---|
| ranas de noche | g06, g01, g02 | g06 |
| excursión escolar | nada | g11 |
| mariposas | g09 | g09 |

- **«ranas de noche»:** el ingenuo trae g01 y g02 porque comparten «de» y «los». BM25
  quita esas palabras vacías y deja solo la guía de las ranas.
- **«excursión escolar»:** el texto dice «escolares». El ingenuo no la encuentra; el plural
  recortado de BM25 sí.
- **«mariposas»:** los dos aciertan.

Con juicios de un solo documento por consulta, solo «excursión escolar» cambia su nDCG:
en «ranas de noche» g06 ya estaba primera en los dos, y los documentos de más no restan.
Con las 11 consultas quedan 3 que mejoran, 1 que empeora y 7 iguales, con p = 0,375:
**tampoco se declara mejora**. Lo importante es haber escrito los juicios antes de mirar
los resultados, y notar que nDCG no castiga traer documentos de más; la precisión en k sí.

## Límites

Corpus y juicios didácticos, ocho consultas y solo español. El índice vive en memoria. La
permutación exacta crece como 2 elevado al número de consultas; con muchas consultas se
usa una muestra de permutaciones.
