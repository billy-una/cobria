# Plan de cierre de la candidata COBRIA

**Fecha:** 4 de noviembre de 2026. **Base auditada:** `3968ad0` en `main` local.\
**Meta:** candidata educativa y preprint. COBRIA sigue siendo una propuesta independiente,
no estable y sin validación oficial.\
**Hallazgos y evidencia:** [auditoría del 4 de noviembre](AUDITORIA-20261104.md).

Este es el documento único de tareas pendientes. No sustituye los criterios de aceptación
de [EP0–EP12](../../archivo/registros/ROADMAP-ENTREGA-PUBLICA-COBRIA.md) ni autoriza nada: una tarea marcada
aquí no está aprobada ni ejecutada hasta que exista su evidencia de cierre.

## Estado que puede afirmarse hoy

| Afirmación | Estado | Respaldo |
|---|---|---|
| Web publicada como versión 21, candidata educativa y preprint | Cierto | [EP12](../ep12/CIERRE-PUBLICO.md); el 4-11-2026 un GET anónimo devolvió las huellas fijadas de manifiesto y libro |
| Candidata rc3 preparada (30-11-2026) | Cierto; etiqueta en origin, web sin publicar | Identidad 1.0.0-rc3 en `editorial/canonical.json` y citas; productos reconstruidos con TeX Live 2026; inspección macro de 790 páginas (registro EP9 actualizado por Billy); `make verificar` código 0. Etiqueta, envío y publicación (P1, P2) pendientes de Billy |
| Candidata rc4 preparada (30-11-2026) | Cierto; etiqueta en origin, web sin publicar | Sustituye a rc3, cuya etiqueta (`aff889a`) conserva la dependencia vulnerable y no supera la construcción pública. Identidad 1.0.0-rc4 en `1913532`; productos reconstruidos; inspección macro de 790 páginas (registro EP9 actualizado por Billy); EP10 cerrado y EP12 preparado para ese commit; `make verificar` código 0 |
| Candidata rc5 preparada (1-12-2026) | Cierto; etiqueta en origin, web sin publicar | Sustituye a rc4: aplica PC-9 (D20) y corrige cross-spawn, ws y terser. Identidad 1.0.0-rc5; inspección macro de 788 páginas (registro EP9 actualizado por Billy); EP10 cerrado y entrega v22 preparada para `088d32e`; `make verificar` código 0 |
| Candidata rc6 preparada (2/3-12-2026) | Cierto; etiqueta en origin, web sin publicar | Sustituye a rc5: añade las fichas didácticas antes/después de los 30 patrones (122 pruebas, diagramas, web en orden fijo, libro de 501 páginas). Identidad 1.0.0-rc6 en `a9922f4`; inspección macro de las páginas que cambiaron (registro EP9 actualizado por Billy); EP10 cerrado desde un árbol limpio y entrega v22 preparada para ese commit; `make verificar` código 0. Lectura humana de las fichas pendiente |
| Candidata rc7 preparada (3-12-2026) | Cierto; etiqueta en origin, web sin publicar | Sustituye a rc6: añade 21 páginas de síntomas (web `/sintomas`, enlaces en cada patrón e índice en el libro, 502 páginas). Identidad 1.0.0-rc7; inspección macro de las páginas que cambiaron (registro EP9 actualizado por Billy); `580fe1d` añade `/sintomas` a las rutas exigidas por el cierre público; EP10 cerrado desde un árbol limpio y entrega v22 preparada para ese commit; `make verificar` código 0 |
| Candidata rc8 preparada (4-12-2026) | Cierto; etiqueta en origin, web sin publicar | Sustituye a rc7: cuatro tipos de patrón según EP3 y campos propios en las 85 lecciones. Identidad 1.0.0-rc8 en `12e66b2`; inspección macro de las páginas que cambiaron (registro EP9 actualizado por Billy); EP10 cerrado desde un árbol limpio y entrega v22 preparada para ese commit; `make verificar` código 0. Lectura con personas reales pendiente |
| Candidata rc9 preparada (5-12-2026) | Cierto; etiqueta en origin, web sin publicar | Sustituye a rc8: frase en palabras simples por patrón, términos técnicos explicados en cada ficha y evidencia completa plegada. Identidad 1.0.0-rc9 en `dee9b3a`; inspección macro de las páginas que cambiaron (registro EP9 actualizado por Billy); EP10 cerrado desde un árbol limpio y entrega v22 preparada para ese commit; `make verificar` código 0. Ilustraciones (T9) y lectura con personas reales pendientes |
| Candidata rc10 preparada (6-12-2026) | Cierto; etiqueta en origin, web sin publicar | Sustituye a rc9: sitio rediseñado para principiantes (menú simple, índice de patrones, «Prepara tu equipo»), atajo de práctica por lección y guía y libro en trato de tú. Identidad 1.0.0-rc10 en `f688f4f`; inspección macro de las páginas que cambiaron (registro EP9 actualizado con autorización de Billy); EP10 cerrado desde un árbol limpio y entrega v22 preparada para ese commit; `make verificar` código 0. Lectura con personas reales pendiente; las ilustraciones se retiraron el 7-12-2026 |
| Candidata rc13 preparada (27-12-2026) | Cierto; enviada el 1-1-2027 con etiqueta en origin, web sin publicar por decisión de Billy (D21) | Sustituye a rc12: fases 37 a 40, manuales 36 a 64, cuatro ejemplos ejecutables, correcciones del sitio y dependencias vulnerables actualizadas (`mongodb` con la enmienda 01 de PC2). Candidata `620ab62`; se miraron las 29 páginas de PDF cuyo contenido cambió; EP10 cerrado con dos clones y auditorías a cero; entrega v22 preparada para ese commit; `make verificar` código 0. Lectura con personas reales pendiente |
| Candidata rc12 preparada (7-12-2026) | Cierto; etiqueta en origin, web sin publicar | Sustituye a rc11: anexo técnico con los sistemas designados por dominio, libros ilustrados retirados del archivo, documentos de trabajo sin nombres de herramientas de asistencia, evidencia del sistema de eventos deportivos recongelada sobre `10f4973` con los mismos resultados y control de cegamiento de la fase 28 corregido. Identidad 1.0.0-rc12 en `05ac414`; inspección macro por hoja de contacto de los siete PDF (registro EP9 actualizado con autorización de Billy); EP10 cerrado desde un árbol limpio y entrega v22 preparada para ese commit; `make verificar` código 0. Lectura con personas reales pendiente |
| Candidata rc11 preparada (7-12-2026) | Cierto; etiqueta en origin, web sin publicar | Sustituye a rc10: retira todas las ilustraciones del libro y del sitio por decisión del autor (portadas de color sólido, `og.png` tipográfica). Identidad 1.0.0-rc11 en `c6154cd`; inspección macro por hoja de contacto de los siete PDF (registro EP9 actualizado con autorización de Billy); EP10 cerrado desde un árbol limpio y entrega v22 preparada para ese commit; `make verificar` código 0. Lectura con personas reales pendiente |
| Evidencia del sistema de eventos deportivos recongelada (7-12-2026) | Cierto | Ese repositorio reescribió su historia el 7-12-2026 y el commit `09c15ac` quedó sin referencia. Por decisión de Billy, COBRIA no crea referencias en él: las fases 4, 23, 24, 25, 27 y 28, la procedencia y la CI citan ahora `10f4973`, el `main` vigente. Informes y comparaciones se regeneraron con sus comandos y dan los mismos resultados (4/8 contratos, 3/3 dimensiones, 48 decisiones pendientes); solo cambian el commit y cinco huellas de archivo. El commit anterior se conserva en el bundle de respaldos |
| Historial de Git reescrito (7-12-2026) | Cierto | Por decisión de Billy, los mensajes de commit no llevan líneas de coautoría añadidas por herramientas. Mismos árboles en los 57 commits reescritos; SHA anteriores y nuevos en [HISTORIAL-REESCRITO.md](HISTORIAL-REESCRITO.md). EP10 y la entrega v22 se rehicieron para el SHA nuevo de rc11 |
| Anexo técnico sin nombres de repositorios estudiados (7-12-2026) | Cierto, en la rama, después de rc11 | La página de la fase 23 designa los dos sistemas por dominio («Operación hotelera», «Eventos deportivos»); mismos datos (5/8 y 4/8) y 16 páginas. La etiqueta rc11 conserva la versión anterior; entra en la próxima candidata |
| Dependencias del sitio sin vulnerabilidades conocidas | Cierto desde `0a42fb3`, solo local | `npm audit` encontró el 30-11-2026 una vulnerabilidad crítica en `react-server-dom-webpack` 19.3.0 (ejecución remota en React Server Components) y siete moderadas; se corrigieron a 19.3.1 y `typescript-eslint` 8.74.0. **La v21 publicada (`10a1601`) sigue con 19.3.0 hasta un despliegue autorizado.** La etiqueta rc3 (`aff889a`) también conserva el lockfile anterior |
| Verificación técnica local de `10a1601` | Cierto, solo local | [EP10](../ep10/CIERRE-LOCAL.md). No es CI remota ni réplica externa |
| Coordinación y custodia de la evaluación | Billy Cordero, designado | [COORDINACION.json](../evaluacion-libro-web/COORDINACION.json). El software no autentica la identidad |
| Plan de evaluación aprobado | **No** | `aprobacion-plan-plantilla.json` sigue vacía; ELW21-P2 es una propuesta |
| Participantes, consentimientos, sesiones, resultados | **Cero** | `identidad.json`, [EP11](../ep11/estado.json) |
| Revisión técnica, editorial, accesibilidad, doble cribado, réplica, transferencia | **Pendientes** | Cero recibidas y cero aceptadas en EP11 |
| Versión estable, certificación, validación oficial, PDF/UA, eficacia educativa | **No** | No hay evidencia ni autorización |
| GitHub contiene el estado local | **No** | `origin/main` sigue en `10a1601`; `main` local va 4 commits por delante, más estos cambios sin confirmar |

## 1. Trabajo que puede completarse en el repositorio

Prioridad A: necesario antes de una nueva candidata. B: mejora de calidad. Ninguna tarea
cambia cifras ni Core sin una decisión de la sección 2.

| ID | Pri. | Tarea | Depende de | Evidencia de cierre |
|---|---|---|---|---|
| C1 | Hecha | Enmiendas E1–E9 aplicadas y paquete ELW21-P2 generado, sin confirmar en Git | D1 | [Registro](../evaluacion-libro-web/VERIFICACION-P2.json); ELW21-P1 conservado. Fuentes fijadas en el commit local `0900b33`; ZIP reproducidos desde clon limpio, con el libro como insumo externo. Si cambia un documento empaquetado, se regenera con otra identidad |
| C2 | B (borrador hecho 30-11) | Texto de las declaraciones redactado en [DECLARACIONES-ARTICULO.md](DECLARACIONES-ARTICULO.md) con los datos de D11; se inserta en `articulo-cobria.tex` con C12 cuando vuelva TeX Live | D11 y los tres puntos [confirmar] | Compilación y `make verificar-ep6` |
| C3 | Hecha (30-11, sin publicar) | PC-1 a PC-7 aplicadas en artículo y maestro (PC-7 con C12) | D10 | Lectores EP9 regenerados; `make verificar` |
| C12 | Hecha (30-11, sin publicar) | Aplicados PC-7, PC-8, las erratas E-TEX-1 a 7 y las declaraciones del artículo (autor y enlace anonimizados en la copia ciega). TeX Live 2026 de Homebrew obligó a añadir `es-noquoting` a babel en artículo y maestro por un conflicto con biblatex-apa. Artículo y copia ciega con 19 páginas, maestro con 205 y especificación con 23, sin desbordes. Claude repitió la inspección macro de las 266 páginas de esos cuatro PDF y Billy actualizó `editorial/ep9/inspeccion.json` | D10, D11, D17 | Pandoc 3.12.1 (huella comprobada); lectores EP9 regenerados; `make verificar` código 0 |
| C4 | Hecha (30-11, sin publicar) | La matriz pública recorre los 18 requisitos normativos en su orden (añade WRT-001, TRN-001, FRS-001 y OWN-001, «pendiente de evaluar») y deja VSN-001 y CON-001 como controles complementarios no normativos. AUT-001, ID-001 y PRV-001 vuelven a «parcial». `generate-traceability.mjs` escribe en `sitio/public`, comprueba los 18 contra `specification/requirements-1.0.json` y ya no usa la hora de generación | D12 | `npm run traceability` en `replication/`; manifiesto de réplica regenerado con `make generar-manifiesto-paquete`; `make verificar` |
| C5 | Hecha (28-11, sin publicar) | Los 8 usos de «C1»–«C3» como etapa en los manuales 26, 28, 30, 33 y 34 pasan a nombres de capítulo. Quedan los niveles de conformidad (`29:75`) y un nombre de prueba en un comando (`27:71`) | — | `make verificar` |
| C6 | Hecha (28-11, sin publicar) | Definiciones en el primer uso: «dominio», «entidad» e «infraestructura» en las unidades 04, 06 y 07 del taller; «Dater», «proyección», «índice» y «RTDB» (Firebase Realtime Database) en el manual 27 | — | `make generar-ep2`, currículo y libro regenerados; pruebas C2 y `make verificar` |
| C7 | Hecha (28-11, sin publicar) | Módulo 15 corregido: «Del caso de uso al adaptador» ejecuta `ecosistema-app` e `integral-c8` (46/46 y 17/17 pruebas); «Ejecutar el proyecto conductor» practica `obs-001` con la salida real y remite al manual 33 para la persistencia | — | `make verificar-curriculo`; práctica ejecutada |
| C8 | Hecha (28-11, sin publicar) | Solución de la tarea final del taller, con salida exacta, y resultados esperados de los tres cambios del manual 27 | — | `editorial/ep2/tarea-final.test.mjs` ejecuta la solución en copia nueva y `editorial/c2/rechazos-ejercicio.test.mjs` comprueba los tres rechazos; fuera de `replication/` para no alterar su manifiesto sellado |
| C9 | Hecha (28-11, sin publicar) | Las 85 lecciones tienen recuperación propia: las 60 de artefacto con rúbrica, una por ejercicio en `editorial/lesson-practice.mjs`; las 25 ejecutables, con su prueba, su resultado esperado y su guía | D14 | Currículo y libro regenerados; `make verificar` |
| C10 | Hecha (30-11, sin publicar, aprobada por Billy) | `specification/phase-2/TRAZABILIDAD.md` alinea ECO-RF-001 y 004 (ejecutadas) y 006 (parcial) con `phase-9/quality.json`; siete líneas «Prueba:» de `REQUISITOS-ECOSISTEMA.md` pasan al estado registrado; `MAPA-ECOSISTEMA.md` deja de llamar planificados a los manuales 34, 18 y 15. Quedan para D15 las fechas e identidad rc2 del sitio y de `CITATION.cff` | D12, D13 | Gates de fases 2, 3, 7, 8 y 9; `make verificar` |
| C11 | No requiere cambio (comprobado 28-11) | Las cuatro referencias `@online` ya tienen `urldate` (19 y 23 de octubre de 2026); artículo y maestro imprimen «(s.f.)… Consultado el…», la convención APA. `mongodbTenancy` no se cita en ninguno. El hallazgo «sin año» de la auditoría era erróneo | — | PDF compilados; `editorial/ep7/references.json` y `link-check.json` |

## 2. Decisiones de Billy

### Antes de iniciar la evaluación

Las cantidades de esta tabla son **propuestas del protocolo**, no una muestra real.

| ID | Decisión | Propuesta vigente | Si no se decide |
|---|---|---|---|
| D1 | Versión exacta de los materiales | Libro y web v21 fijados en `identidad.json`. Recomendación: mantenerlos y regenerar solo el paquete con E1–E9 | No se puede entregar el paquete |
| D2 | Perfil y cantidad final | 12 adultos (8 sin experiencia, 4 con experiencia inicial) + 2 de accesibilidad | No se puede reclutar |
| D3 | Duración | 75 min principal; 60 min accesibilidad | Tarjetas sin validar |
| D4 | Criterios de éxito | Cero críticos sin resolver; dificultad mayor repetida por 2 personas exige corrección o justificación; revisar tareas con menos de 80 % H0 | Los resultados no tendrían regla previa |
| D5 | Privacidad | Seudónimos; sin grabación por defecto; sin datos reales | Consentimiento incompleto |
| D6 | Retención y retiro | 90 días para originales seudonimizados; retiro hasta 30 días y antes de anonimizar irreversiblemente | Consentimiento incompleto |
| D7 | Lugar seguro y acceso | Sin definir: ubicación fuera de Git, cifrado, quién accede; contactos y consentimientos separados de las notas | No se pueden recibir originales |
| D8 | Procedimiento de consentimiento | Borrador sin aprobar. Faltan canal privado, institución o carácter independiente, uso, compensación, permisos de cita | No puede iniciarse ninguna sesión |
| D9 | Moderación y requisitos éticos | Billy es autor y coordinador; debe declararse. ¿Modera Billy u otra persona? ¿Qué requisitos institucionales o legales aplican? | Sesgo no gestionado |

**Preferencias indicadas por Billy el 4 de noviembre de 2026.** Se dieron en la conversación
de trabajo y orientan la preparación. **No son la aprobación del plan:** siguen faltando el
acta privada y los puntos abiertos, y `aprobacion-plan-plantilla.json` continúa vacía.

| ID | Preferencia | Falta para cerrarla |
|---|---|---|
| D1 | **Cambiada el 5 de diciembre de 2026:** las sesiones usan el material de rc8 (`12e66b2`). ELW21-P2 y ELW21-P1 se conservan como históricos; ver [borrador rc8](../evaluacion-libro-web/BORRADOR-RC8.md) | Decidir si se publica la v22 o se usa una copia local; revisar las tareas nuevas; preparar ELW21-P3 con orden expresa y aprobarlo en el acta |
| D2 | Piloto de 6 sesiones (4 sin experiencia, 2 con experiencia inicial) + 2 de accesibilidad; 3 en cada orden. Planificación, no muestra real | Acta |
| D3 | 75 minutos la principal y 60 accesibilidad, con pausas | Acta |
| D4 | Criterios vigentes; el 80 % H0 solo avisa para revisar y siempre se informa n/N | Acta |
| D5 | Seudónimos, sin audio ni video, sin capturas con identidad | Acta |
| D6 | Originales hasta 90 días; retiro hasta 30 días y antes de anonimizar | Fecha prevista de eliminación por sesión |
| D7 | Volumen cifrado local, copia cifrada aparte; consentimientos y contactos separados de las notas | Crearlo fuera de Git y comprobar la copia |
| D8 | Hoja previa, conversación breve y firma guardada aparte; copia para la persona | Canal privado concreto; texto final revisado |
| D9 | Modera Billy, declarado; evaluación independiente sin aval institucional; sin compensación | Revisar la normativa aplicable y dejarlo en el acta |

**Lista operativa:** [decisiones pendientes y procedimiento del siguiente paquete](../evaluacion-libro-web/PENDIENTES-Y-SIGUIENTE-PAQUETE.md).

**Cómo registrar la decisión.** Completar la aprobación fuera de Git, conservar el acta
original privada y anotar su huella. Para aceptar después una puerta EP11 hace falta además
el `plan.json` real de EP11; la plantilla de evaluación no lo sustituye. Rellenar un
formulario no es aprobar: la aprobación es el acta humana.

### Otras decisiones

| ID | Decisión | Recomendación | Bloquea |
|---|---|---|---|
| D10 | **Aceptada por Billy el 14 de noviembre de 2026:** PC-1 a PC-7 | Aplicarlas en la siguiente candidata. PC-1 a PC-7 aplicadas localmente (PC-7 el 30-11 con C12) | C3 |
| D11 | **Datos dados por Billy el 30 de noviembre de 2026:** sin financiación, autor único, IA (Claude y Codex) en redacción, código y auditoría, sin ilustraciones generadas. Las declaraciones están en el artículo | Por D20 (PC-9) el tercer sistema se retiró y no hace falta permiso de terceros. Falta: candidata que se cita | C2, envío a revista |
| D12 | **Decidida por Billy el 30 de noviembre de 2026:** la matriz pública recorre los 18 requisitos normativos y aparta VSN-001 y CON-001 como controles complementarios; estados conservadores: AUT-001, ID-001 y PRV-001 vuelven a «parcial» y las cuatro filas nuevas entran como «pendiente de evaluar» | Aplicada en C4; subir un estado exige evidencia ejecutada y anotada | C4, C10 |
| D13 | **Decidida por Billy el 30 de noviembre de 2026:** retirar de `sitio/public/downloads` los 24 archivos fuera del manifiesto. Aplicado localmente: se trasladaron con `git mv` a `editorial/historico/descargas-v21/`, con un LEEME que clasifica cada grupo; el manifiesto sigue con los 6 PDF | Sus URL de la v21 dejan de responder al publicar la siguiente versión | P2 |
| D14 | **Decidida por Billy el 28 de noviembre de 2026 y aplicada localmente, sin publicar:** la unidad 09 se divide en 09 «Error y rechazo de un dato» y 10 «Registro con controles e idempotencia», y la prueba pasa a 11; el manual 27 gana la sección «Qué es una base de datos documental»; el manual 31 lleva aviso de nivel avanzado. Billy autorizó cambiar `taller-inicial/` y regenerar `RELEASE-MANIFEST.json` con `make generar-manifiesto-paquete`: el paquete ya no coincide byte a byte con rc2 | Hecho | Nueva candidata |
| D15 | **Decidida por Billy el 30 de noviembre de 2026:** `ecosistema-1.0.0-rc2` es `10a1601`, la fuente de la v21. Etiqueta anotada creada solo en local; el trabajo posterior será la candidata rc3, cuya identidad (`canonical.json`, `CITATION.cff`, `replication/CITATION.cff`, `CONFORMANCE-1.0.json` y fecha del sitio) se fija al prepararla | Enviar la etiqueta es parte de P1 y depende de D16 | Cita, P1 |
| D16 | **Decidida por Billy el 30 de noviembre de 2026:** opción B. Billy deshabilita Actions en el repositorio y lo confirma; después se envían `main` (avance rápido hasta `elw21-p2-fuentes`), `elw21-p2-fuentes`, las tres ramas `respaldo/*` y la etiqueta `ecosistema-1.0.0-rc2`, nunca las `claude/*`. Procedimiento en [ENVIO-SIN-ACTIONS.md](ENVIO-SIN-ACTIONS.md#decisión-de-billy). Billy confirmó el 30-11 que GitHub es solo para el repositorio: Actions no se vuelve a habilitar | **Enviado el 30 de noviembre de 2026**, tras confirmar Billy que deshabilitó Actions: `main` pasó de `10a1601` a `d327b74`; se crearon `elw21-p2-fuentes`, las tres `respaldo/*` y la etiqueta rc2 (objeto `b8bf999`, apunta a `10a1601`). `git ls-remote` confirma los seis SHA. Claude no consultó la pestaña Actions | P1 |
| D17 | **Decidida por Billy el 30 de noviembre de 2026:** `replication/historical/sql-controls` sigue en `RELEASE-MANIFEST.json`, marcado como histórico. La especificación retira «o alternativas» (errata E-TEX-7), que se aplicará con C12 cuando vuelva TeX Live, porque ese `.tex` está sellado por los lectores EP9 | Pendiente de TeX Live | C12 |
| D18 | **Decidida por Billy el 30 de noviembre de 2026:** se mantienen los nombres y enlaces de los tres repositorios en `PROVENANCE.md`, `README.md`, los manuales y `replication/`, porque son del autor y la reproducibilidad depende de sus commits. El artículo y el maestro siguen usando seudónimos editoriales (PC-6), comprobados por `verify-pdf.py`. `ENVIO-ARTICULO-CIENTIFICO.md` declara que la copia ciega no es anónima | Si una revista exige doble ciego, preparar entonces una copia sin COBRIA, dominio, enlaces ni autor | Revisión ciega |
| D20 | **Decidida por Billy el 1 de diciembre de 2026:** el tercer sistema estudiado, de un cliente, no se vuelve a mencionar y se retira por completo del árbol vigente y de la siguiente candidata (rc5); no se pide su permiso escrito. Detalle en [PC-9](PC-9-RETIRO-TERCER-SISTEMA.md) | Aplicado en el árbol el 1-12 (texto científico S1 a S11 aprobado); C0 y el registro RC2 se conservan como históricos; aplicado en rc5 (`088d32e`) | rc5, P2 |
| D19 | Distribución de fuentes completas e historia Git | Revisión de privacidad y derechos antes | Archivo completo |
| D21 | **Decidida por Billy el 1 de enero de 2027:** no se publica otra versión de la web ni se muda de alojamiento. El código del sitio se conserva en el repositorio y se usa en local. Billy no dispone de la herramienta de Sites | La v21 (rc2) seguía en línea ese día y pasó 51/51 comprobaciones; no se puede actualizar ni redirigir desde aquí. La entrega v22 queda preparada como evidencia | P2 |

## 3. Trabajo que requiere terceros o participantes

Ninguna de estas tareas puede completarla el autor por sí solo. Nadie ha sido
contactado. Los perfiles son los propuestos en [TAREAS](../ep11/TAREAS.md).

**Preparado el 1 de enero de 2027, sin contactar a nadie:** ronda `EP11-620ab62-20270101` sobre
rc13, con tarjetas paso a paso, hoja de cribado, [hoja de decisión](../ep11/HOJA-DE-DECISION.md) e
[invitaciones](../ep11/INVITACIONES.md). Para T1 y T2 hay un
[borrador sobre rc13](../evaluacion-libro-web/BORRADOR-RC13.md); ELW21-P3 se genera cuando Billy
resuelva la hoja. T1 a T7 siguen pendientes.

| ID | Tarea | Quién | Depende de | Evidencia de cierre (original privado, huella en EP11) |
|---|---|---|---|---|
| T1 | Sesiones de libro y web ELW | Adultos voluntarios; coordinación de Billy | D1–D9, C1 | Conteos n/N, ayuda H0–H3, abandonos, retests; aporta a editorial y accesibilidad |
| T2 | Lectura con tecnología de apoyo y orden de lectura PDF | Personas que usan esa tecnología | T1 o sesión propia | `assistiveTechnology` registrada; barreras por tarea |
| T3 | Revisión técnica independiente | Persona con experiencia en diseño y datos documentales, sin relación con el diseño | Plan EP11 | Requisitos ambiguos, ubicación, caso adverso, conflictos declarados |
| T4 | Lectura editorial humana completa | Corrector o lector independiente | Plan EP11 | Informe por página, decisiones de cambio |
| T5 | Doble cribado bibliográfico | **Dos personas** que decidan por separado | Criterios compartidos | Decisión por referencia, adjudicación de desacuerdos |
| T6 | Réplica externa | Otra persona en otra computadora | Candidata identificada | Equipo, entorno, comandos, salidas y divergencias |
| T7 | Transferencia con participantes | Equipo que no diseñó COBRIA, con consentimiento | Plan EP11 | Implementación propia, pruebas, consultas al autor, asistencia etiquetada |
| T8 | Revisión de privacidad y derechos, si se distribuyen fuentes | Persona competente | D19 | Dictamen privado y autorización |
| T9 | ~~Ilustraciones explicativas de los 30 patrones~~ | **Retirada por Billy el 7 de diciembre de 2026:** COBRIA no lleva ilustraciones; se eliminaron todas las del libro, el sitio y los PDF, y el encargo | — | — |

El orden es T1 y T2 primero porque dependen solo de decisiones de Billy. T3–T7 pueden
avanzar en paralelo y no se cierran con las sesiones T1. Todo cambio material posterior
invalida la aprobación afectada y exige otra ronda (EP11).

## 4. Publicación o despliegue: requiere autorización posterior

Nada de esto se ha hecho ni está autorizado por este plan.

| ID | Acción | Requiere | Evidencia de cierre |
|---|---|---|---|
| P1 | **Hecho el 30 de noviembre de 2026:** `main`, `elw21-p2-fuentes`, `respaldo/*` y las etiquetas rc2 y rc3 enviados con Actions deshabilitado. Las etiquetas rc4 a rc11 se enviaron después del mismo modo; la sincronización del 7-12-2026 dejó `main` y `elw21-p2-fuentes` en `94ca36e` con la etiqueta rc11 sobre `c6154cd`. Ese mismo día se reescribió el historial sin cambiar ningún árbol ([equivalencias](HISTORIAL-REESCRITO.md)) y se reenviaron con force push `main`, `elw21-p2-fuentes` y las etiquetas rc3 a rc11; rc1, rc2 y `respaldo/*` no cambiaron | D15, D16 y orden expresa | SHA remotos comprobados con `git ls-remote`. Por decisión de Billy, GitHub se usa solo como repositorio: Actions sigue deshabilitado y no se consulta |
| P2 | **Descartada por Billy el 1-1-2027 (D21).** Publicar otra versión de la web (v22 o posterior). **Entrega preparada el 27-12-2026 desde rc13 (`620ab62`), sin desplegar:** EP10 cerrado localmente, auditorías a cero, 51/51 en Workers local en ambos modos; ver [evidencia v22-620ab62](../ep12/evidencia/v22-620ab62/LEEME.md). Las entregas sobre rc12, rc11, rc10, rc9, rc8, rc7, rc6, rc5, rc4 y 66cc6b8 quedan como históricas | Autorización explícita de Billy para alojamiento, audiencia y reversión, y la herramienta de Sites | Contraste anónimo completo como EP12 |
| P3 | Depositar el preprint, DOI o preregistro | Decisión de Billy y cuenta propia | URL o DOI real; no se inventan |
| P4 | Enviar a revista | C2, C3, D10, D11, plantilla de la revista | Acuse de recibo |
| P5 | Etiquetar `ecosistema-1.0.0` estable | T3–T7 aceptadas y autorización específica | Matriz EP11 completa y recibo |

## Orden recomendado

1. Hecho: paquete ELW21-P2 generado con las preferencias registradas.
2. Billy revisa el paquete, cierra los puntos abiertos de D1–D9 y conserva el acta privada.
3. Billy recluta, obtiene consentimientos y realiza T1–T2.
4. Billy decide D10–D13; se ejecutan C2–C4 y genera otra candidata con hallazgos de T1.
5. Paralelamente, Billy busca revisores para T3–T7.
6. Publicar (P1–P4) solo con autorización expresa y evidencia.

## Enmiendas aplicadas en ELW21-P2

Aplicadas el 4 de noviembre de 2026 como propuesta, pendiente del acta. Los ZIP y registros
de ELW21-P1 se conservan: [histórico](../evaluacion-libro-web/historico/ELW21-P1/LEEME.md).

| ID | Archivo | Cambio |
|---|---|---|
| E1 | `LEEME`, `PROTOCOLO`, `GUIA-COORDINACION` | Decir que Billy fue designado; el plan sigue sin aprobar |
| E2 | `preparar.py` | Quitar `REGISTRO-SESION.md` del ZIP de participantes: es privado de coordinación |
| E3 | `TARJETAS-PARTICIPANTES` P1 | Aclarar que aquí sí se cambia la etiqueta; la unidad 05 pide no tocar el cuerpo para cambiar cantidades |
| E4 | `preparar.py` | Incluir las tarjetas de accesibilidad, sin aprobar aún |
| E5 | `GUIA-COORDINACION` | Añadir los comandos de comprobación de abajo |
| E6 | `CONSENTIMIENTO-PROPUESTO` | Declarar que el autor de COBRIA coordina y, si procede, modera |
| E7 | `GUIA-COORDINACION` | Explicar que `ejemplo/` es `ecosistema-app` |
| E8 | `identidad.json`, `PROTOCOLO`, `LEEME`, `ENTREGA-COORDINACION` | Si el acta confirma D2: 6 + 2, con 3 sesiones en cada orden; la identidad deja de ser ELW21-P1 |
| E9 | `CONSENTIMIENTO-PROPUESTO`, `GUIA-COORDINACION` | Llevar D5–D9 a los campos; el canal privado sigue en blanco hasta que Billy lo defina; sigue siendo borrador |

Comprobación antes y después de cada sesión (solo lectura). Compare con `web.downloadManifestSha256` y `book.sha256` de `identidad.json`:

```bash
curl -s https://cobria-atlas.sectagpt.chatgpt.site/downloads/manifest.json | shasum -a 256
```

```bash
curl -s https://cobria-atlas.sectagpt.chatgpt.site/downloads/COBRIA-libro-web.pdf | shasum -a 256
```

Coincidir demuestra esos dos archivos, no toda la web. La versión de alojamiento se consulta
aparte; si no puede demostrarse, la sesión no se atribuye a la versión 21.

## Qué se guarda fuera de Git

Consentimientos, contactos, firmas, actas originales, notas identificables, audio, video y
la tabla que vincula seudónimos con personas. Accede solo Billy como custodio, o quien él
autorice por escrito, conforme a D7. En Git solo pueden entrar huellas y datos anonimizados
con autorización separada.
