# Probar con personas: objetivos medibles, sesiones reales y nada inventado

El formulario del cuaderno de la reserva pasa todas sus pruebas. Eso no dice si una guía
logra registrar una observación en el sendero, con una mano, con sol en la pantalla y con
prisa porque el colibrí se va. Eso solo se sabe mirando a personas usarlo. Esta guía enseña
a fijar objetivos que se puedan medir, a registrar una evaluación sin inventar nada y a
proteger a la persona de sus propios descuidos.

Responsable: Billy Jak Cordero Porras. Versión local: 0.1.0, propuesta independiente.
Contrato: [ENG-033](../specification/phase-40/REQUISITOS.md). Taller:
[`api-ux-c5`](../replication/examples/api-ux-c5/README.md), módulo `evaluacion.mjs`.
Continúa el [manual 30](30-api-ux-seguridad-y-privacidad.md) y el
[manual 45](45-salir-a-produccion.md). Esta guía no amplía Core 1.0.

## Abrir y probar

```sh
node --test replication/examples/api-ux-c5/test/evaluacion.test.mjs
make verificar-fase-40
```

## 1. Objetivos antes de diseñar

«Que sea fácil» no se puede comprobar. Un objetivo de usabilidad dice qué tarea, qué se
mide y cuánto basta:

| Tarea | Métrica | Umbral |
|---|---|---|
| Registrar una observación | Éxito: proporción que la completa sin ayuda | 0,8 |
| Registrar una observación | Tiempo: mediana de segundos de quienes la completan | 90 |
| Corregir la cantidad de una observación | Errores: mediana por participante | 1 |

`declararObjetivos` rechaza una métrica que no sea éxito, tiempo o errores, y un éxito
escrito como 80 en lugar de 0,8. Las tareas salen del perfil de quien usará el sistema: una
guía de campo, no el equipo de desarrollo.

## 2. Cinco personas y pensar en voz alta

Una ronda con cinco personas representativas encuentra la mayoría de los problemas graves.
Cada una hace las tareas mientras dice en voz alta lo que piensa, y quien conduce no ayuda.
Se anota si completó, cuánto tardó y cuántos errores cometió. Después se corrige y se hace
otra ronda.

`registrarSesion` exige en cada sesión:

- un **seudónimo** (P01, P02…), nunca el nombre;
- **consentimiento** registrado;
- fecha, evaluador, perfil de la persona y referencia a la **evidencia** (el acta o la
  grabación consentida).

## 3. Ningún resultado se inventa

Un informe de usabilidad escrito sin personas, o generado por un modelo de lenguaje, parece
evidencia y no lo es. `registrarSesion` rechaza cualquier origen que no sea una sesión
presencial o remota con `EVAL_SYNTHETIC_RESULT`. Los registros de ejemplo del taller, como
los de las pruebas, se marcan `ejercicio: true` y la puerta de salida los ignora. COBRIA
todavía no tiene sesiones reales con su propio taller, y lo declara como evidencia externa
pendiente.

## 4. Leer cinco resultados con cuidado

Con cuatro éxitos de cinco, la tasa es 0,8 y cumple el objetivo. Pero `contrastar` también
publica el intervalo de Wilson, que va de menos de 0,4 a más de 0,95: con cinco personas,
0,8 puede ser casi cualquier cosa. Las rondas pequeñas sirven para **encontrar problemas**,
no para medir con precisión. Para afirmar una tasa hace falta más gente (manual 49).

## 5. Si no hay personas: evaluación heurística

Cuando todavía no se puede probar con usuarios, el mínimo es una **inspección**: uno o más
evaluadores recorren la interfaz contra diez principios (estado visible, lenguaje del
dominio, control y salida, consistencia, prevenir errores, reconocer antes que recordar,
flexibilidad, diseño sobrio, recuperarse de errores y ayuda). Cada hallazgo lleva su
gravedad:

| Gravedad | Significado |
|---|---|
| 0 | No es un problema |
| 1 | Cosmético |
| 2 | Menor |
| 3 | Mayor: corregir antes de salir o decidir por escrito |
| 4 | Catastrófico: no se sale así |

Una inspección no reemplaza a las personas. Encuentra problemas distintos y no dice si la
tarea se logra.

## 6. La puerta de salida

`puertaUsabilidad` alimenta la decisión de salida del [manual 45](45-salir-a-produccion.md):

- sin evaluación registrada, **no pasa**;
- con solo una evaluación heurística, pasa en nivel **mínimo**, si ningún hallazgo mayor
  queda sin decisión;
- con sesiones, pasa en nivel **usuarios** si hay al menos cinco y se cumplen los
  objetivos;
- un hallazgo de gravedad 3 o 4 sin decisión la bloquea.

## 7. Proteger contra el descuido

`proteccionDeAccion` decide qué pide cada acción:

| Acción | Protección |
|---|---|
| Irreversible y cara (borrar la reserva entera) | Confirmar escribiendo o nombrando el objeto |
| Irreversible y barata | Confirmar |
| Reversible y cara (borrar una observación) | Hacerla y ofrecer deshacer |
| Reversible y barata | Hacerla directamente |

Preguntar «¿Está seguro?» en todo enseña a decir que sí sin leer. Deshacer protege más y
molesta menos.

## 8. Ayuda para quien usa el sistema

La ayuda se escribe para la tarea y en las palabras de quien la hace, no para la pantalla.
Aparece donde está la duda: una nota junto al campo difícil, un mensaje de error que dice
qué hacer. La página de ayuda se prueba en las mismas sesiones con personas. Si alguien la
abre y aun así no completa la tarea, es un hallazgo de la interfaz, no de la ayuda.

Esta sección viene de la fase 40 (H25): no tiene contrato ni taller.

## Caso adverso y recuperación

Tras la salida, varias guías borran observaciones por error porque el botón «Borrar» está
junto a «Guardar». Primero se agrega deshacer y se recuperan los registros desde la
bitácora. Después se registra el hallazgo con gravedad 3. Para cerrar, en la siguiente
ronda con cinco personas se comprueba que nadie borra sin querer.

## Tu ejercicio

Un equipo dice que su aplicación «tiene buena usabilidad» porque un modelo de lenguaje la
revisó, tres compañeros del equipo la probaron sin problemas y todas las pruebas pasan.
¿Qué le falta?

## Solución explicada

Le falta todo lo que se puede comprobar:

- **Objetivos medibles por tarea.**
- **Personas representativas**: los compañeros conocen el sistema y no lo son.
- **Al menos cinco por ronda.**
- **Un registro con seudónimo, consentimiento y evidencia.**

Una revisión automática puede orientar una inspección, pero no es un resultado con
personas y no se presenta como tal.

## Límites

El módulo valida y resume registros; no conduce sesiones ni reemplaza a un especialista.
Los diez principios están escritos en palabras propias del taller. Una ronda de cinco
encuentra problemas, pero no mide tasas con precisión.
