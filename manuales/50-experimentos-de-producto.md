# Experimentos de producto: probar un cambio sin engañarse

El equipo de la reserva cree que un botón «Reservar» visible sin desplazarse hará que más
personas reserven. Si lo ponen en diciembre y las reservas suben, no saben si fue el botón o
la temporada. Una prueba A/B muestra la página vieja a la mitad de los visitantes y la nueva
a la otra mitad, al mismo tiempo, y compara. Eso solo vale si todo se decide antes de
empezar. Esta guía enseña a registrar, asignar, esperar y analizar.

Responsable: Billy Jak Cordero Porras. Versión local: 0.1.0, propuesta independiente.
Contrato: [ENG-024](../specification/phase-39/REQUISITOS.md). Taller:
[`datos-c12`](../replication/examples/datos-c12/README.md), módulo `experimento.mjs`.
Supone el [manual 49](49-medir-el-negocio.md). Esta guía no amplía Core 1.0.

## Abrir y probar

```sh
node --test replication/examples/datos-c12/test/experimento.test.mjs
npm start --prefix replication/examples/datos-c12
make verificar-fase-39
```

Las cifras de esta guía salen de `npm start`, con 9000 visitantes sintéticos.

## 1. Registrar antes de empezar

`registrarExperimento` exige, antes del primer visitante:

| Dato | Ejemplo |
|---|---|
| Hipótesis | Un botón visible sin desplazarse sube la tasa de reserva |
| Métrica principal | Reservas dividido entre visitantes |
| Métricas de protección | Cancelaciones y tiempo de carga: no deben empeorar |
| Unidad de asignación | El visitante, no la visita: la misma persona ve siempre la misma página |
| Tasa base y efecto mínimo | 10 % hoy; interesa detectar 2 puntos o más |
| Duración y regla de parada | 14 días, que cubren dos fines de semana; se analiza al terminar |

Las **métricas de protección** evitan ganar en una cifra y perder en otra: un botón que sube
las reservas pero también las cancelaciones no es una mejora.

Sin registro, `analizar` falla con `EXP_NOT_REGISTERED`. El registro queda congelado: no se
cambia la métrica cuando el resultado no gusta.

## 2. Cuántas personas hacen falta

Con una tasa del 10 %, un efecto mínimo de 2 puntos, alfa 0,05 (aceptar un 5 % de falsas
alarmas) y potencia 0,8 (detectar un efecto real 8 de cada 10 veces), `tamanoMuestra` pide
**3839 personas por grupo**. Si la reserva recibe 300 visitantes al día, son unas cuatro
semanas, no dos. Ese cálculo dice antes de empezar si el experimento puede responder la
pregunta. Si no alcanza el tráfico, se busca un efecto mayor o no se hace el experimento.

## 3. Asignar siempre igual

`asignar` calcula un SHA-256 del id del experimento y del visitante y lo convierte en un
número entre 0 y 1: debajo de 0,5 va a control, arriba a tratamiento. No guarda nada y da
lo mismo en cualquier servidor, así que la misma persona ve siempre la misma página. Otro
experimento usa otro id y reparte aparte.

## 4. Revisar los tamaños antes que el resultado

Si se registraron 5000 visitantes en control y 4600 en tratamiento, algo falla: la página
nueva tarda y algunos se van antes de contar, o el registro de exposición pierde eventos.
`revisarTamanos` hace una prueba ji cuadrado contra el reparto registrado. Por debajo de
p = 0,001 hay **desbalance**, y `analizar` se detiene con `EXP_SAMPLE_RATIO_MISMATCH`. Un
resultado con grupos desbalanceados no se lee, por bueno que parezca.

## 5. No mirar antes de tiempo

La tentación es abrir el tablero cada mañana y parar cuando «ya dio». `simularMirarAntes`
lo mide con 400 experimentos A/A, donde los dos grupos son idénticos y todo resultado es
falso:

| Cómo se mira | Falsos positivos |
|---|---|
| Una vez, al terminar los 14 días | 3,5 % |
| Cada día, parando al primer p < 0,05 | 17,25 % |

Mirar cada día casi quintuplica los falsos positivos. Por eso `analizar` falla con
`EXP_EARLY_LOOK` antes del día registrado. Existen diseños secuenciales que permiten mirar
antes con una corrección; el taller no los implementa.

## 6. Analizar

`analizar` usa una **prueba de permutación**. Si el botón no hiciera nada, las etiquetas
«control» y «tratamiento» serían intercambiables. Se barajan 2000 veces y se cuenta cuántas
veces la diferencia barajada es tan grande como la observada. En el taller, con el
tratamiento reservando al 13 %, la diferencia es de 2,56 puntos y p = 0,001. Sin efecto, la
misma prueba no da significativo.

**Varias métricas.** Con cuatro métricas, alguna dará p < 0,05 por azar. `holm` ordena los
valores p y exige más a los primeros: con `[0,01; 0,04; 0,03; 0,2]` solo se sostiene la
primera.

## Caso adverso y recuperación

Un experimento se anunció como éxito y después se descubrió que el tratamiento tenía un 8 %
menos de visitantes registrados. Primero se retira el anuncio. Después se busca por qué se
perdían exposiciones: casi siempre, el código que registra la exposición corre después de
algo que falla en la variante nueva. Se corrige, se repite el experimento con un registro
nuevo y se agrega la revisión de tamaños como paso obligatorio del tablero.

## Tu ejercicio

Un equipo prueba cinco colores de botón a la vez durante tres días, mira el tablero cada
hora y declara ganador al verde, que dio p = 0,03 frente al azul. ¿Qué cambiarías?

## Solución explicada

Hay cuatro problemas:

- **Duración.** Tres días no cubren una semana completa: los visitantes de fin de semana se
  comportan distinto.
- **Mirar cada hora.** Así los falsos positivos se multiplican.
- **Comparaciones múltiples.** Con cinco colores hay diez comparaciones de a pares; un
  p = 0,03 no sobrevive la corrección de Holm.
- **Registro previo.** No se dijo antes qué efecto importaba ni cuántas personas hacían
  falta.

La corrección es registrar una sola hipótesis (el color nuevo frente al actual), calcular el
tamaño, fijar al menos 14 días y analizar una vez al final.

## Límites

El taller admite solo la regla de parada fija, dos grupos con reparto parejo y métricas por
visitante. No implementa diseños secuenciales, métricas de razón ni efectos de red entre
visitantes. Los datos son sintéticos. Un experimento con impacto alto, en dinero o en
personas, se revisa con un estadístico antes de decidir.
