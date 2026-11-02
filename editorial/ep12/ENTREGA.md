# EP12: preparación y comprobación de publicación

Fecha: 2 de noviembre de 2026. Estado actual: EP12 cerrada para candidata educativa y preprint, versión 21 publicada y contrastada 51/51.
Véase [el cierre público](CIERRE-PUBLICO.md).
El apartado final registra la continuación; los ensayos anteriores se conservan como históricos.
COBRIA es una propuesta independiente y candidata no estable.

## Alcance del primer ensayo (histórico)

Se preparan el inventario de carga, el contraste HTTP y las condiciones de promoción.
No se crea una versión de alojamiento, no se despliega, no se hace push y no se usa
GitHub Actions. EP11 continúa sin revisiones humanas recibidas. No se cambia Core 1.0,
no se recompilan los documentos ni se ejecutan experimentos científicos nuevos.

La candidata de referencia es `10a16014bc4972a560f3ff54479fb74d992975ea`. Su ZIP
editorial conserva la huella
`7a7f93b29b727bca669ad3905cb7beb0e3792da416c36709d25ace5e35138c65`.
Las instrucciones de publicación no autorizan por sí mismas una publicación.

## Archivos fijados

El ensayo utiliza el sitio construido en el primer clon limpio de EP10. Verifica
su commit y que las fuentes no tengan cambios ajenos al manifiesto de descargas
que genera la construcción. Fija por SHA-256 los 415 archivos de `dist/client`
y `dist/server`, incluidos el Worker y sus recursos. El inventario está en
[evidencia/10a1601/PLAN.json](evidencia/10a1601/PLAN.json).

La huella de carga es
`08582f6c70ad6efd98604d0a4c471262377bbaf44667f35311448026d0bfdde3`.
La huella del plan incluye además identidad, rutas, cabeceras esperadas y títulos
observados en el servidor local. Un cambio de carga exige otra comprobación y
una autorización que corresponda a esos bytes.

Se distinguen los originales editoriales de los PDF web optimizados. Cada una de
las seis descargas web conserva tamaño y SHA-256 propios y el vínculo comprobado
con el PDF original del ZIP de EP10. No se exige que una copia optimizada sea
idéntica al original; tampoco se afirma PDF/UA ni revisión visual humana nueva.
La fecha editorial conservada de RC2 no se presenta como fecha de un despliegue nuevo.

## Ensayo local y comprobador HTTP

`local_smoke.mjs` inicia un servidor Vinext de loopback, fija los encabezados H1 de
las 26 rutas principales y ejecuta 51 comprobaciones. Detiene su propio servidor
al terminar. Se comprobaron:

- rutas principales y títulos, sin aceptar una portada genérica como todas las páginas;
- seis lectores HTML y seis descargas PDF, por tamaño y SHA-256;
- manifiesto web exacto y relación con sus fuentes;
- cabeceras de seguridad, tipos de contenido y caché;
- ocho redirecciones dentro del mismo origen;
- cuatro rechazos 404 para rutas inexistentes u obsoletas.

El ensayo local pasó las 51 comprobaciones. Su recibo está en
[evidencia/10a1601/HTTP-LOCAL.json](evidencia/10a1601/HTTP-LOCAL.json).
No equivale a un despliegue, a una prueba distribuida ni a evaluación con tecnología
de apoyo. El comprobador también puede contrastar un origen HTTPS anónimamente:
no usa cookies ni credenciales, no sigue redirecciones y limita cada respuesta.
Su resultado solo acredita lo que observó en esa URL, no quién lo publicó.

## Consulta del alojamiento

Se consultaron únicamente metadatos mediante `get_site` y `list_site_versions`.
El servicio confirmó proyecto activo, audiencia pública y rol actual de propietario.
Existen 18 versiones guardadas; la última tiene un archivo de alojamiento registrado.
No se deduce que esa última versión sea la activa ni que una reversión esté probada.
Los metadatos conservados omiten credenciales, tokens y datos de otros visitantes.
La titularidad y audiencia deben reconfirmarse al realizar la publicación.

## Autorización y archivo nativo

`autorizacion-plantilla.json` y `alojamiento-plantilla.json` contienen valores vacíos
y una autorización falsa. No se rellenan como si fueran una aprobación real.
Una preparación solo puede pasar a publicación cuando existan:

1. Instrucción humana explícita vinculada al commit, carga, proyecto, audiencia y
   ZIP documental. Se conserva la referencia y huella del comprobante privado.
2. Para una candidata educativa, declaración expresa de propuesta independiente,
   estado no estable y todas las revisiones que siguen pendientes.
3. Para una versión estable, revisiones aplicables aceptadas para esos mismos bytes
   y una carga identificada coherentemente como estable. RC2 no puede cambiar de
   etiqueta mediante una bandera JSON.
4. Archivo nativo de Sites, commit de su repositorio de alojamiento y huella reales.
   El commit de Sites y el del repositorio canónico son identidades distintas; no
   se atribuye automáticamente el mismo SHA a dos repositorios.
5. Audiencia confirmada y una versión anterior realmente identificada, con evidencia
   de recuperación. No se usa el número 18 como supuesto destino de reversión.

El comando `evaluar` contrasta los registros y exige archivos de comprobante si el
resultado es favorable; no autentica personas ni ejecuta un despliegue. La herramienta
nativa de Sites sigue siendo necesaria para guardar y desplegar una versión real.
Sus credenciales se manejan solo en memoria y por stdin; no forman parte de archivos
ni de estos informes. La carga local se vuelve a comprobar antes de evaluar una
promoción. Un archivo agregado o cambiado impide usar el plan anterior.

## Comandos

```sh
make verificar-ep12

# Nuevo ensayo: usar otra carpeta para no sustituir la evidencia existente.
node editorial/ep12/local_smoke.mjs /ruta/al/sitio-construido /ruta/a/otra-salida

# Contraste de lectura; no publica. Usar un archivo de resultado nuevo.
python3 editorial/ep12/publication.py auditar \
  --plan editorial/ep12/evidencia/10a1601/PLAN.json \
  --base-url https://cobria-atlas.sectagpt.chatgpt.site \
  --output output/review/ep12/contraste-nuevo.json

# Solo cuando existan autorización y recibos humanos/nativos reales.
python3 editorial/ep12/publication.py evaluar \
  --plan editorial/ep12/evidencia/10a1601/PLAN.json \
  --site-root /ruta/al/sitio-construido \
  --authorization-dir /ruta/privada/ep12 \
  --output output/review/ep12/decision-nueva.json
```

La carpeta privada incluye `autorizacion.json`, `alojamiento.json` y comprobantes
originales referenciados. Las huellas de archivos se expresan en hexadecimal;
los IDs opacos del servicio se conservan exactamente como fueron devueltos.
Una evidencia completa puede superar la comprobación; no se implementa un rechazo
incondicional. Las pruebas de aceptación positiva son fixtures, no aprobaciones reales.

## Límites y pendientes

`estado.json` distingue preparación local, metadatos consultados, autorización,
reversión y observación pública. No se hace una promoción estable con revisiones
pendientes ni se oculta su estado al proponer una candidata preliminar. EP12 no
está cerrada y este informe no autoriza publicar. El mantenimiento y el procedimiento
posterior se detallan en [OPERACION-Y-MANTENIMIENTO.md](OPERACION-Y-MANTENIMIENTO.md).

## Contraste público de solo lectura

El sitio existente se consultó anónimamente después del ensayo local. Las 51
comprobaciones combinadas fallaron respecto al contrato de la candidata: hay
diferencias en encabezados y descargas, cabeceras ausentes y redirecciones o
rechazos distintos de lo previsto. Este conteo no significa que las 51 URL sean
inaccesibles: cada comprobación agrupa varias condiciones. La portada pública
sí respondió con contenido COBRIA, pero no pasó el conjunto de condiciones.

[evidencia/10a1601/HTTP-PUBLICO-LECTURA.json](evidencia/10a1601/HTTP-PUBLICO-LECTURA.json)
conserva el resultado negativo íntegro. No se sustituyeron sus fallos por el
resultado local favorable. El sitio existente permanece activo; esta tarea no
publicó la candidata ni cambió la audiencia.

## Verificación final de la preparación

`make verificar` terminó con código 0 el 2 de noviembre de 2026, incluidas las
27 pruebas de EP12. El registro está en
`output/review/ep12/verificacion-ep12-20261102.log`.

Las pruebas son fixtures sin despliegue real: cubren aceptación de preparación
limitada, rechazo de publicación sin autorización, revisiones pendientes, promoción
estable incoherente, audiencia distinta, ausencia de reversión, autorización de
otros bytes, HTTP incompleto, cabeceras, redirecciones, cambios posteriores de carga
y vínculo entre PDF web y originales. No representan revisores ni autorizaciones.

La consulta del alojamiento y el contraste público fueron de solo lectura. Se
mantienen pendientes autorización explícita, versión activa y reversión comprobadas,
archivo nativo de Sites y comprobación pública posterior al despliegue autorizado.
El requisito de revisión de EP11 no se declara realizado ni se oculta para convertir
la candidata en estable. No hubo cambios remotos, publicaciones, invitaciones,
recordatorios ni uso de GitHub Actions.

## Preparación de recuperación — continuación del 2 de noviembre

Se contrastaron las 18 versiones con sus registros de despliegue. La última
publicación exitosa registrada es la versión 18; las versiones 17, 15 y 6
fallaron. Se recuperó su fuente en un checkout local aislado y se comprobó el
commit `ea01ff8bd5ab017cd0645bf30261d7b6b8f0cb18`. No se ejecutó código antiguo.

`recovery.py` comprueba continuidad del historial, identidad de proyecto, versión
y despliegue, estados terminales, fechas y vínculo con la fuente recuperada.
Rechaza registros incompletos y evita elegir una versión fallida por ser reciente.
Las seis pruebas nuevas también distinguen fecha de publicación y número de versión.

La huella y el tamaño del archivo antiguo son declaraciones del proveedor, no
una descarga verificada. La versión 18 es una candidata de recuperación: no se
afirma identificación explícita de la versión activa ni restauración ensayada.
Los resultados están en `RECUPERACION-LECTURA.json` y `RECUPERACION-DECISION.json`
dentro de la carpeta de evidencia. No se guardó otra versión ni se publicó.

La fuente alojada contiene un script de descargas que depende de `../output/pdf`,
fuera de su repositorio autónomo. Por ello no es seguro copiar solamente la carpeta
`sitio` al alojamiento: la preparación nativa debe conservar las dependencias
y la procedencia de los documentos, o transportar la construcción congelada
con un inventario verificable. Este paso continúa pendiente.

Verificación de esta continuación: `make verificar` terminó con código 0;
EP12 pasó 33 pruebas. Registro: `output/review/ep12/verificacion-recuperacion-20261102.log`.

## Entrega autónoma y archivo nativo verificado

La dependencia de PDF externos se resuelve para esta candidata mediante un espejo
de entrega autónomo. El repositorio canónico sigue siendo `billy-una/cobria`, commit
`10a16014bc4972a560f3ff54479fb74d992975ea`. El espejo conserva la construcción
congelada y la ensambla, sin recompilar el código fuente ni optimizar otra vez los
PDF. No se presenta este ensamblado como una recompilación científica independiente.

`native.py exportar` comprueba el plan previo antes de copiar y crea una salida nueva.
El espejo contiene Worker, recursos, seis PDF, seis lectores, manifiesto de descargas,
licencias, plan y un ensamblador Node sin dependencias externas. `npm run build`
funciona sin el repositorio padre, Python, Ghostscript, instalaciones ni acceso a red.
Rechaza cambios, archivos añadidos, enlaces y copias incompletas. Las fuentes
editoriales originales permanecen en el ZIP de EP10; no se introducen registros
privados de participantes ni fuentes completas no autorizadas.

El alojamiento anterior conservaba `d1: null`. Se preservó ese campo en los metadatos
nativos; es el único archivo de la carga que difiere del plan inicial. Los 414 archivos
restantes, incluidos client, server y todos los PDF, conservan exactamente sus bytes.
Por ello hay un PLAN-NATIVO nuevo, sin sustituir el plan previo:

- Carga nativa: `18cf0da911e8ef6479a31d04de06c2cff034cf7595554fa18af903fd0641044e`.
- Fuente de alojamiento: `2d0afbab5484cec67e49157f864ca27f329cc975`.
- Archivo local: `output/review/ep12/COBRIA-EP12-nativo-20261102-v2.tar.gz`.
- Tamaño: 89 818 240 bytes. SHA-256: `f6ddee069f2bd9169449aad34b288c54428fbb4d4dad9f0e2b3fa198860e1b10`.

La herramienta de Sites sincronizó exclusivamente su repositorio de alojamiento y
construyó el archivo desde ese commit. No se hizo push al repositorio de GitHub ni
se consultó o ejecutó Actions. La primera salida incluía un auxiliar AppleDouble de
macOS y fue rechazada; la segunda se empaquetó con `COPYFILE_DISABLE=1`. No se
modificó el archivo nativo después de crearlo. El verificador independiente leyó
todas sus entradas sin extraerlas y confirmó exactamente 415 archivos por tamaño
y SHA-256, sin rutas externas, entradas duplicadas ni archivos especiales.

Después se extrajo esa carga comprobada y se ejecutó en Workers local mediante
Wrangler: las 51 comprobaciones HTTP pasaron, incluidos PDF, lectores, títulos,
cabeceras, redirecciones y 404. El proceso de prueba terminó al finalizar. No es
una prueba de producción, de red distribuida ni de accesibilidad con participantes.

Sites aceptó la fuente y el archivo y guardó la versión 19:
`appgprj_6a8c90f343608191bc81a55e0cc6cf34~appgver_bea51bd20fb881919c891002d65d0a34`.
No tiene despliegue asociado. El proveedor registra su copia en formato tar,
106 506 240 bytes y huella propia; no se confunde esa representación almacenada
con el archivo local comprimido. Ambos recibos se conservan por separado.

La versión 18 sigue siendo la última publicación exitosa observada previamente,
no la 19 recién guardada. Guardar una versión no cambia la web pública. EP12 tiene
resuelta su preparación nativa, pero su cierre público sigue pendiente de autoridad
explícita, comprobación de recuperación y contraste anónimo tras el despliegue.
EP11 continúa sin revisiones humanas aceptadas; no se declara una versión estable.

Evidencia: `PLAN-NATIVO.json`, `ARCHIVO-NATIVO-VERIFICADO.json`, `HTTP-NATIVO.json`
y `VERSION-NATIVA-GUARDADA.json`, en la carpeta de evidencia.

Cierre de la preparación nativa: `make verificar` terminó con código 0 el
2 de noviembre de 2026, incluidas las 37 pruebas de EP12. Registro:
`output/review/ep12/verificacion-nativa-20261102.log`. No se alteró Core 1.0.

## Cierre público posterior

La versión 19 fue publicada, rechazada por el contraste y revertida; ocurrió lo
mismo con la 20. La versión 21, autorizada expresamente, pasó 51/51 comprobaciones
en la web pública. [CIERRE-PUBLICO.md](CIERRE-PUBLICO.md) es el estado vigente y
conserva las identidades, correcciones, límites y recuperación ejercida. EP11 no
se declara completada y no se anuncia una versión estable.
