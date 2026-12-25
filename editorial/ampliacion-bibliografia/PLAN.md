# Plan de ampliación: lo que la biblioteca de informática enseña y COBRIA todavía no

**Estado:** propuesto el 18 de diciembre de 2026. Billy aprobó la ola 0 (D2) ese día y está cerrada; aceptó las decisiones D1 y D3 a D8 el 22 de diciembre de 2026. Olas 0 a 11 cerradas en local (falta republicar): fase 40 implementada en local sin validación operativa, con los nueve contratos implementados en local y llevados a libro y sitio. El mismo día, a pedido de Billy, una segunda lectura a fondo de los capítulos que la primera solo hojeó añadió H26 a H41 (sección «Segunda lectura») y adelantó ocho módulos de taller y cuatro correcciones.
**Fecha:** 18 de diciembre de 2026.
**Pidió el plan:** Billy, después de reunir 28 libros de informática en `Documentos/libros`.
**Alcance:** COBRIA Engineering, talleres y material pedagógico. No modifica COBRIA Core 1.0.

Este plan sigue el método de roadmap de ENG-014 (manual 40). Complementa, sin repetirlos,
`editorial/ampliacion-operacion/PLAN.md` (fase 38) y `editorial/ampliacion-datos/PLAN.md`
(fase 39 propuesta).

## 1. Diagnóstico

### Material analizado

Se extrajo el texto de los 28 PDF, unos 7 millones de palabras. Siete lecturas paralelas,
una por área, recorrieron cada libro capítulo por capítulo: el índice completo, la apertura
de cada capítulo y a fondo las secciones aplicables a sistemas de negocio. Ningún libro de
más de 600 páginas se leyó palabra por palabra; cada informe declara qué leyó a fondo y qué
solo por encabezados.

| Área | Libros |
|---|---|
| Seguridad | Anderson, *Security Engineering* (3.ª ed.); NIST, *Cybersecurity Framework 2.0*; OWASP, *Web Security Testing Guide* 4.2 |
| Criptografía | Boneh y Shoup, *A Graduate Course in Applied Cryptography*; Van Houtven, *Crypto 101*; Lucena, *Criptografía y Seguridad en Computadores* (4.ª ed.) |
| Redes | Bonaventure, *Computer Networking: Principles, Protocols and Practice* (3.ª ed.); Dordal, *An Introduction to Computer Networks* |
| Programación y herramientas | Abelson y Sussman, *Structure and Interpretation of Computer Programs* (2.ª ed.); Haverbeke, *Eloquent JavaScript* (4.ª ed.); González Duque, *Python para todos*; Chacon y Straub, *Pro Git* (2.ª ed.) |
| Experiencia de usuario | Lorés y otros, *La interacción persona-ordenador* (AIPO); Keith, *Resilient Web Design*; Chimero, *The Shape of Design* |
| Bases de datos, optimización y decisión | Seguin, *The Little Redis Book* y *The Little MongoDB Book*; Kochenderfer y Wheeler, *Algorithms for Optimization*; Kochenderfer, Wheeler y Wray, *Algorithms for Decision Making*; Boyd y Vandenberghe, *Convex Optimization* |
| Aprendizaje automático y lenguaje | James y otros, *An Introduction to Statistical Learning with Applications in Python*; Deisenroth, Faisal y Ong, *Mathematics for Machine Learning*; Prince, *Understanding Deep Learning*; Zhang y otros, *Dive into Deep Learning*; Jurafsky y Martin, *Speech and Language Processing* (borrador de la 3.ª ed.) |
| Ya analizados en el plan de datos | Grus, *Ciencia de datos desde cero*; Géron, *Aprende Machine Learning…*; Bruce, Bruce y Gedeck, *Estadística práctica…* |

Límites de la lectura: el libro de Lucena es una versión 0.5 sin su parte de seguridad en
computadores y con tamaños de clave obsoletos; no se cita como norma. *Python para todos*
usa Python 2. De AIPO faltan en el texto extraído los capítulos 10 y 12.

### Método de medición en COBRIA

Cada concepto se buscó con `grep -rliE`, con `LC_ALL=en_US.UTF-8` para no contar de menos
las palabras con tilde, en `manuales/`, `specification/`, `partes/`,
`editorial/curriculum.json`, `editorial/engineering-practices.json` y
`replication/examples/`, sin `node_modules`, el 18 de diciembre de 2026. Los ceros
centrales se volvieron a contar, y los defectos de código se confirmaron leyendo el archivo.

### Lo que COBRIA ya cubre

| Tema | Dónde |
|---|---|
| Autorización por actor, capacidad, ámbito y finalidad, con fallo cerrado | `manuales/16-security.md`, `specification/phase-7/` |
| Aislamiento entre inquilinos con caso negativo por endpoint | `manuales/38-seguridad-web-aplicada.md`, `escala-c10/aislamiento.mjs` |
| CSP con nonce, SRI, CORS, subidas en cuarentena, cadena de suministro | manuales 16 y 38 |
| Webhooks firmados con ventana antirrepetición y secretos con rotación, como política escrita | manual 16, `specification/phase-7/SECRETOS-WEBHOOKS-Y-ABUSO.md` |
| Idempotencia, reintentos con espera, tiempo límite, cortacircuito | manuales 15 y 43 |
| Latencia física, idas y vueltas, caché local, cola sin conexión gobernada | manuales 13 y 37 |
| Estados de interfaz, WCAG 2.2 AA, contenido visible sin JavaScript | manuales 15, 30 y 39 |
| Capas, puertos, errores con código estable, inmutabilidad, pruebas con `node:test` | manuales 27, 28 y 35, `manuales/areas/` |
| Gobierno de modelos de lenguaje: orden de recuperación, contrato de embedding, agentes | `specification/analytics-ai/`, manual 19, parte IV |

### Defectos encontrados en el código de COBRIA

Dos lecturas independientes encontraron el primero. Los tres están confirmados leyendo el
archivo.

| Defecto | Archivo | Efecto |
|---|---|---|
| Actualización perdida | `replication/examples/ecosistema-app/src/infrastructure/repositorio-mongodb.mjs` | `guardar` lee con `findOne`, compara la revisión y escribe con `replaceOne` usando un filtro sin la revisión. Dos escrituras simultáneas con la misma revisión pasan la comprobación y la última pisa a la primera. |
| Conflicto mal clasificado | `replication/examples/ecosistema-app/src/infrastructure/repositorio-couchdb.mjs` | CouchDB sí rechaza la escritura concurrente porque se envía `_rev`, pero el 409 llega como `PROVIDER_FAILURE` y no como `STALE_REVISION`. |
| Manual y talleres no coinciden | `api-ux-c5` e `integral-c8` | El manual 15 pide el error junto al campo; el servidor responde 400 con un solo texto genérico. Los formularios no tienen `action` ni `method`: sin JavaScript no se puede guardar. |
| Evidencia sellada según el sistema operativo | Raíz del repositorio (sin `.gitattributes`) | Al clonar con `core.autocrlf=true`, lo habitual en Windows, Git convierte LF en CRLF y `freeze-pc2.mjs --check` falla con «Protocolo congelado alterado». Reproducido en un clon temporal. Segunda lectura. |
| Texto medido en UTF-16 y sin normalizar | `api-ux-c5/server.mjs` | `.length` cuenta dos por emoji, acepta un texto vacío o de espacios y no normaliza a NFC: «colibrí» con tilde combinada y precompuesta se guarda como dos especies. Segunda lectura. |
| Campo vacío convertido en cero | `api-ux-c5/public/app.js`, `integral-c8/public/app.js` | `Number('')` da 0 y el cliente envía cantidad 0; un error del proxy en HTML se lee como JSON y se informa «No se pudo conectar». Segunda lectura. |

Los tres últimos se corrigieron en la segunda lectura, cada uno con su prueba
(`replication/tests/finales-de-linea.test.mjs` y `api-ux-c5/test/http.test.mjs`).

### Hallazgos

| Id | Prioridad | Hallazgo | Evidencia |
|---|---|---|---|
| H1 | P0 | Comprobar y escribir no son una sola operación: no se enseña la escritura condicional atómica, la actualización perdida ni los cupos con varias instancias, y el adaptador MongoDB tiene el defecto. | Actualización perdida: 0. Condición de carrera: 1. Redis, cap. 3; MongoDB, caps. 2 y 5; *Eloquent JavaScript*, cap. 11; SICP 3.4. |
| H2 | P0 | Autenticación sin enseñar: hash lento de contraseñas con sal, login que no revela si la cuenta existe, limitar intentos por cuenta, restablecimiento con token de un uso, MFA, recuperación y cuándo delegar en OIDC. | argon2, bcrypt, scrypt o pbkdf2: 0. El manual 30 declara OIDC y MFA pendientes. Anderson 3.4 y 4.3; WSTG 4.3 y 4.4; Boneh y Shoup 18.3 a 18.5; *Crypto 101*, cap. 10.6. |
| H3 | P0 | Sesión en el navegador: cookie `HttpOnly`, `Secure` y `SameSite`, rotar el identificador al entrar, CSRF, cierre que revoca en el servidor y vencimiento por inactividad. | SameSite o HttpOnly: 0. CSRF: 0. WSTG 4.6. |
| H4 | P0 | Webhooks sin taller: `negocio-c11/pagos.mjs` recibe el aviso «ya verificado» y nadie lo verifica. Faltan HMAC sobre el cuerpo crudo, comparación en tiempo constante, ventana de tiempo, `kid` y dos secretos durante la rotación. | HMAC y `timingSafeEqual`: 0 en código. *Crypto 101* 7.9 y 11.2 a 11.4; Boneh y Shoup 9.4. |
| H5 | P0 | Pruebas de lógica de negocio y abuso: saltarse o repetir pasos, usar un cupón dos veces, dos peticiones simultáneas sobre un recurso limitado, precio manipulado desde el cliente. | «Lógica de negocio»: 0. WSTG 2.9 y 4.10; Anderson 2.6. |
| H6 | P0 | Caché HTTP sin enseñar: `Cache-Control` por recurso, ETag desde la revisión, 304, `Vary` y por qué una CDN nunca guarda respuestas con ámbito. | ETag o If-None-Match: 0. 304: 0. Cache-Control: 2, solo `no-store`. Bonaventure 3.4 y 3.5. |
| H7 | P0 | Evaluar con usuarios el sistema del lector: tareas reales, cinco participantes, pensar en voz alta, éxito, tiempo y errores por tarea, de hallazgo a cambio. COBRIA lo hace sobre su libro, no lo enseña. | Usabilidad: 0. Voz alta: 0. AIPO, caps. 1 y 4. |
| H8 | P0 | Mejora progresiva y errores por campo: el formulario debe funcionar sin JavaScript, y el 400 debe decir qué campo falla, con `aria-invalid`. | Mejora progresiva: 0. `aria-invalid`: 0. Defecto confirmado. Keith, caps. 4 a 7; AIPO, cap. 5. |
| H9 | P0 | Buscador de texto del negocio: tokenizar, normalizar acentos, índice invertido, BM25 y tolerancia a errores de tecleo. | BM25, TF-IDF o índice invertido: 0. Jurafsky y Martin 2.3, 2.9 y 11.1. |
| H10 | P0 | Evaluar búsqueda, RAG y modelos de lenguaje dentro del producto: juicios de relevancia, P@k y nDCG, comparación pareada, juez validado contra personas, varianza entre ejecuciones y conformidad al cambiar de proveedor. | nDCG: 0. La política reconoce que no evalúa la calidad generativa. Jurafsky y Martin 1.9 y 11.2; *Dive into Deep Learning* 8.6.5. |
| H11 | P1 | Criptografía de datos: cifrado autenticado de campos con el ámbito como dato asociado, cifrado de sobre, borrado criptográfico de respaldos, rotación con versión de clave, claves por propósito, aleatoriedad criptográfica y algoritmos prohibidos. | AEAD o GCM: 0. KMS: 0. HKDF: 0. Boneh y Shoup 3.10, 8.10, 9.5 y 9.7; *Crypto 101* 11.7, 13 y 14. |
| H12 | P1 | Huella sin clave contra manipulación: T-05 del modelo de amenazas se apoya en SHA-256 sin clave, que quien reescribe el dato recalcula. Faltan HMAC o firma y forma canónica. | Firma digital: 0. `THREAT-MODEL-1.1.md`, T-05. *Crypto 101* 10.7 y 11.3. |
| H13 | P1 | Controles contra el personal propio y auditoría: separación de funciones, doble control en reembolsos y cambios de cuenta bancaria, suplantación de soporte auditada y registro encadenado verificable. | Separación de funciones o doble control: 1. Registro encadenado: 0. Anderson 12.2 y 26.5. |
| H14 | P1 | Inyección y peticiones salientes: XSS por contexto, SSRF en URLs que configura el cliente, redirección abierta y cabecera Host. | XSS o SSRF: 0. WSTG 4.7 y 4.11. |
| H15 | P1 | Gobierno del riesgo: registro de riesgos con dueño y apetito, perfil actual frente a objetivo, proveedores críticos y canal de divulgación de vulnerabilidades. | CSF: 0. NIST CSF 2.0 GV.RM, GV.SC e ID.RA; Anderson 27.2. |
| H16 | P1 | Red para el programador: tamaño entre ancho de banda, arranque lento, HTTP/2, HTTP/3 y 0-RTT solo idempotente, plazo total propagado y `Retry-After`, TTL de DNS en el corte. | QUIC o HTTP/2: 0. Ancho de banda: 0. Dordal 7.1, 16.1 y 18.12; Bonaventure 3.2 y 3.8. |
| H17 | P1 | Reconexión sin conflictos: la cola sin conexión reenvía sin revisión base ni clave idempotente por elemento. | La cola no menciona conflicto ni revisión. Dordal 16.3. |
| H18 | P1 | Evaluación por inspección y objetivos de usabilidad: evaluación heurística con escala de gravedad, recorrido cognitivo, perfil y tareas antes de diseñar, objetivos medibles como requisito. | Objetivos de usabilidad: 0. AIPO, caps. 1, 4 y 5. |
| H19 | P1 | Errores humanos: cuándo confirmar, cuándo ofrecer deshacer y cuándo prohibir; lenguaje del dominio en etiquetas y mensajes. | Prevención de errores: 0. AIPO, caps. 4 y 5. |
| H20 | P1 | Programar para el junior: recorrer colecciones (el manual 35 no tiene bucles), modelo asíncrono y bucle de eventos, depurar con traza y depurador, captura selectiva de errores, expresiones regulares ancladas y ReDoS, recursión sobre jerarquías. | Bucle de eventos: 0. Recursión: 1. Expresiones regulares: 2. *Eloquent JavaScript*, caps. 3 a 5, 8, 9 y 11; SICP 1.2 y 2.2. |
| H21 | P1 | Git individual y puertas locales: tres árboles, `reset` frente a `restore`, `reflog`, `.gitignore`, `bisect`, qué hacer si se sube un secreto y hooks versionados como puerta sin CI remota. | `git bisect`, reflog o gitignore: 0. *Pro Git*, caps. 2, 7 y 8. |
| H22 | P1 | Costo y latencia de inferencia y embeddings en la práctica: tokens, tiempo al primer token, p95, caché de prefijo, versión fijada, coseno, búsqueda exacta frente a aproximada y reordenamiento. | Costo de inferencia: 0. Coseno: 0. *Dive into Deep Learning* 27.7; Jurafsky y Martin 5.3 y 11.3. |
| H23 | P1 | Decisiones y asignación: asignar guías a salidas con restricciones, factible frente a óptimo, precio sombra, sobreventa e inventario por valor esperado con simulación antes de adoptar, y comprobar que una consulta usa su índice. | Programación lineal o precio sombra: 0. Valor esperado: 1. *Algorithms for Optimization*, caps. 12 y 22; *Algorithms for Decision Making*, caps. 6 y 14; *Convex Optimization* 4.3 y 5.6; MongoDB, cap. 7. |
| H24 | P1 | Lo que el plan de datos debe añadir: calibración y prevalencia, prueba contrafactual de sesgo, explicación local de una decisión y cancelaciones con censura. | Calibración en modelos: 0 de uso. Supervivencia: 0. ISLR, caps. 4 y 11; Prince, cap. 21. |
| H25 | P2 | Mejoras menores: tiempo real con WebSocket o SSE, subidas reanudables, cubo de fichas, TOTP propio, control de inferencia en exportaciones, ayuda para el usuario final, recomendaciones y fusión de clientes duplicados. | Cada concepto: 0. Dordal 9.7 y 21.4; Anderson, cap. 11; AIPO, cap. 14; *Dive into Deep Learning*, cap. 30. |
| H26 | P0 | Contabilidad sin partida doble: los pagos se registran pero no se asientan; nadie comprueba que cada asiento sume cero ni detecta una alteración directa del almacén. | Partida doble: 1 mención, como «evolución natural». Anderson 12.2. Módulo `negocio-c11/contabilidad.mjs` (adelantado). |
| H27 | P0 | Autorización dentro del inquilino: solo se prueba el aislamiento entre inquilinos; no se prueba que un cliente no lea lo de otro cliente (horizontal), que no ejecute una operación de otro rol (vertical) ni que el cuerpo o `X-HTTP-Method` cambien la decisión. | IDOR, horizontal y vertical: 0. WSTG 4.5.2–4.5.3 y 4.2.6. Módulo `escala-c10/matriz-autorizacion.mjs` (adelantado). |
| H28 | P0 | Inventario sin conteo ni reposición: las existencias del sistema son una estimación que nunca se corrige; no hay merma, punto de pedido con plazo ni horizonte; una tasa con 0 de 5 se lee como 0. | Merma, punto de pedido y previa Beta: 0. *Decision Making* 4.1–4.2 y 9.1. Módulo `negocio-c11/reposicion.mjs` (adelantado). |
| H29 | P0 | El modelo decide qué verdad se observa: si la etiqueta solo llega para lo aceptado, el error medido sale sesgado; falta una fracción de exploración o un grupo sin modelo, y distinguir cambio de entradas, de prevalencia y de concepto. | Bucle de retroalimentación: 0. D2L 3.6. Enmienda a ENG-027. |
| H30 | P1 | Importar y exportar CSV: comillas y saltos dentro de campos, BOM y Latin-1, errores por línea, todo-o-nada con clave de lote, inyección de fórmulas al exportar y detección de archivos truncados. | CSV: 1. Inyección de fórmulas: 0. Eloquent 18 y 20; Grus 9 y 10. Módulo `negocio-c11/importacion.mjs` (adelantado). |
| H31 | P1 | Equidad entre inquilinos en la cola: un inquilino con mil trabajos deja esperando al resto. | Cola justa: 0. Dordal 23.5. Módulo `negocio-c11/cola-justa.mjs` (adelantado); enmienda a ENG-019. |
| H32 | P1 | Detección de abuso desde la bitácora: reglas con umbral, ventana y dueño, paso de señal a incidente y magnitud de lo tocado. | Detección: 0. CSF DE.CM-03, DE.AE-02/04/08. Módulo `escala-c10/deteccion.mjs` (adelantado). |
| H33 | P1 | Conflicto de edición sin salida: el 409 no dice qué campos chocan ni ofrece reaplicar; C8 pide la revisión a mano. | «Resolver conflicto»: 0. AIPO 13. Módulo `api-ux-c5/conflicto.mjs` (adelantado); pendiente conectarlo al servidor (ENG-028). |
| H34 | P1 | Comparaciones exploratorias sin FDR: muchos segmentos o sucursales comparados sin Benjamini–Hochberg. | FDR: 0. ISLR 13.4. Módulo `analitica-c7/multiples.mjs` (adelantado). |
| H35 | P1 | Ciclo de vida de identidades y autoridad delegada: baja de personal, cuentas de servicio con dueño y vencimiento, recertificación, acceso de emergencia, sesiones activas revocables y autoridad efectiva como intersección cuando un agente actúa en nombre de alguien. | Baja, recertificación y delegación: 0. CSF PR.AA-01/02, GV.RR-04; Anderson 6.4.3 y 10.4. Enmienda a ENG-029. |
| H36 | P1 | Brecha y compromiso: notificar con plazo legal como dato por jurisdicción, página de estado, restaurar a un punto anterior al compromiso verificando la huella del respaldo, y salir de un proveedor (exportación, borrado certificado, revocación). | Notificar: 0. Página de estado: 0. CSF RS.CO, RC.RP-03, GV.SC-10. Runbook de la fase 7, manuales 43 y 45. |
| H37 | P1 | Seguridad como ingeniería: dos controles independientes por amenaza P0, falla abierta o cerrada declarada, análisis de variantes al corregir un defecto y presupuesto de error. | Las cuatro: 0. Anderson 27.3–27.5. Validador de `security.json`, manual 23 y fase 9. |
| H38 | P1 | Modelos: partición estable por hash, regla de un error estándar, campeón contra retador por subgrupo, versión del modelo en cada respuesta, matriz de confusión, macro y micro, PR frente a ROC, ficha del modelo y «predecir no es explicar». | Cada concepto: 0. ISLR 2, 4.3.4, 6.1.3, 13; Géron 2, 3 y 19. Enmiendas a ENG-026 y ENG-027. |
| H39 | P1 | Redes en la aplicación: retención de la clave idempotente mayor que el horizonte de reintentos, revocación con plazo declarado, apagado ordenado y keep-alive, tiempos límite derivados de la latencia medida y AIMD ante 429. | Cada concepto: 0. Dordal 16; Bonaventure 3.4, 3.12 y 3.13; Boneh 13.8. Manuales 43, 44 y 45. |
| H40 | P2 | Interfaz: resultados como tabla y no JSON crudo, fecha con `datetime-local` y zona IANA, selección en vez de texto libre, problema RFC 9457 con `type` propio y `code`, prueba de pseudolocalización y guía de estilo verificable. | `<table>` en talleres: 0. Pseudolocalización: 0. AIPO 2, 8, 9 y 11; Keith 2–3. Manual 15. |
| H41 | P2 | Liberar desde git con procedencia (etiqueta firmada, `git describe`, `git archive`), deshacer lo publicado con `revert`, reglas configurables sin `eval`, códigos cortos dimensionados por colisión y tipos de métrica (contador frente a medidor). | Cada concepto: 0. Pro Git 5.3, 7.4 y 7.8; Eloquent 12; Lucena 13.2; Dordal 26.5. |

### Segunda lectura

Billy pidió revisar todo el material otra vez. Los 28 libros eran los mismos; siete
lecturas en paralelo leyeron a fondo los capítulos que la primera pasada solo hojeó, y
compararon el NIST CSF 2.0 subcategoría por subcategoría (106: 26 cubiertas, 10 previstas
en este plan, 22 parciales, 24 sin control y 22 fuera de alcance). Resultaron H26 a H41,
tres defectos nuevos y una corrección al plan de datos: el escaneo de estadística termina a
mitad del capítulo 4.

Se adelantaron ocho módulos de taller con sus pruebas, porque no dependen de ninguna
decisión pendiente: `contabilidad`, `importacion`, `reposicion` y `cola-justa` en
`negocio-c11`; `matriz-autorizacion` y `deteccion` en `escala-c10`; `conflicto` en
`api-ux-c5`; y `multiples` en `analitica-c7`. Sus contratos, manuales y enmiendas siguen en
las olas de abajo: H26, H28, H30 y H31 con la ola 9; H27, H32, H35 y H37 con la ola 6; H33
con la ola 1; H29, H34 y H38 con la ola 8; H36 y H39 con la ola 4; H40 con la ola 5; H41
con la ola 7.

## 2. Temas nuevos

| Tema | Contrato | Manual | Cubre |
|---|---|---|---|
| A. Escrituras simultáneas | ENG-028 | `manuales/55-escrituras-simultaneas.md` | H1, H17 |
| B. Identidad y sesiones | ENG-029 | `manuales/56-identidad-y-sesiones.md` | H2, H3 |
| C. Criptografía que se usa mal | ENG-030 | `manuales/57-criptografia-aplicada.md` | H4, H11, H12 |
| D. Abuso, controles internos y gobierno | ENG-031 | `manuales/58-abuso-y-controles-internos.md` | H5, H13, H14, H15 |
| E. Caché y red | ENG-032 | `manuales/59-cache-http-y-red.md` | H6, H16 |
| F. Probar con personas | ENG-033 | `manuales/60-probar-con-personas.md` | H7, H8, H18, H19 |
| G. Programar sin miedo | Sin contrato (D5) | `manuales/61-programar-sin-miedo.md` y unidades nuevas del manual 35 | H20, H21 |
| H. Búsqueda y modelos de lenguaje | ENG-034, ENG-035 | `manuales/62-buscador-y-evaluacion.md`, `manuales/63-presupuesto-de-un-modelo.md` | H9, H10, H22 |
| I. Decidir y asignar | ENG-036 | `manuales/64-decidir-y-asignar.md` | H23 |
| J. Ampliar el plan de datos | Enmienda a ENG-023, ENG-025 y ENG-026 | Manuales 49, 51 y 52 | H24 |
| K. Pendientes menores | Sin contrato | Secciones de manuales existentes | H25 |

### Contratos propuestos

- **ENG-028 Escrituras simultáneas.** Una regla de revisión o de capacidad **DEBE**
  comprobarse y escribirse en una sola operación condicional del almacén; leer y después
  escribir es un defecto. Cada adaptador **DEBE** pasar una prueba de conformidad con dos
  escrituras simultáneas, y un conflicto del almacén se informa como `STALE_REVISION`. Una
  operación sin conexión se reenvía con su revisión base y su clave idempotente.
- **ENG-029 Identidad y sesiones.** Una contraseña **DEBE** guardarse con una función de
  derivación lenta, sal por usuario y parámetros versionados. El login responde igual exista
  o no la cuenta y limita intentos por cuenta. El restablecimiento usa un token de un uso
  con vencimiento. La sesión del navegador usa cookie `HttpOnly`, `Secure` y `SameSite`,
  rota al entrar, se protege contra CSRF y se revoca en el servidor. Se declara cuándo se
  delega en un proveedor de identidad.
- **ENG-030 Criptografía aplicada.** Se usan primitivas de biblioteca, nunca propias. Un
  aviso firmado **DEBE** verificarse con HMAC sobre el cuerpo crudo y comparación en tiempo
  constante antes de interpretarlo. Un campo cifrado usa cifrado autenticado con el ámbito,
  el identificador y la revisión como datos asociados. Cada clave tiene versión y propósito
  único. Una huella que protege contra manipulación lleva clave o firma. Todo valor que no
  debe adivinarse viene de un generador criptográfico.
- **ENG-031 Abuso y controles internos.** Cada transición de un flujo de negocio **DEBE**
  tener casos negativos de saltar, repetir y concurrencia. Las operaciones de dinero
  sensibles exigen dos personas distintas. La suplantación de soporte declara motivo, plazo
  y auditoría. El registro de auditoría es encadenado y verificable. Una URL saliente
  configurada por el cliente pasa un guardián contra direcciones internas.
- **ENG-032 Caché HTTP.** Cada recurso **DEBE** declarar su política de caché. Una respuesta
  con ámbito nunca es `public`. La ETag deriva de la revisión y una petición condicional
  responde 304. Un plazo total se propaga del cliente al proveedor y se respeta
  `Retry-After`.
- **ENG-033 Probar con personas.** Antes de salir a producción, el sistema **DEBE** tener
  objetivos de usabilidad medibles y una evaluación con usuarios representativos o, como
  mínimo, una evaluación heurística registrada con gravedad. Las acciones principales
  funcionan sin JavaScript y los errores se informan por campo. Una acción cara y reversible
  ofrece deshacer; una irreversible pide confirmación. Ningún resultado con personas se
  simula.
- **ENG-034 Búsqueda.** Un buscador **DEBE** declarar normalización, índice y fórmula de
  orden, y evaluarse con juicios de relevancia antes de cambiar. Una mejora se declara solo
  si la comparación pareada la sostiene. Esto se suma a `analytics-ai/policy.json`.
- **ENG-035 Modelos de lenguaje en el producto.** Una función con modelo de lenguaje
  **DEBE** tener un conjunto de prueba propio, la versión de modelo y tokenizador fijada,
  costo y latencia por solicitud con tope, y una prueba de conformidad que se repite al
  cambiar de proveedor o de versión. Un juez automático se valida antes contra personas.
- **ENG-036 Decidir y asignar.** Una política de negocio bajo incertidumbre (sobreventa,
  reposición) **DEBE** declarar el costo de cada error, la distribución supuesta y una
  simulación con semilla contra la regla actual. Una asignación declara restricciones,
  objetivo y un verificador independiente de factibilidad, y explica por qué no hay
  solución cuando no la hay.

## 3. Productos

| Producto | Ubicación | Nota |
|---|---|---|
| Fase nueva | `specification/phase-40/` con ENG-028 a ENG-036 | Las fases anteriores no cambian; las enmiendas al plan de datos van en su fase |
| Manuales | `manuales/55-` a `manuales/64-` | Formato de los manuales 41 a 44 |
| Talleres | Módulos nuevos en `negocio-c11`, `escala-c10`, `api-ux-c5`, `analitica-c7` y un taller `decisiones-c13` | Sin paquetes externos ni red; solo `node:crypto` para criptografía |
| Correcciones | Adaptadores MongoDB y CouchDB, formularios y errores de C5 y C8, control T-05 | Según D2 |
| Referencias | `referencias.bib` y procedencia de la fase | Los libros como lectura complementaria (D8) |
| Libro, sitio, currículo y prácticas | Según D6 | Se generan desde las fuentes, nunca a mano |

## 4. Decisiones de Billy

Billy aceptó las ocho propuestas (D2 el 18 y las demás el 22 de diciembre de 2026). Puede cambiar cualquiera antes de la ola que la usa.

| Id | Decisión | Propuesta | Usada en |
|---|---|---|---|
| D1 | Número de fase | Fase 40 nueva | Ola 1 |
| D2 | Defectos del código | Corregirlos ya en la ola 0, antes de seguir con la fase 38, porque el de MongoDB pierde datos | Ola 0 |
| D3 | Orden frente a las fases 38 y 39 | Ola 0 ya; terminar la fase 38; después alternar las olas P0 de esta fase con la fase 39 | Todas |
| D4 | ¿Se enmienda el plan de datos con H24? | Sí, dentro de ENG-023, ENG-025 y ENG-026, sin contrato nuevo | Ola 9 |
| D5 | ¿Programar sin miedo lleva contrato? | No: es aprendizaje, no una propiedad del sistema | Ola 7 |
| D6 | Lugar en libro y sitio | Casos nuevos dentro de las áreas existentes; se conservan las 17 | Ola 10 |
| D7 | Fuera de alcance | Infraestructura de red, primitivas y teoría criptográfica, entrenar redes profundas, aprendizaje por refuerzo, habla, hardware y defensa | Todas |
| D8 | Citar los libros | Sí, en `referencias.bib` como lectura complementaria, sin copiar texto, código ni figuras | Ola 10 |

## 5. Olas

| Ola | Prioridad | Contenido | Puerta | Reversión |
|---|---|---|---|---|
| 0 | P0 | Corregir los defectos (D2): escritura condicional en MongoDB, 409 de CouchDB como `STALE_REVISION`, prueba de dos escrituras simultáneas, errores por campo y formularios sin JavaScript en C5 y C8. Cerrada | La prueba de concurrencia falla antes de la corrección y pasa después; `make verificar` | Revertir el commit |
| 1 | P0 | Esqueleto de la fase 40 y tema A (H1, H17): ENG-028 y manual 55. Cerrada; el 409 de la API de C5 ya explica el conflicto (H33) y la página muestra la tabla con JavaScript y sin él | Dos retenciones simultáneas no sobrevenden; la reconexión detecta el conflicto | Revertir el lote |
| 2 | P0 | Tema B (H2, H3): ENG-029, manual 56, módulo `identidad`. Cerrada | Respuesta idéntica con o sin cuenta; sesión rotada al entrar; CSRF rechazado | Revertir el lote |
| 3 | P0 | Tema C (H4, H11, H12): ENG-030, manual 57, módulos `webhook`, `cifrado-campos` y `claves`; `pagos.mjs` deja de recibir avisos sin verificar; T-05 corregido. Cerrada; claves y cifrado viven en `negocio-c11` | Una firma alterada se rechaza antes de leer el JSON; un cifrado copiado a otro ámbito no se descifra | Revertir el lote |
| 4 | P0 | Tema E (H6, H16): ENG-032, manual 59, módulo `cache-http`. Cerrada | Una respuesta con ámbito marcada `public` falla; la revisión sin cambios responde 304 | Revertir el lote |
| 5 | P0 | Tema F (H7, H8, H18, H19): ENG-033 y manual 60. Cerrada; módulo `evaluacion` en `api-ux-c5` | Una puerta de salida sin evaluación registrada no pasa; ningún resultado con personas se inventa | Revertir el lote |
| 6 | P1 | Tema D (H5, H13, H14, H15): ENG-031, manual 58, módulos `flujos`, `doble-control`, `auditoria` y `url-saliente`. Cerrada; se sumó `riesgos` para H15 | Una transición sin caso negativo se señala; la misma persona no aprueba dos veces | Revertir el lote |
| 7 | P1 | Tema G (H20, H21): manual 61, unidades nuevas del manual 35 y hooks locales. Cerrada; las unidades 12 a 16 viven en `ecosistema-app/taller-siguiente/` para no alterar el piloto validado de once unidades, y el hook es `.githooks/pre-commit`, que cada copia activa por su cuenta | Cada unidad pasa su prueba; el hook ejecuta la puerta mínima | Revertir el lote |
| 8 | P0 | Tema H (H9, H10, H22): ENG-034, ENG-035, manuales 62 y 63, módulos en `analitica-c7`. Cerrada; antes 1 falso positivo y 1 falso negativo, después 0 y 1 | Los falsos positivo y negativo actuales se miden antes y después sin borrarlos | Revertir el lote |
| 9 | P1 | Temas I y J (H23, H24): ENG-036, manual 64, taller `decisiones-c13` y enmiendas al plan de datos. Cerrada; enmiendas en ENG-023 (censura) y ENG-026 (calibración, contrafactual y explicación) | Una política que no supera a la regla actual en simulación se rechaza | Revertir el lote |
| 10 | P2 | Tema K (H25), libro, sitio, currículo, prácticas, referencias y validador de la fase 40. Cerrada: prácticas OP33-OP42, tema K en siete manuales, procedencia por área y validador ampliado. Billy aprobó la consulta de enlaces el 22 de diciembre de 2026: 23 libros de esta fase entran en `referencias.bib`; Lucena y *Python para todos* quedan fuera porque su página no respondió o estaba suspendida | `make verificar`; regeneración sin diferencias manuales | Regenerar desde el commit anterior |
| 11 | P1 | Cierre: estado honesto de la fase y republicación sin etiqueta nueva. Cerrada en local el 22 de diciembre de 2026: fase implementada en local sin validación operativa; la republicación espera la aprobación de Billy | Árbol público idéntico; Actions deshabilitado | Republicar el árbol anterior en un commit nuevo, sin forzar |

Cada lote termina con `make verificar`, un commit sin coautoría y la lista de lo que queda
sin demostrar.

### Calendario

No hay fechas comprometidas. La ola 0 puede ir ya, según D2. Las olas 1 a 9 dependen de la
ola 1 y se ordenan según D3; las P0 van primero. La ola 10 necesita las anteriores y la
ola 11 cierra. Cada ola se aprueba antes de empezar la siguiente.

### Definición de terminado

- Los nueve contratos tienen aceptación, prueba, responsable, costo y criterio de retiro.
- Cada manual tiene un recorrido ejecutable, un caso adverso, un ejercicio y su solución.
- Los defectos de la ola 0 tienen una prueba que falla sin la corrección.
- Los talleres pasan sus pruebas sin red ni paquetes externos.
- Ningún texto copia párrafos, código ni figuras de los libros, ni nombra los sistemas
  estudiados.
- Lo no demostrado queda escrito: pruebas con usuarios reales, auditoría de seguridad
  externa, proveedor de identidad real, evaluación con anotadores independientes y modelos
  de lenguaje reales.

## 6. Riesgos

| Riesgo | Mitigación |
|---|---|
| Copiar contenido protegido de los libros | Se usan como fuente de temas; texto y código se escriben desde cero; revisión antes de cada commit |
| Que un taller de criptografía o identidad se use como implementación de producción | Solo primitivas de `node:crypto`; cada módulo declara su límite y recomienda bibliotecas y proveedores auditados |
| Presentar como hecha una evaluación con personas | ENG-033 exige registro real; el taller solo valida la estructura y marca lo humano como pendiente |
| Tres fases abiertas a la vez | D3 fija el orden; las olas se aprueban una por una |
| Que la lectura de libros de más de mil páginas haya omitido algo | Cada hallazgo cita capítulo; lo leído solo por encabezados está declarado y puede revisarse después |

## 7. Qué no hace este plan

- No enseña infraestructura de red, primitivas criptográficas propias, entrenamiento de
  redes profundas, aprendizaje por refuerzo, habla, hardware ni defensa (D7).
- No modifica `specification/COBRIA-CORE-1.0.md`, `replication/results/` ni las evidencias
  selladas.
- No usa datos reales de personas, secretos reales ni servicios externos.
- No despliega el sitio, no crea etiquetas y no consulta ni ejecuta GitHub Actions.
