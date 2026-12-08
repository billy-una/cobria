# Crear el roadmap de un proyecto

Un roadmap dice qué se hace, en qué orden, por qué ese orden, cuándo está terminado cada
paso y cómo se deshace si sale mal. Esta guía enseña a construirlo desde una medición y a
comprobar que esté completo con una herramienta de COBRIA.

Responsable: Billy Jak Cordero Porras. Versión local: 0.1.0, propuesta independiente.
Contrato: [ENG-014](../specification/phase-37/REQUISITOS.md#eng-014--roadmap-de-un-proyecto).
Esta guía no amplía Core 1.0.

## El problema

La aplicación de guardaparques de una reserva natural recibe quejas: «va lenta» y «vi
patrullas de otra reserva». Alguien escribe una lista: «optimizar mapa, revisar permisos,
mejorar diseño». Tres meses después nadie sabe si el mapa mejoró, el permiso sigue roto y
el diseño cambió dos veces. A la lista le faltaba todo lo que permite decidir y comprobar.

## Las siete partes

| Parte | Pregunta que responde | Señal de que falta |
|---|---|---|
| Diagnóstico medido | ¿Qué pasa hoy, medido cómo y cuándo? | «Va lento» sin cifra ni fecha |
| Hallazgos priorizados | ¿Qué problemas hay y cuáles bloquean? | Todo es «alta prioridad» |
| Decisiones | ¿Qué debe elegir el dueño del producto? | El equipo decide alcance o gasto por su cuenta |
| Olas | ¿En qué orden y en qué lotes? | Una sola lista de cien tareas |
| Puerta y reversión | ¿Cuándo pasa un lote y cómo se deshace? | «Listo» sin prueba; sin plan si falla |
| Definición de terminado | ¿Cuándo se cierra el roadmap entero? | Nunca termina |
| Calendario y riesgos | ¿Cuándo, y qué puede salir mal? | Fechas sin riesgos, o ninguna fecha |

### Prioridades

- **P0** bloquea: un fallo de seguridad, pérdida de datos o una medición falsa sobre la
  que se está decidiendo. Se atiende primero aunque no se vea.
- **P1** afecta a usuarios o a costos de forma medible.
- **P2** es deuda que hoy no daña.

Ver patrullas de otra reserva es P0, aunque nadie se haya quejado de eso. Que el mapa
pese 2 MB es P2 si la pantalla carga en un tiempo aceptable.

## Seguir el ejemplo

1. **Medir antes de escribir.** Con las herramientas del navegador, la pantalla de
   patrullas tarda 4 s en un celular de gama baja el 1 de marzo. Una prueba negativa
   muestra que un guardaparque ve patrullas de otra reserva.
2. **Escribir hallazgos con evidencia.** Cada uno lleva un identificador para que las
   olas lo citen.

   | Id | Prioridad | Hallazgo | Evidencia |
   |---|---|---|---|
   | H1 | P0 | Un guardaparque ve patrullas de otra reserva | Prueba negativa fallida |
   | H2 | P2 | El mapa descarga 2 MB al abrir | Medición del navegador |

3. **Separar decisiones.** «¿Hay mapa sin conexión?» cambia alcance y costo: la decide el
   dueño del producto, no el equipo.
4. **Agrupar en olas.** La ola 0 corrige H1; la ola 1 atiende H2. Cada ola tiene puerta y
   reversión.

   | Ola | Prioridad | Contenido | Puerta | Reversión |
   |---|---|---|---|---|
   | 0 | P0 | Corregir H1 | Prueba negativa en verde | Volver a la versión anterior |
   | 1 | P2 | Reducir el mapa (H2) | Menos de 500 KB medidos | Restaurar el mapa completo |

5. **Cerrar con terminado, calendario y riesgos.** Si las fechas no están comprometidas,
   el calendario dice el orden y lo que depende de qué.

El ejemplo completo está en `replication/tests/phase37-roadmap.test.mjs`.

## Comprobarlo

Desde la raíz de COBRIA, con Node.js 22.13 o superior:

```sh
node replication/scripts/validar-roadmap.mjs editorial/ampliacion-ingenieria/PLAN.md
```

Un roadmap completo imprime `Roadmap completo: N hallazgos y M olas.` y sale con 0. Si
falta algo, sale con 1 y lista cada problema con un código estable, por ejemplo
`ROADMAP_WAVE_ROLLBACK_MISSING`. Con `--json` la salida es legible por otras herramientas.

## Caso adverso

Quite el «(H2)» de la ola 1. El validador responde `ROADMAP_FINDING_UNPLANNED`: el hallazgo
existe pero ninguna ola lo atiende. Es el error más común: se mide un problema, se anota y
se olvida.

El plan de la fase 37 de COBRIA no pasaba su propio validador la primera vez: le faltaban
la columna de evidencia, la reversión de cada ola y el calendario. Se corrigió antes de
cerrar el contrato.

## Alternativa y costo

Un tablero de tareas sirve para el día a día y no reemplaza al roadmap: no guarda el
diagnóstico ni las decisiones. Para una semana de trabajo basta una lista con puerta y
reversión por tarea; el roadmap completo vale cuando hay varias olas, varias personas o
decisiones de producto.

## Tu ejercicio

Escriba el roadmap de un problema real de un proyecto suyo con al menos tres hallazgos de
prioridades distintas, una decisión y dos olas. Valídelo con el script.

## Solución explicada

Un roadmap aceptable tiene una medición con fecha en el diagnóstico, un P0 en la primera
ola aunque no sea visible para usuarios, la decisión fuera de las olas y una reversión
concreta en cada ola («volver a la versión anterior» vale; «tener cuidado» no). Si el
validador lo acepta, revíselo con otra persona: el script comprueba que esté completo, no
que sea correcto.

## Límites

El validador no sabe si una evidencia es real, si una prioridad está bien elegida ni si
una puerta es suficiente. Esas preguntas exigen revisión humana.
