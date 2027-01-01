# Coordinación y aceptación de EP11

Empiece por la [hoja de decisión](HOJA-DE-DECISION.md): reúne lo que falta resolver. Los
mensajes están en [invitaciones](INVITACIONES.md).

El responsable humano conserva consentimientos, comprobantes y originales fuera
de Git. No publique identificadores reales ni reciba secretos como evidencia.
Las plantillas tienen campos vacíos: no son aprobaciones ni participantes.

## Preparar el estudio

Complete y apruebe `plan.json` antes de comenzar tareas. Defina perfiles, tamaño
por tarea, minutos, custodia, conservación, retiro y criterios de aceptación.
`sampleByTask` contiene únicamente tareas incluidas y enteros positivos.
`acceptanceCriteria` define para cada una un criterio concreto. El plan registra
quién decide, cuándo, candidata, ronda y un acta original con ruta y SHA-256.
El plan de conveniencia no permite inferencia sobre toda la población.

Las tareas omitidas siguen pendientes; no se declaran superadas por no evaluarlas.
El consentimiento y las obligaciones aplicables deben resolverse con el responsable
correspondiente antes del estudio. No se presupone una afiliación institucional.

## Recepción

Cada carpeta de envío contiene `respuesta.json`, adjuntos y, cuando exista, una
`decision.json` humana. El programa comprueba estructura, tiempos, candidata,
rutas y huellas. Sin decisión humana válida queda como recibida y pendiente.
Se conserva el original; una corrección es otra versión, no un reemplazo silencioso.
Los envíos duplicados de participante/tarea exigen adjudicar la versión vigente.

La decisión se vincula al SHA-256 del archivo de respuesta completo. Registre
`accept`, `request-changes` o `reject`, razón, código de responsable y comprobante
original de evaluación. Compruebe consentimiento, conflictos, identidad, asistencia,
independencia cuando corresponda y bytes recibidos. El software no autentica esas
comprobaciones humanas. Una referencia privada o un checkbox no las realiza.

## Aceptar una puerta

`puertas.json` contiene decisiones por tarea con la misma ronda y candidata,
respuestas exactas utilizadas, criterio prerregistrado evaluado, explicación y acta
humana original. Se exige el tamaño acordado y participantes codificados distintos.
Para hallazgos críticos o mayores se necesitan resoluciones y evidencia; un riesgo
crítico no se acepta simplemente como riesgo residual. La aceptación de un riesgo
mayor debe ser compatible con el alcance y quedar visible en las limitaciones.

Si una corrección cambia la candidata, prepare una ronda vinculada al nuevo paquete.
No etiquete como retest del mismo archivo unos bytes diferentes. Los resultados de
IA o simulaciones nunca se suman como participantes humanos. La revisión asistida
se conserva separada de la no asistida. Una aprobación individual no completa
por sí sola el estudio ni valida todas las áreas.

La herramienta puede registrar una aceptación humana completa si existen sus
entradas y archivos verificables; no rechaza incondicionalmente toda evidencia.
Pero su salida sigue siendo una decisión de coordinación declarada y trazable,
no una prueba informática de identidad o independencia. Las referencias y actas
privadas necesitan una custodia humana real.

## Comandos locales

```sh
python3 editorial/ep11/review.py recibir \
  --submission /ruta/privada/envio \
  --output output/review/ep11/recepcion.json

python3 editorial/ep11/review.py estado \
  --inbox /ruta/privada/envios \
  --coordination /ruta/privada/coordinacion \
  --output output/review/ep11/evaluacion.json
```

La coordinación va fuera del buzón de envíos. Contiene `plan.json`, `puertas.json`
y sus comprobantes. Si todavía no existen decisiones, omita `--coordination`:
se mostrará recepción pendiente, nunca una aprobación inventada.

El programa no ejecuta adjuntos ni comandos escritos por revisores. Rechaza rutas
externas, enlaces y credenciales por extensión; admite hasta 20 MiB por archivo y
50 MiB de adjuntos por envío. No es un detector exhaustivo de información personal.

La aceptación de puertas no autoriza publicación. EP12 exige una decisión aparte.

Doble cribado exige al menos dos personas, las mismas referencias y una adjudicación
con razón y archivo de evidencia cuando exista desacuerdo o incertidumbre. La
adjudicación no sustituye las dos decisiones originales. En `puertas.json` use
`adjudications`: `referenceId`, `decision`, `rationale` y `evidence` (ruta y SHA-256).

Transferencia C2 exige independencia declarada y comprobada por coordinación. Las
entregas asistidas solo pueden usarse en una puerta planificada explícitamente como
asistida mediante `assistancePolicy: {"transferencia-c2": "assisted-labelled"}`;
no se suman a transferencia sin asistencia. Réplica y cribado también conservan su
requisito de independencia. El acta humana debe revisar los hechos, no solo firmar
campos completos.

Para corregir una entrega, conserve su versión anterior en un archivo privado fuera
del buzón activo y documente la selección de la nueva versión. No elimine originales
ni mantenga dos versiones activas que cuenten como dos participantes.

La salida con respuestas reales debe mantenerse en el área privada e ignorada por
Git. El `estado.json` público inicial solo registra la preparación sin participantes;
no lo sustituya por narrativas o actas reales sin anonimización y autorización.

Para participantes que no escriben JSON, conserve `FORMULARIO-LECTURA.md` o sus
notas originales. Transcriba fielmente `respuesta.json` y añada
`recordPreparation: {"method": "coordinator-transcription", "originalDocument":
{"path": "formulario-original.md", "sha256": "HUELLA_REAL"}}`. El comprobador
exige ese archivo y su huella; no valida su contenido como una instrucción.
La asistencia durante la tarea se declara en `assistance`; preparar el formato
después no cambia retrospectivamente la tarea ni sus tiempos.

Los comandos no sobrescriben salidas existentes. Use un nombre nuevo en cada
recepción o evaluación y conserve el registro anterior; esto también evita que
una ruta de salida elegida por error reemplace un original del envío.

## Complemento preparado para libro y web

[ELW21-P2](../evaluacion-libro-web/LEEME.md) concreta tareas, rúbrica, medidas
y materiales para la evaluación editorial y de accesibilidad, pero está vinculado a rc2 y a la
versión 21 de Sites. El [borrador para rc13](../evaluacion-libro-web/BORRADOR-RC13.md) propone su
reemplazo, ELW21-P3. No cambia el estado de EP11 ni aprueba una muestra: primero se requiere
coordinación humana y un plan efectivo.
