# EP12: cierre de publicación preliminar

El 2 de noviembre de 2026 se publicó **la versión 21 como candidata educativa y
preprint**, con autorización expresa del autor. COBRIA continúa siendo una propuesta
independiente, no estable y sin certificación oficial.

Sitio: https://cobria-atlas.sectagpt.chatgpt.site

## Resultado comprobado

- 51 de 51 comprobaciones HTTP anónimas aprobadas en la web pública.
- Seis PDF y seis lectores HTML verificados por tamaño y SHA-256 exactos.
- Rutas, títulos, tipos de contenido, cabeceras, caché, redirecciones y rechazos 404 comprobados.
- Archivo nativo con 416 archivos verificados antes de guardarlo en Sites.
- `make verificar` aprobado, incluidas las 40 pruebas de EP12.
- Sin consultas, ejecuciones ni envíos que activen GitHub Actions.

El cierre se limita a esta publicación preliminar. EP11 conserva cero revisiones
humanas aceptadas; no se simularon revisores, consentimientos ni evaluaciones.

## Identidades de la entrega

| Elemento | Identidad |
| --- | --- |
| Base documental canónica | `10a16014bc4972a560f3ff54479fb74d992975ea` |
| Fuente del alojamiento corregida | `1df3c372f6cf0e7ac233460735ad735e1bb6e940` |
| Versión de alojamiento | 21 |
| ID de versión | `appgprj_6a8c90f343608191bc81a55e0cc6cf34~appgver_2c1d63f28a7081918c89fd2bc5256ff1` |
| Despliegue | `appgdep_6ae90ec96fd481918dce8e1de56f74c9` |
| Carga SHA-256 | `61360ed66226a24cc67db2960340abbab4038cf51ca55920a93f135bc25269d4` |
| Archivo local SHA-256 | `35ba4ddc4f5ab98d6a0fbc6c3c237804fac31dd6c7f42286d49dc8858d3a9f65` |

La fuente documental y la fuente del alojamiento son identidades distintas. Los
PDF originales y sus copias web no se recompilaron para corregir la entrega. La
fecha de esta publicación no sustituye la fecha editorial de los documentos.

## Recuperación y fallos conservados

Se reactivó realmente el archivo guardado de la versión 18 y se comprobaron cuatro
recursos por SHA-256 y la disponibilidad y título de la portada. Después de los
intentos fallidos también se realizaron las reversiones 19→18 y 20→18. Esto prueba
la reactivación ejercida, no una evaluación exhaustiva del contenido antiguo ni
un plan completo de recuperación ante desastres. No se descargó el archivo antiguo
almacenado por el proveedor.

La versión 19 obtuvo 38/51 comprobaciones: la entrega estática directa omitía
cabeceras y modificaba el comportamiento de los lectores. La 20 obtuvo 45/51:
resolvió esa entrega, pero Cloudflare añadió JavaScript a los lectores HTML.
Ambos resultados negativos permanecen en la evidencia; no se cambiaron sus recibos.

La 21 conserva los bytes de los documentos, sirve sus URL mediante el Worker y
añade `Cache-Control: no-cache, no-transform` a los lectores. La documentación de
[Cloudflare sobre JavaScript Detections](https://developers.cloudflare.com/cloudflare-challenges/challenge-types/javascript-detections/)
explica que `no-transform` impide esa inyección. El contraste público posterior
confirmó los seis lectores byte a byte: no se eliminaron scripts del resultado
para forzar una coincidencia ni se relajó el requisito de integridad.

## Evidencia y mantenimiento

[evidencia/publicacion-20261102/CIERRE.json](evidencia/publicacion-20261102/CIERRE.json)
y el manifiesto de esa carpeta vinculan autorización, recuperación, intentos,
versión guardada y contraste público. El registro de verificación local está en
`output/review/ep12/verificacion-no-transform-20261102.log`.

Se mantienen los procedimientos de [operación](OPERACION-Y-MANTENIMIENTO.md),
`MAINTENANCE.md` y `SECURITY.md`. No se ofrece SLA ni garantía universal. No se
crearon recordatorios, tareas automáticas ni una publicación estable. Las revisiones
con personas, la réplica externa, el doble cribado y la transferencia siguen
siendo trabajo pendiente para etapas científicas posteriores.
