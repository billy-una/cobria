# Un modelo predictivo de punta a punta: que sirva, no que impresione

La reserva quiere saber qué reservas se van a cancelar para llamar antes a esas personas.
Entrenar un modelo es lo fácil. Lo difícil es saber si sirve: si gana a una regla que
cualquiera escribiría en una línea, si su cifra de calidad es honesta, si el umbral tiene
sentido para el negocio y si funciona igual para todos. Esta guía recorre el camino
completo con 1200 reservas sintéticas.

Responsable: Billy Jak Cordero Porras. Versión local: 0.1.0, propuesta independiente.
Contrato: [ENG-026](../specification/phase-39/REQUISITOS.md). Taller:
[`datos-c12`](../replication/examples/datos-c12/README.md), módulo `modelo.mjs`. Supone los
manuales [32](32-analitica-e-ia-con-procedencia.md) y [49](49-medir-el-negocio.md), y se
suma a la política de `specification/analytics-ai/`. Esta guía no amplía Core 1.0.

## Abrir y probar

```sh
node --test replication/examples/datos-c12/test/modelo.test.mjs
npm start --prefix replication/examples/datos-c12
make verificar-fase-39
```

## 1. Antes de entrenar: regla simple y prueba apartada

En los datos se cancela el 22,67 % de las reservas. Antes de cualquier modelo hay dos cosas:

- **Una regla simple.** `reglaSimple` usa la tasa de cancelación con y sin depósito. Si un
  modelo no le gana, no vale su complejidad.
- **Una partición de prueba apartada.** `particionar` separa las 240 reservas más recientes
  (si hay fechas, la prueba es el futuro, nunca una muestra al azar; manual 32). La prueba
  se entrega sellada: `abrir` exige un motivo y funciona **una sola vez**. Mirarla para
  decidir algo y volver a mirarla la convierte en entrenamiento, y su cifra deja de ser
  honesta. La segunda vez falla con `MODEL_TEST_REUSED`.

## 2. Preparar los datos solo con lo que se aprende

El 4 % de las reservas no tiene anticipación registrada. `ajustarPreparacion` aprende,
**solo con el entrenamiento**:

- la mediana para rellenar faltantes, y una columna que marca que faltaba (el hecho de
  faltar puede predecir algo);
- la media y la desviación para escalar las variables numéricas;
- las categorías de canal vistas, convertidas en columnas de 0 y 1.

Si la mediana se calculara con todos los datos, la prueba ya habría influido en el modelo.
Un canal que no apareció en el entrenamiento queda en ceros y `categoriaNueva` lo señala:
no se inventa cómo tratarlo.

## 3. Elegir con validación cruzada

`validacionCruzada` parte el entrenamiento en cinco y, cinco veces, ajusta con cuatro partes
y mide con la quinta. Cada vez se vuelve a aprender la preparación. La medida es la
**pérdida logarítmica**, que castiga estar muy seguro y equivocado (menor es mejor):

| Candidato | Pérdida en validación cruzada |
|---|---|
| Regla del depósito (línea base) | 0,5051 |
| Logística con regularización 0,01 | 0,4909 |
| Logística con regularización 1 | 0,5255 |

`elegirModelo` toma el mejor y lo adopta solo si supera a la línea base. Un «modelo» que
siempre dice 50 % falla con `MODEL_NOT_BETTER_THAN_BASELINE`. Con regularización 1, el
modelo queda demasiado rígido y pierde contra la regla: regularizar mucho también es un
error. El caso contrario, un modelo que memoriza el entrenamiento, se ve igual en la
validación cruzada: mejora en entrenamiento y empeora al validar.

Recién al final se abre la prueba: 0,5252 para el modelo y 0,5347 para la regla. El modelo
gana, pero por poco. Es una cifra honesta y conviene decirla así.

**Leer el modelo.** Los pesos tienen la dirección esperada: el depósito baja la
cancelación (−0,98), reservar con mucha anticipación la sube (0,31) y el canal agencia
cancela más que la web. Un peso con signo absurdo indica un problema en los datos.

## 4. El umbral sale de los costos

El modelo da una probabilidad, y alguien decide a partir de cuánto se llama a la persona.
`elegirUmbral` prueba umbrales y se queda con el de menor costo total:

| Costos | Umbral | Cancelaciones detectadas de 59 | Llamadas innecesarias |
|---|---|---|---|
| Iguales | 0,54 | 3 | 0 |
| Perder una cancelación cuesta 5 veces más | 0,13 | 54 | 130 |

Con costos iguales, casi nunca vale la pena llamar. Si perder una reserva cuesta mucho más
que una llamada, conviene llamar a muchas personas. El umbral de 0,5 «por costumbre» no es
neutral: supone costos iguales sin decirlo.

## 5. Calidad por grupo

`calidadPorGrupo` publica precisión, recuperación y error por canal. Con umbral 0,3, el
modelo detecta el 58 % de las cancelaciones de agencia, pero solo el 16 % de las de
teléfono, frente al 25 % global. Con una tolerancia de 0,05, teléfono queda señalado. Eso
no se arregla escondiéndolo: se investiga si faltan señales para ese canal y se decide, con
el negocio, si el modelo se usa igual para todos.

## 6. Calibración, contrafactual y explicación

Esta sección viene de la fase 40 (H24). Usa `calibracion.mjs`.

- **Calibración.** Si el modelo dice 30 %, ¿se cancelan 3 de cada 10? La curva de
  calibración compara, por tramos, lo predicho con lo observado; el error de calibración
  del modelo es menor que 0,1. Un modelo que siempre dice 90 % puede ordenar bien y estar
  mal calibrado: su error pasa de 0,5 y su puntuación de Brier empeora.
- **Prevalencia.** Si en temporada alta la proporción de cancelaciones sube de 23 % a 40 %
  y la relación con las variables no cambia, `ajustarPrevalencia` corrige las chances sin
  reentrenar.
- **Prueba contrafactual.** Se cambia solo el canal de cada reserva y se cuentan las
  decisiones que cambian: 127 de 480. El canal decide por sí solo. Un modelo entrenado sin
  canal no cambia ninguna, aunque podría seguir tratando distinto a un grupo por otras
  variables que lo representen.
- **Explicación local.** `explicar` dice cuánto aporta cada variable a una decisión,
  respecto de la reserva promedio. Para una reserva por agencia con depósito y 120 días de
  anticipación, la anticipación es lo que más pesa y el depósito resta. Los aportes suman
  exactamente la diferencia con la fila promedio.

## Caso adverso y recuperación

Un modelo se anunció con «90 % de acierto». Al revisar, la cifra salía de la misma partición
con la que se ajustó el umbral, y con un 77 % de reservas que no se cancelan, decir siempre
«no cancela» ya da 77 %. Primero se retira la cifra. Después se aparta una prueba nueva con
datos posteriores y se compara contra la regla simple con pérdida logarítmica. Para
cerrar, se publica el resultado honesto y por grupo.

## Tu ejercicio

Un equipo normaliza todas las reservas (entrenamiento y prueba juntas), elige el modelo
mirando la prueba en cada cambio, usa el umbral 0,5 y publica solo la exactitud global.
¿Qué cambiarías?

## Solución explicada

Hay cuatro problemas:

- **Normalizar con todos los datos** filtra información de la prueba: la preparación se
  aprende solo con entrenamiento.
- **Mirar la prueba en cada cambio** la gasta: se elige con validación cruzada y la prueba
  se abre una vez, al final.
- **El umbral 0,5** supone costos iguales: se declaran los costos y se elige el umbral.
- **La exactitud global** esconde la clase rara y los grupos mal atendidos: se publican
  pérdida logarítmica, recuperación y calidad por grupo, siempre frente a la regla simple.

## Límites

Regresión logística escrita a mano, datos sintéticos y un solo atributo de grupo. El
modelo apenas supera a la regla: es un taller, no un caso de éxito. Para un modelo que
afecta a personas, la política de `specification/analytics-ai/` y la revisión humana
siguen mandando.
