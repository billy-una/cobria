# Pendientes y siguiente paquete de evaluación

**Estado al 4 de noviembre de 2026:** ELW21-P2 es una propuesta sin aprobar. No hay
participantes, consentimientos, sesiones ni resultados. La evaluación no ha comenzado.
Este archivo no forma parte de ningún ZIP y no aprueba nada.

**Actualización del 5 de diciembre de 2026:** Billy decidió que las sesiones usen el material
de rc8. Ver [BORRADOR-RC8.md](BORRADOR-RC8.md), que propone tareas nuevas y redacciones para estos puntos.

**Actualización del 1 de enero de 2027:** el material propuesto pasa a rc13, en
[BORRADOR-RC13.md](BORRADOR-RC13.md), y los puntos de abajo se responden en la
[hoja de decisión](../ep11/HOJA-DE-DECISION.md). Los ZIP de P1 y P2 ya no existen en este equipo:
la orden del paso 3 que extrae el libro de P2 no funciona y `make verificar-paquetes-evaluacion`
falla por esa causa. Para P3 el libro sale del ZIP de EP10, como explica el borrador.

## Decisiones pendientes de Billy

Todos los puntos están **pendientes**. Los valores reales y las actas se guardan fuera de Git;
en el repositorio solo se anotan, si se decide, una referencia y su huella.

| # | Decisión | Estado | Qué debe quedar resuelto | Evidencia, fuera de Git |
|---|---|---|---|---|
| 1 | Canal privado de consultas y retiro | Pendiente | Medio concreto y quién lo atiende | Acta |
| 2 | Revisión de privacidad | Pendiente | Normativa aplicable revisada por quien corresponda | Nota de revisión |
| 3 | Revisión institucional o ética | Pendiente | Si se requiere o no, y por qué; si se requiere, su resultado | Respuesta del órgano o justificación razonada |
| 4 | Fecha de eliminación de cada sesión | Pendiente | Regla para fijarla y fecha concreta por sesión | Registro privado de sesión |
| 5 | Aprobación operativa del protocolo | Pendiente | Decisión explícita, con fecha y zona horaria | Acta original y su SHA-256 |
| 6 | Ubicación cifrada fuera de Git | Pendiente | Volumen creado y persona con acceso | Prueba de restauración fechada |
| 7 | Tamaño, perfiles y órdenes del piloto | Pendiente | Confirmar o cambiar lo propuesto en `identidad.json`: 6 + 2 sesiones; 4 y 2 perfiles; 3 sesiones por orden | Acta |
| 8 | Texto final del consentimiento | Pendiente | Revisar campos en blanco y lo siguiente | Versión aprobada en el acta |

**Sobre el punto 8.** `CONSENTIMIENTO-PROPUESTO.md` en P2 dice «evaluación independiente, sin
aval institucional» y también que no es una revisión independiente. Una persona puede
confundirlo. Billy debe elegir la redacción final; requiere una identidad nueva.

Antes de aceptar una puerta EP11 hará falta también el `plan.json` real de EP11. Preparar el
paquete no cumple ese requisito.

## Qué tarea corresponde a quién

| Tarea | Quién | Puede hacerse en el repositorio |
|---|---|---|
| Decidir y aprobar los puntos 1–8 | Billy | No |
| Determinar si aplica revisión institucional, ética o legal | Billy, con la instancia que corresponda | No |
| Sesiones de libro, web y accesibilidad | Participantes reales, con consentimiento | No |
| Revisión técnica y editorial, doble cribado, réplica y transferencia | Personas independientes del diseño | No |
| Generar y comprobar bytes de un paquete | Billy, o por orden expresa suya | Sí; no es aprobación |

## Estado técnico medido

Registro: [REPRODUCCION-P1-P2.json](REPRODUCCION-P1-P2.json).

- **P1:** clon limpio del commit `3968ad0`; ZIP y recibo idénticos byte a byte.
- **P2:** sus fuentes se fijaron en el commit local `0900b33`, rama `elw21-p2-fuentes`, sin push.
  Los ZIP se reprodujeron byte a byte desde un clon limpio de ese commit; el recibo externo
  difiere porque añade dos claves. Necesita además el libro, que no está en Git.
  Detalle: [FUENTES-P2.md](FUENTES-P2.md).

## Procedimiento para el siguiente paquete

**No ejecutar hasta** tener los puntos 1–8 resueltos y una orden explícita de Billy para
confirmar y generar. Generar no autoriza distribuir: el paquete se queda sin entregar hasta
que Billy lo revise y lo apruebe en su acta. `ELW21-P3` y las rutas son ejemplos.

### 1. Conservar P2 y preparar la identidad nueva

1. Copiar `identidad.json`, `paquete.json` y `VERIFICACION-P2.json` a `historico/ELW21-P2/`, sin cambiarlos.
2. Aplicar a las fuentes solo lo que Billy decidió.
3. En `identidad.json`, poner `supplementId` nuevo, `supersedes` con el anterior y `preparedOn`
   con la fecha real. Mantener `planApproved: false` salvo decisión registrada.
4. Actualizar el identificador en `aprobacion-plan-plantilla.json` y `GUIA-COORDINACION.md`.
5. Dejar `paquete.json` con el registro de P2: el de P3 no existe hasta generarlo.

### 2. Fijar la fuente en un commit

Con autorización expresa, confirmar en Git sin hacer push. Comprobar:

```bash
make verificar
```

```bash
git status --porcelain
```

La segunda salida debe estar vacía. Anotar el SHA como `COMMIT_FUENTE`.

### 3. Obtener el libro fijado

El libro no está en Git. No usar `sitio/public/downloads/COBRIA-libro-web.pdf`: esa copia local
tiene otra huella. Extraerlo de un ZIP conservado, fuera del repositorio:

```bash
unzip -p output/review/evaluacion-libro-web/ELW21-P2-20261104/COBRIA-evaluacion-participantes-ELW21-P2.zip libro/COBRIA-libro-web.pdf > /ruta/temporal/COBRIA-libro-web.pdf
```

Debe coincidir con `book.sha256` de `identidad.json`; el generador lo rechaza si no.

### 4. Generar dos veces desde un clon limpio

```bash
git clone --no-hardlinks /ruta/al/repositorio/COBRIA /ruta/temporal/clon
```

```bash
git -C /ruta/temporal/clon checkout COMMIT_FUENTE
```

Desde `/ruta/temporal/clon`:

```bash
python3 editorial/evaluacion-libro-web/preparar.py --book /ruta/temporal/COBRIA-libro-web.pdf --output /ruta/temporal/salida-1 --require-clean
```

```bash
python3 editorial/evaluacion-libro-web/preparar.py --book /ruta/temporal/COBRIA-libro-web.pdf --output /ruta/temporal/salida-2 --require-clean
```

```bash
diff -r /ruta/temporal/salida-1 /ruta/temporal/salida-2
```

```bash
python3 editorial/evaluacion-libro-web/verificar_paquete.py --folder /ruta/temporal/salida-1 --record /ruta/temporal/salida-1/RECIBO.json
```

`--require-clean` falla si hay cambios, y el generador rechaza bytes distintos bajo una
identidad ya sellada. El recibo guarda `sourceCommit` y `sourceTreeClean`.

### 5. Registrar sin sustituir

1. Copiar `salida-1` a una carpeta nueva de `output/review/evaluacion-libro-web/`; nunca sobre P1 o P2.
2. Copiar su `RECIBO.json` a `paquete.json` y añadir la carpeta a `verificar-paquetes-evaluacion`.
3. Registrar comandos y resultados, y confirmar esos registros si hay autorización.
4. Repetir la generación desde el commit de registro: los ZIP deben seguir iguales.

### Límites

Esto demuestra reproducción en la misma computadora, no réplica externa. Otra versión de
zlib podría cambiar los bytes del ZIP: en ese caso se comparan las huellas de `MANIFIESTO.json`
y se registra la diferencia. Las herramientas solo necesitan Git y Python estándar. Los ZIP
están en una carpeta ignorada: solo existen en esta computadora salvo copia aparte.
