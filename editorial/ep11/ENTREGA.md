# EP11: preparación de revisión humana y externa

## Ronda vigente: EP11-620ab62-20270101

Preparada el 1 de enero de 2027 sobre rc13 (`620ab62`), sin participantes, revisiones ni mensajes
enviados. Sustituye a la ronda de rc2, conservada en
[historico](historico/EP11-10a1601-20261102/LEEME.md). Identidad y huellas en `protocolo.json` y
`paquete.json`.

Qué cambia para quien revisa:

- Las [tarjetas](TAREAS.md) explican cada tarea paso a paso. Antes no decían qué era C2, qué
  referencias cribar ni qué órdenes ejecutar.
- El paquete añade `CRIBADO-REFERENCIAS.csv`, derivado de `referencias.bib` del mismo commit, y la
  rúbrica de revisión técnica.
- Las órdenes del nivel 1 de réplica se probaron en un clon limpio de rc13 en este equipo: 56 y 122
  pruebas superadas. No es una réplica externa.
- [Hoja de decisión](HOJA-DE-DECISION.md) e [invitaciones](INVITACIONES.md) para la coordinación;
  no van dentro del ZIP.

Todo lo que sigue describe la primera preparación, del 2 de noviembre de 2026 sobre rc2. Su flujo
de aceptación sigue vigente; sus huellas y rutas son históricas.

Fecha: 2 de noviembre de 2026. Estado: preparada, sin participantes ni revisiones
recibidas en esta ronda. Propuesta independiente; no es aceptación de publicación.

## Alcance y autoridad

Se utiliza la candidata documental de EP10, commit
`10a16014bc4972a560f3ff54479fb74d992975ea` y ZIP interior SHA-256
`7a7f93b29b727bca669ad3905cb7beb0e3792da416c36709d25ace5e35138c65`.
No se modifica Core 1.0, no se recompilan los PDF, no se ejecutan experimentos
nuevos y no se reutilizan respuestas históricas como participantes de esta ronda.
No se consulta ni ejecuta GitHub Actions, ni se hacen envíos remotos.

El protocolo PC9 y los de `specification/phase-18/` se conservan como antecedentes.
EP11 añade recepción y aceptación trazables. El antiguo requisito PC9 de CI no es
una puerta vigente: EP10 adoptó comprobación local por instrucción del autor.

## Material preparado

- [Guía para revisores](GUIA-REVISORES.md), [tarjetas de tareas](TAREAS.md) y formulario
  vacío vinculado a los bytes exactos de la candidata. Se añade un formulario
  sencillo para personas que no escriben JSON; una transcripción conserva el original.
- [Guía de coordinación](GUIA-COORDINACION.md), plantillas de plan, decisión de
  recepción y decisiones por puerta. Ninguna plantilla equivale a aprobación.
- `prepare.py`: verifica EP10 y crea un paquete para entrega manual con los seis
  PDF y lectores originales dentro del ZIP interior, Core congelado y licencias.
- `review.py`: valida respuestas, originales adjuntos, decisiones y planes sin
  ejecutar su contenido. Los archivos humanos se conservan privadamente.
- `estado.json`: matriz inicial derivada de un buzón explícito y vacío; cero
  participantes y cero aceptaciones, sin identidad o independencia autenticadas
  por software. `paquete.json` registra la huella del ZIP de entrega.

El ZIP para revisores excluye decisiones de coordinación, consentimientos,
respuestas históricas y claves de correspondencia. El paquete interior es
exactamente el verificado por EP10; los documentos no se regeneraron.

## Flujo de aceptación

1. Coordinación humana acuerda perfiles, muestra, tareas, criterios, tiempo,
   custodia, retiro y consentimiento antes de comenzar. No hay reclutamiento
   automático ni aceptación institucional presupuesta.
2. Cada persona entrega `respuesta.json` y archivos originales por un canal
   privado. Se conserva asistencia, conflictos, fallos, bloqueos y abandonos.
3. La recepción valida ronda, candidata, tiempos, campos, rutas, tamaño y SHA-256.
   Sin decisión humana sigue pendiente, aunque el JSON esté completo.
4. Una decisión de coordinación debe identificar los bytes exactos de respuesta,
   razón, responsable y acta de comprobación original. Una marca `human` o varios
   checkboxes no autentican a nadie. IA y simulaciones no se cuentan como humanos.
5. La aceptación de una tarea requiere plan anterior, tamaño acordado, respuestas
   aceptadas de personas codificadas distintas, criterio evaluado y acta humana.
   Se conservan hallazgos y retests. Los bloqueantes necesitan resolución; un
   riesgo crítico no se acepta mediante una simple declaración de riesgo residual.
6. Doble cribado exige dos personas, cobertura común y adjudicación documentada
   de desacuerdos. La transferencia asistida se distingue de la no asistida.
7. Cambiar los bytes invalida su aceptación anterior: exige candidata o ronda
   nueva. Aceptar un ámbito no cierra tareas no evaluadas ni autoriza publicación.

El programa implementa una ruta real de aceptación, además de rechazos; no está
programado para rechazar toda evidencia. La decisión humana sigue siendo
responsabilidad de quien la realiza y conserva sus comprobantes. No se puede
probar identidad, consentimiento ni independencia solo mediante este software.

## Pruebas

`make verificar-ep11` ejecuta 30 casos unitarios y de integración locales. Prueban
recepción pendiente, aceptación trazable, huellas alteradas, simulación e IA,
asistencia, decisiones obsoletas, falta de acta, rutas externas, enlaces, fechas,
abandonos, duplicados, prerregistro tardío, hallazgos críticos, doble cribado y
adjudicación. Todos usan datos ficticios en carpetas temporales eliminadas; no son
participantes ni resultados del estudio. El caso positivo completo verifica la
aceptación de una puerta bajo entradas ficticias y no acredita revisión humana real.

```sh
make verificar-ep11
make preparar-ep11
```

La preparación falla si su carpeta de salida ya existe: evita sustituir el paquete
que recibió un revisor. Para otro corte use `prepare.py --output-dir` con una
carpeta nueva y registre sus huellas. El inventario se verifica miembro por miembro.
Los comandos de recepción y aceptación están en la guía de coordinación.

## Qué falta

La fase no está cerrada: faltan definición y aprobación humanas del plan,
participantes reales, consentimiento, ejecución de tareas, originales, decisiones,
resolución de hallazgos y aceptación del ámbito correspondiente. La réplica externa,
el estudio de comprensión y el doble cribado no se presentan como ejecutados.
EP12 conserva su autorización separada de publicación y comprobación pública.

## Resultado local conservado

La verificación general `make verificar` terminó con código 0, incluidos los
30 casos finales de EP11, el 2 de noviembre de 2026. Registro:
`output/review/ep11/verificacion-final-ep11-20261102.log`.

El paquete vigente se identifica en `paquete.json`; la segunda preparación añade
el formulario sencillo antes de que exista ninguna revisión recibida. Su SHA-256
es `1ce81d9980c2461b5bfd56e0bb606e2c90b8c337c24f0ce73c92983e751abdb7`.
Se cotejaron sus doce archivos de contenido y el manifiesto, así como la huella
exacta del ZIP documental interior. La primera preparación se conserva como
histórica y está señalada como sustituida; no se sobrescribió.

El estado real sigue siendo cero entregas y cero aceptaciones. No se enviaron
mensajes ni se subieron archivos al remoto. El paso humano inmediato consiste en
completar el plan, acordar consentimiento y asignar tareas antes de entregar los
materiales para su ejecución. Las salidas con datos reales se guardan privadamente.
