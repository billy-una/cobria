# Pronosticar la demanda: ganarle a la regla ingenua y decir cuánto se puede fallar

La reserva necesita saber cuántos guías llamar la semana que viene. Un modelo elegante que
pronostica peor que «el mismo día de la semana pasada» no ayuda; uno que nunca dice cuánto
puede equivocarse tampoco, porque se planifica como si fuera exacto. Esta guía enseña a
comparar un pronóstico con una línea base, a validarlo en el tiempo, a publicarlo con su
intervalo y a no usarlo más lejos de lo que se probó.

Responsable: Billy Jak Cordero Porras. Versión local: 0.1.0, propuesta independiente.
Contrato: [ENG-025](../specification/phase-39/REQUISITOS.md). Taller:
[`datos-c12`](../replication/examples/datos-c12/README.md), módulo `pronostico.mjs`.
Supone el [manual 49](49-medir-el-negocio.md). Esta guía no amplía Core 1.0.

## Abrir y probar

```sh
node --test replication/examples/datos-c12/test/pronostico.test.mjs
npm start --prefix replication/examples/datos-c12
make verificar-fase-39
```

Los datos son 84 días sintéticos de visitantes: unos 30 por día entre semana, un 60 % más
el fin de semana y una leve tendencia al alza.

## 1. Empezar por la regla ingenua

Antes de cualquier modelo hay tres reglas que no necesitan matemática:

| Regla | Qué hace |
|---|---|
| `ingenuo` | Mañana igual que hoy |
| `estacional` | Igual que el mismo día de la semana pasada |
| `mediaGlobal` | El promedio de todos los días |

Con fin de semana, la regla estacional es la línea base que hay que superar: el ingenuo
copia el viernes al sábado y el promedio mezcla sábados con martes.

## 2. Validar en el tiempo, nunca al azar

Si se mezclan los días al azar para entrenar y probar, el modelo aprende con el jueves 40
para «pronosticar» el miércoles 39: conoce el futuro y promete un error que nunca se
alcanza. `validarEnElTiempo` usa **origen móvil**: entrena con los días 1 a 28 y pronostica
del 29 al 35; después entrena hasta el 35 y pronostica del 36 al 42, y así hasta el final.
La prueba comprueba con un modelo espía que cada origen solo ve el pasado.

Con esa validación, el error absoluto medio en el taller es:

| Modelo | Error medio (personas por día) |
|---|---|
| Ingenuo | 15,88 |
| Media global | 8,73 |
| Estacional (línea base) | 6,82 |
| Regresión con tendencia y fin de semana | 5,41 |

`compararConBase` solo adopta un modelo que supera a la línea base. La media global falla
con `FORECAST_NOT_BETTER_THAN_BASELINE`; la regresión mejora un 21 % y se adopta.

## 3. Una regresión que se puede leer

La regresión ajusta `personas ≈ a + b·día + c·finDeSemana` por mínimos cuadrados. Sus
coeficientes dicen algo del negocio: unas 30 personas de base, 0,13 más cada día y unas 20
más en fin de semana. Si un coeficiente no tiene sentido (fin de semana negativo en una
reserva turística), se revisan los datos antes de usar el pronóstico.

## 4. Publicar con intervalo

`pronosticar` toma los errores de la validación y usa sus percentiles 5 y 95 para un
intervalo del 90 %. Para el lunes 85, el pronóstico es de 41,4 personas, entre 32 y 54;
para el sábado 90, de 61,9, entre 52,5 y 74,5. Para planificar guías se mira el extremo
superior, no solo el centro.

## 5. No ir más lejos de lo validado

La validación midió pronósticos a 7 días. Pedir el día 92 desde el 84 falla con
`FORECAST_OUT_OF_RANGE`. Lejos del horizonte probado, la tendencia lineal sigue subiendo
para siempre y el intervalo ya no dice nada. Para pronosticar más lejos, hay que validar
más lejos.

## 6. Registrar el error real

`crearBitacoraPronostico` guarda cada pronóstico y, cuando llega el dato, su error y si cayó
dentro del intervalo. En la semana siguiente del taller, el error medio fue 6,18 y 5 de 7
días cayeron dentro del intervalo del 90 %. Una semana es poco para juzgar. Si durante
varias semanas la cobertura queda muy por debajo del 90 %, el intervalo es demasiado
estrecho y hay que revisarlo.

## Caso adverso y recuperación

Para un feriado largo, el modelo pronosticó un día normal y llegaron el doble de visitantes.
Primero se refuerza la atención con el extremo superior de días comparables. Después se
registra el error en la bitácora. El modelo no conoce los feriados: se agrega la variable
y se vuelve a validar en el tiempo. Hasta entonces, los días feriados se excluyen del
pronóstico automático y se planifican a mano.

## Tu ejercicio

Un equipo entrena un modelo de visitantes con el 80 % de los días elegidos al azar, mide un
error de 3 personas, publica «la próxima temporada llegarán 1840 visitantes» y no lo compara
con nada. ¿Qué cambiarías?

## Solución explicada

Hay cuatro problemas:

- **La partición al azar** deja ver el futuro: se valida con origen móvil y el error será
  mayor que 3.
- **Sin línea base** no se sabe si el modelo sirve: se compara con la regla estacional y se
  adopta solo si la supera.
- **Una cifra sola** se toma como segura: se publica con su intervalo.
- **Una temporada entera** es mucho más que el horizonte validado: se valida a ese
  horizonte o se pronostica más cerca.

Además, cuando llegue la temporada, se registra el error real.

## Límites

Las series son cortas y sintéticas. El modelo es una regresión lineal con dos variables, y
el intervalo empírico sale de pocos errores. No modela feriados, clima ni eventos. Una
semana de cobertura no prueba que el intervalo esté calibrado.
