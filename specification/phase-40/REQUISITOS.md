# Requisitos de la fase 40

Estos contratos continúan ENG-001 a ENG-022 de las fases
[19](../phase-19/REQUISITOS-ENGINEERING.md), [37](../phase-37/REQUISITOS.md) y
[38](../phase-38/REQUISITOS.md) y no amplían COBRIA Core 1.0. Un equipo adopta solo los que
correspondan a sus riesgos.

| ID | Área | Estado | Obligación |
|---|---|---|---|
| ENG-028 | datos | implementado | Ver abajo. |
| ENG-029 | seguridad | implementado | Ver abajo. |
| ENG-030 | seguridad | implementado | Ver abajo. |
| ENG-031 | seguridad | implementado | Ver abajo. |
| ENG-032 | operación | implementado | Ver abajo. |
| ENG-033 | experiencia | implementado | Ver abajo. |
| ENG-034 | analítica | implementado | Ver abajo. |
| ENG-035 | analítica | implementado | Ver abajo. |
| ENG-036 | decisión | implementado | Ver abajo. |

Los nueve contratos se desarrollan abajo.

## ENG-028 — Escrituras simultáneas

**Problema.** Con una instancia en memoria, comprobar y escribir ocurren sin interrupción.
Con dos instancias y un almacén compartido, entre la lectura y la escritura pasa tiempo: las
dos leen «queda un cupo» y se venden dos plazas; dos personas guardan la misma revisión y la
última pisa a la primera sin aviso. Una guía que trabajó sin conexión reenvía su cambio
sobre un registro que otra persona ya modificó.

**Obligación.**

1. Una regla de revisión o de capacidad **DEBE** comprobarse y escribirse en una sola
   operación condicional del almacén (escribir si la revisión coincide, descontar si
   alcanza). Leer y después escribir es un defecto.
2. Cada adaptador de almacenamiento **DEBE** pasar una prueba de conformidad con dos
   escrituras simultáneas de la misma revisión: una gana y la otra recibe
   `STALE_REVISION`. Un conflicto del motor (clave duplicada, 409) se informa como
   `STALE_REVISION`, nunca como fallo del proveedor.
3. Una retención de capacidad **DEBE** ser idempotente por su id: repetirla, incluso a la
   vez, no descuenta dos veces.
4. Una operación sin conexión **DEBE** encolarse con su revisión base y su clave
   idempotente. Al reconectar, un `STALE_REVISION` pasa a una lista de conflictos para que
   la persona decida; no se reintenta a ciegas ni se descarta en silencio. Un reenvío de un
   cambio ya aplicado devuelve el mismo resultado y no es un conflicto.

**Aceptación observable.** Con un cupo y dos instancias que leen y después escriben, las
dos retenciones tienen éxito: es la sobreventa que el contrato prohíbe. Con la operación
condicional, una gana y la otra falla con `HOLD_NO_CAPACITY`; diez retenciones sobre cinco
cupos dejan exactamente cinco. La misma retención enviada dos veces a la vez descuenta una
sola. Un cambio sin conexión sobre la revisión 1, cuando el registro ya va en la 2, falla
con `STALE_REVISION` y queda en `conflicts`. En los adaptadores de MongoDB y CouchDB, dos
escrituras simultáneas dan una sola aceptada y un `STALE_REVISION`.

**Prueba.** `replication/examples/negocio-c11/test/concurrencia.test.mjs`,
`replication/examples/ecosistema-app/test/concurrencia-adaptadores.test.mjs` y
`replication/examples/engineering-lab/test/engineering.test.mjs`.

**Responsable.** Quien diseña el almacenamiento y quien escribe cada adaptador.

**Costo.** Un índice único o una condición por escritura, una prueba de conformidad por
adaptador, guardar las claves idempotentes y una pantalla para resolver conflictos.

**Límite.** El almacén del taller es simulado con pausas: muestra la carrera, pero no prueba
el aislamiento de un motor real. La prueba de los adaptadores usa dobles fieles, no un
MongoDB ni un CouchDB en ejecución.

**Retiro.** No se retira mientras haya más de un escritor posible sobre el mismo dato.

## ENG-029 — Identidad y sesiones

**Problema.** Una contraseña guardada con un hash rápido se rompe en horas si la tabla se
filtra. Un login que dice «ese correo no existe» entrega la lista de clientes. Sin límite de
intentos, cualquiera prueba contraseñas sin fin. Un enlace de restablecimiento que no vence
sirve a quien lea un correo viejo. Una sesión que no rota al entrar se puede fijar de
antemano, y una que solo se borra en el navegador sigue viva para quien copió la cookie.

**Obligación.**

1. Una contraseña **DEBE** guardarse con una función de derivación lenta (scrypt, argon2id
   o bcrypt), sal por usuario y parámetros versionados. Al subir la versión, la contraseña
   se vuelve a derivar en el siguiente ingreso correcto. La comparación es en tiempo
   constante.
2. El login **DEBE** responder el mismo error, con el mismo mensaje y el mismo trabajo,
   exista o no la cuenta, y limitar los intentos por cuenta contándolos también para
   correos sin cuenta.
3. El restablecimiento **DEBE** responder lo mismo exista o no la cuenta y usar un token
   aleatorio de un uso, con vencimiento, guardado como huella. Al usarlo se cierran las
   sesiones de la cuenta.
4. La sesión del navegador **DEBE** usar una cookie `HttpOnly`, `Secure` y `SameSite`, con
   identificador aleatorio que rota al entrar. Vence por inactividad y por duración
   máxima, y salir la revoca en el servidor.
5. Toda petición que cambia estado **DEBE** traer el token CSRF de su sesión y venir del
   origen propio. Una petición GET no cambia estado.
6. Se **DEBE** declarar cuándo se delega en un proveedor de identidad (OIDC): varias
   aplicaciones, cuentas de terceros, MFA o auditoría externa.

**Aceptación observable.** La tabla de cuentas no contiene la contraseña, y la misma
contraseña con otra sal da otra huella. El ingreso fallido con y sin cuenta da el mismo
código y mensaje. Tras cinco fallos, el correo queda bloqueado 15 minutos, tenga cuenta o
no. Entrar con una sesión anterior la revoca y entrega otro identificador. Una cuenta con
parámetros de la versión 1 queda en la versión 2 después de entrar. Un POST sin token o
desde otro origen falla con `ID_CSRF_REJECTED`. Después de salir, la sesión falla con
`ID_SESSION_INVALID`; después de 30 minutos sin uso, con `ID_SESSION_EXPIRED`. Un token de
restablecimiento falla al segundo uso y después de vencer, y su uso cierra las sesiones
abiertas.

**Prueba.** `replication/examples/escala-c10/test/identidad.test.mjs`.

**Responsable.** Quien diseña la autenticación de la aplicación.

**Costo.** Tiempo de derivación en cada ingreso (decenas de milisegundos por diseño), un
almacén de sesiones y de intentos compartido entre instancias, envío de correo y una
decisión escrita sobre el proveedor de identidad.

**Límite.** El taller vive en memoria y en un proceso. No implementa MFA, OIDC, envío real
de correo ni recuperación sin acceso al correo, y sus parámetros de scrypt son de ejemplo.

**Retiro.** Las obligaciones 1 a 3 se trasladan al proveedor cuando la aplicación delega
la identidad en OIDC. Las 4 y 5 siguen siendo de la aplicación.

## ENG-030 — Criptografía aplicada

**Problema.** Un webhook es una petición que cualquiera puede enviar; si se cree sin
comprobarla, alguien marca como pagado lo que no se pagó. Verificar la firma después de
interpretar y volver a serializar el JSON hace fallar avisos legítimos o, peor, lleva a
saltarse la verificación. Un campo sensible cifrado sin contexto se puede copiar a otro
registro y se descifra igual. Una sola clave para todo no se puede rotar, y una huella
SHA-256 sin clave no protege contra quien reescribe el dato, porque la recalcula.

**Obligación.**

1. Se usan primitivas de biblioteca (`node:crypto`), nunca propias.
2. Un aviso firmado **DEBE** verificarse con HMAC sobre el cuerpo crudo, con comparación en
   tiempo constante y marca de tiempo dentro de una ventana, **antes** de interpretarlo.
   Cada secreto lleva un `kid`; durante la rotación se aceptan dos y después se retira el
   viejo. Un sistema de pagos no acepta un aviso que no pasó por el verificador.
3. Un campo cifrado **DEBE** usar cifrado autenticado (AES-256-GCM o equivalente) con IV
   aleatorio y con el ámbito, el identificador, la revisión y el campo como datos
   asociados. Un fallo al descifrar se informa con un solo código, sin decir la causa.
4. Cada clave **DEBE** tener versión y un propósito único; las subclaves se derivan con
   HKDF. Rotar deja descifrar lo viejo; retirar una clave borra su material y deja
   ilegible lo que no se recifró (borrado criptográfico).
5. Una huella que protege contra manipulación **DEBE** llevar clave (HMAC) o firma, sobre
   una forma canónica del dato.
6. Todo valor que no debe adivinarse (tokens, IV, claves) **DEBE** venir de un generador
   criptográfico.

**Aceptación observable.** Una firma alterada se rechaza con `WEBHOOK_SIGNATURE_INVALID`
aunque el cuerpo ni siquiera sea JSON, lo que muestra que se verifica antes de interpretar.
El mismo cuerpo vuelto a serializar no verifica. Un aviso con 301 segundos de diferencia
cae fuera de la ventana. Con `k-1` y `k-2` vigentes verifican los dos; al retirar `k-1`,
falla con `WEBHOOK_KEY_UNKNOWN`. `crearPagos` sin verificador falla, y un objeto sin
verificar falla con `PAYMENT_EVENT_UNVERIFIED` sin cambiar el pago. Un teléfono cifrado en
`reserva-sur` no se descifra con otro ámbito, otro registro, otro campo u otra revisión,
ni con un byte cambiado. Tras rotar y retirar la clave vieja, lo recifrado se lee y lo
olvidado no. Una proyección alterada no verifica contra su huella con clave, aunque el
atacante recalcule su SHA-256.

**Prueba.** `replication/examples/negocio-c11/test/webhook.test.mjs` y
`replication/examples/negocio-c11/test/cifrado-campos.test.mjs`.

**Responsable.** Quien integra un proveedor y quien diseña el almacenamiento de datos
sensibles.

**Costo.** Guardar el cuerpo crudo antes de interpretarlo, un servicio de claves, un
proceso de rotación con recifrado y una huella con clave en cada proyección protegida.

**Límite.** Las claves viven en memoria. El taller no cifra la base entera, no gestiona
respaldos ni usa un servicio de claves real. Corrige el control de T-05 del
[modelo de amenazas](../THREAT-MODEL-1.1.md), pero no reemplaza una revisión criptográfica
externa.

**Retiro.** No se retira mientras haya avisos externos, datos sensibles o derivados que se
puedan manipular.

## ENG-032 — Caché HTTP y plazos

**Problema.** Sin política declarada, cada ruta hereda lo que decida el servidor, la CDN o
el navegador. Una respuesta con ámbito que una caché compartida guarda se entrega al
siguiente visitante: es una fuga entre reservas. Sin ETag, cada consulta reenvía datos que
no cambiaron. Sin plazo total, un servicio sigue trabajando para un cliente que ya se
rindió, y un reintento que obedece un `Retry-After` largo excede lo que el cliente esperaba.

**Obligación.**

1. Cada ruta **DEBE** declarar su política de caché con un tipo conocido (pública
   inmutable, pública breve, privada con revalidación o sensible). Una ruta sin política
   falla cerrada.
2. Una respuesta con ámbito **NUNCA DEBE** ser `public` y declara `Vary` por las
   credenciales. Los datos sensibles usan `no-store`.
3. La ETag **DEBE** derivarse del ámbito, el identificador y la revisión, y una petición
   condicional con la ETag vigente **DEBE** responder 304 sin cuerpo.
4. Una petición **DEBE** llevar un plazo total que se propaga a los servicios que llama.
   Un paso sin tiempo suficiente falla con `DEADLINE_EXCEEDED` en lugar de empezar.
5. Un reintento solo ocurre ante errores transitorios, respeta `Retry-After` y no se hace
   si la espera excede el plazo. 0-RTT solo se permite en métodos que no cambian nada.

**Aceptación observable.** Declarar `/api/reservas` con ámbito y tipo pública falla con
`CACHE_SCOPED_PUBLIC`, y una ruta sin política, con `CACHE_POLICY_MISSING`. La ruta de
observaciones responde `private, no-cache` con `Vary: Cookie, Authorization`, y la de
cuenta, `no-store` sin ETag. Con la ETag de la revisión 4, la misma revisión responde 304
sin cuerpo y la revisión 5, 200. Dos reservas con la misma revisión no comparten ETag. Con
un plazo de 3000 ms, a los 2200 ms la cabecera propaga 800 y a los 2700 ms un paso de
500 ms falla. Un 503 con `Retry-After: 2` dentro de un plazo de 4 s se reintenta a los
2000 ms; un 429 con `Retry-After: 10` no.

**Prueba.** `replication/examples/escala-c10/test/cache-http.test.mjs`.

**Responsable.** Quien define las rutas del servicio y quien configura la CDN.

**Costo.** Declarar cada ruta, calcular la ETag y atender las peticiones condicionales, y
pasar el plazo por cada llamada interna.

**Límite.** El taller calcula cabeceras y decisiones; no comprueba lo que guarda una CDN
real ni mide la red. Las idas y vueltas por protocolo son el caso de una conexión nueva sin
pérdidas.

**Retiro.** No se retira mientras haya cachés compartidas o llamadas entre servicios.

## ENG-033 — Probar con personas

**Problema.** Las pruebas automáticas dicen que el formulario guarda, no que una guía logra
usarlo en el sendero. Sin objetivos medibles, «es fácil de usar» no se puede refutar. Un
informe de usabilidad inventado o generado parece evidencia y no lo es. Una acción
irreversible sin confirmación, o una cara sin forma de deshacer, convierte un descuido en
una pérdida.

**Obligación.**

1. Antes de salir a producción, el sistema **DEBE** tener objetivos de usabilidad medibles
   por tarea: éxito, tiempo o errores, con su umbral.
2. **DEBE** existir una evaluación registrada: sesiones con usuarios representativos (al
   menos cinco por ronda) o, como mínimo, una evaluación heurística con gravedad de 0 a 4.
   Un hallazgo mayor o catastrófico necesita una decisión antes de salir.
3. Cada sesión **DEBE** registrar seudónimo, consentimiento, fecha, evaluador, perfil y
   referencia a la evidencia. **Ningún resultado con personas se simula**: un registro de
   origen sintético o generado se rechaza, y los ejemplos se marcan como ejercicio y nunca
   cuentan para la puerta.
4. Las acciones principales **DEBEN** funcionar sin JavaScript, y los errores se informan
   por campo con `aria-invalid` (taller C5, ola 0).
5. Una acción irreversible **DEBE** pedir confirmación, nombrando el objeto si el costo es
   alto, y una acción cara y reversible **DEBE** ofrecer deshacer.

**Aceptación observable.** Un objetivo de éxito de 80 (en lugar de 0,8) falla con
`USABILITY_GOAL_INVALID`. Una sesión de origen simulado, sintético o de un modelo de
lenguaje falla con `EVAL_SYNTHETIC_RESULT`; con nombre en lugar de seudónimo, con
`EVAL_PARTICIPANT_NOT_PSEUDONYMOUS`; sin consentimiento, con `EVAL_CONSENT_REQUIRED`. Con 4
de 5 éxitos, el contraste informa 0,8 con un intervalo de Wilson que va de menos de 0,4 a
más de 0,95. La puerta sin evaluación no pasa, y con cinco sesiones marcadas como ejercicio
tampoco, salvo en modo de prueba, que lo declara. Un hallazgo de gravedad 3 sin decisión
bloquea la puerta, y con decisión la deja pasar en nivel mínimo.

**Prueba.** `replication/examples/api-ux-c5/test/evaluacion.test.mjs` y, para la
obligación 4, `replication/examples/api-ux-c5/test/http.test.mjs`.

**Responsable.** Quien diseña la interacción y quien decide la salida a producción.

**Costo.** Reclutar a cinco personas representativas por ronda, conducir y registrar las
sesiones con consentimiento, y una inspección heurística con más de un evaluador.

**Límite.** El taller valida y resume registros; no conduce sesiones ni sustituye a un
especialista. COBRIA no tiene todavía sesiones reales con su propio taller: queda como
evidencia externa pendiente.

**Retiro.** No se retira mientras el sistema tenga usuarios.

## ENG-031 — Abuso y controles internos

**Problema.** Las pruebas recorren el camino feliz; quien abusa confirma sin pagar, paga
dos veces, canjea el mismo cupón en diez pestañas o manda su propio precio. Dentro de la
organización, una sola persona puede reembolsar o cambiar la cuenta donde se deposita el
dinero, soporte entra a cualquier cuenta sin dejar rastro y el registro de auditoría se
edita como cualquier tabla. Una URL que configura el cliente lleva al servidor a consultar
su propia red interna.

**Obligación.**

1. Cada transición de un flujo de negocio **DEBE** tener casos negativos de saltar,
   repetir y concurrencia, y la cobertura se revisa: una transición sin ellos se señala.
   El precio lo calcula el servidor y un cupón se canjea con una operación condicional.
2. Una operación de dinero sensible (reembolso, cambio de cuenta bancaria) **DEBE** exigir
   dos personas distintas con el rol declarado, sobre exactamente los datos aprobados y
   antes de que venza la solicitud.
3. La suplantación de soporte **DEBE** declarar motivo, caso y plazo, avisar a la persona,
   negar las acciones sensibles y auditar cada acción con el agente y la cuenta.
4. El registro de auditoría **DEBE** ser encadenado con una clave que no tiene quien opera
   la base, verificable y anclado periódicamente.
5. Una URL saliente configurada por el cliente **DEBE** pasar un guardián: https, puerto
   permitido, sin credenciales, ninguna dirección interna tras resolver, conexión a la IP
   validada y cada redirección validada otra vez. El destino de regreso solo acepta rutas
   propias, los enlaces absolutos no usan el Host del cliente y cada dato se escapa según
   su contexto.
6. El registro de riesgos **DEBE** tener dueño, apetito, tratamiento y fecha de revisión
   por riesgo; los proveedores críticos tienen plan de salida y existe un canal de
   divulgación (`SECURITY.md`).

**Aceptación observable.** Confirmar sin pagar falla con `FLOW_STEP_SKIPPED`; pagar otra
vez con otra clave, con `FLOW_STEP_REPEATED`, y con la misma clave devuelve el mismo
resultado sin cobrar dos veces. Dos peticiones simultáneas sobre cada transición: una gana
y la otra recibe `STALE_REVISION`. Un precio enviado por el cliente se ignora y se informa.
Diez canjes simultáneos del mismo cupón por la misma persona: uno pasa. Aprobar la propia
solicitud falla con `DUAL_SAME_PERSON`; aprobar dos veces, con `DUAL_ALREADY_APPROVED`;
ejecutar con otra cuenta bancaria, con `DUAL_DATA_CHANGED`. Suplantar sin motivo falla con
`IMPERSONATION_REASON_REQUIRED` y cambiar la cuenta bancaria suplantando, con
`IMPERSONATION_ACTION_FORBIDDEN`. La verificación de la auditoría delata un cambio, un
borrado, un reordenamiento y, con ancla, un corte de la cola. `https://169.254.169.254/`,
`https://2130706433/`, `[::1]` y un nombre que resuelve a 10.0.0.5 fallan con
`URL_INTERNAL_ADDRESS`, también cuando llegan por redirección.

**Prueba.** `replication/examples/negocio-c11/test/doble-control.test.mjs`, con
`test/flujos.test.mjs` y `test/url-saliente.test.mjs`.

**Responsable.** Quien diseña cada flujo de negocio y quien administra roles, soporte y
auditoría.

**Costo.** Escribir tres casos negativos por transición, una segunda persona disponible
para aprobar, una clave de auditoría custodiada aparte y resolver nombres antes de cada
llamada saliente.

**Límite.** Almacenes y resolutor de nombres simulados; el guardián no reemplaza un
cortafuegos de salida. El registro de riesgos se revisa en estructura, no en contenido. No
hay auditoría de seguridad externa.

**Retiro.** No se retira mientras el sistema maneje dinero o datos de otras personas.

## ENG-034 — Búsqueda evaluada

**Problema.** Un buscador se cambia porque «BM25 es mejor» y nadie mide si lo es con las
consultas del negocio. La tolerancia a errores de tecleo arregla «tukan» y, sin que nadie
lo note, confunde «llueve» con «lleve». Un recuperador que cita evidencia acepta
«colibrí enfermo» porque encontró «colibrí».

**Obligación.**

1. Un buscador **DEBE** declarar su normalización, su índice y su fórmula de orden.
   Cambiar cualquiera es cambiar el buscador.
2. **DEBE** evaluarse con juicios de relevancia fijados antes de ejecutarlo (precisión en
   k y nDCG en k), y una mejora se declara solo si la comparación pareada por consulta la
   sostiene.
3. Cuando el buscador cita evidencia, un término de la consulta que el corpus no contiene
   **DEBE** producir abstención, y coincidir solo en un término presente en todos los
   documentos no cita nada.
4. Los casos difíciles conocidos (falsos positivos y negativos) se conservan en los datos
   y se miden antes y después del cambio.
5. Esto se suma a `specification/analytics-ai/policy.json` sin contradecirla.

**Aceptación observable.** Con 12 guías y 8 consultas juzgadas, el buscador ingenuo
obtiene nDCG@3 de 0,786 y BM25 con normalización y tolerancia, 0,847. La comparación
pareada da 2 consultas que mejoran, 1 que empeora (la tolerancia confunde «llueve» con
«lleve») y 5 iguales, con p = 0,75: no se declara mejora. En las diez consultas del
recuperador actual, antes hay 6 aciertos, 1 falso positivo (q9, «colibri enfermo») y 1
falso negativo (q10, «ave pequeña que poliniza»). Con el modo evidencia, q9 se abstiene
por «enfermo» y queda 0 falsos positivos; q10 sigue siendo un falso negativo, porque la
relación es semántica y un buscador léxico no la conoce. Una consulta sin juicios falla
con `SEARCH_JUDGMENTS_REQUIRED`.

**Prueba.** `replication/examples/analitica-c7/test/buscador.test.mjs`.

**Responsable.** Quien mantiene el buscador y quien fija los juicios de relevancia.

**Costo.** Escribir juicios antes de cambiar, ampliar el conjunto de consultas y repetir la
comparación en cada cambio.

**Límite.** Corpus y juicios didácticos, ocho consultas, español solamente, índice en
memoria. Con tan pocas consultas, solo una mejora casi unánime sería significativa.

**Retiro.** No se retira mientras el producto tenga búsqueda.

## ENG-035 — Modelos de lenguaje en el producto

**Problema.** Una función usa «el último modelo» del proveedor y un día responde distinto
sin que nadie haya cambiado nada. El costo se descubre en la factura. Se cambia de
proveedor por precio y el nuevo inventa citas. Un juez automático puntúa las respuestas y
nadie comprobó que coincida con lo que diría una persona.

**Obligación.**

1. Una función con modelo de lenguaje **DEBE** tener su propio conjunto de prueba, de al
   menos cinco casos, y fijar la versión del modelo y del tokenizador.
2. **DEBE** declarar precios con fuente, fecha y si son supuestos, y topes de costo por
   solicitud y de latencia p95; el uso real se revisa contra esos topes, incluido el
   tiempo al primer token y el descuento de la caché de prefijo.
3. **DEBE** tener una prueba de conformidad determinista (formato, citas solo de la
   evidencia entregada, abstención sin evidencia), repetida para ver la variación entre
   ejecuciones, que se vuelve a pasar al cambiar de proveedor o de versión.
4. Un juez automático **DEBE** validarse antes contra juicios de personas, con acuerdo y
   kappa; por debajo del mínimo no se usa.
5. Una búsqueda aproximada por embeddings **DEBE** medir su recall frente a la exacta.

**Aceptación observable.** `proveedor-a@latest` falla con `LLM_VERSION_NOT_PINNED`; un
conjunto de dos casos, con `LLM_TEST_SET_REQUIRED`; precios sin fuente, con
`LLM_PRICE_UNSOURCED`. Una solicitud de 2000 tokens de entrada (1500 en caché) y 300 de
salida cuesta 0,00645 con los precios supuestos, y 0,0105 sin caché. Veinte registros sin
caché y con el doble de latencia disparan `costo-p95-sobre-tope` y
`latencia-p95-sobre-tope`. Un proveedor simulado que inventa citas obtiene conformidad
0,84 y el cambio falla con `LLM_CONFORMANCE_FAILED`. Un juez que coincide con 19 de 20
juicios tiene kappa 0,9 y es usable; uno que siempre dice «buena» tiene kappa 0 y no lo es.
Con 400 vectores, la búsqueda aproximada revisa unos 15 por consulta y su recall frente a
la exacta se mide.

**Prueba.** `replication/examples/analitica-c7/test/presupuesto-modelo.test.mjs`.

**Responsable.** Quien integra el modelo en el producto y quien aprueba el presupuesto.

**Costo.** Mantener el conjunto de prueba, registrar tokens y latencias por solicitud,
juicios humanos para validar el juez y repetir la conformidad en cada cambio.

**Límite.** El taller no llama a ningún modelo real: usa dobles de prueba deterministas.
Los juicios humanos de la prueba son de ejercicio; validar un juez real exige personas.
Precios y latencias son supuestos. No hay evaluación de un modelo de lenguaje real.

**Retiro.** Cuando la función deja de usar un modelo de lenguaje.

## ENG-036 — Decidir y asignar

**Problema.** La reserva decide sobrevender porque «siempre falta alguien», sin saber cuánto
cuesta dejar a una familia sin cupo. Pide a la tienda lo mismo que la semana pasada. Arma
los turnos de guías a mano y, cuando no cierran, nadie sabe si es imposible o si faltó
buscar. Una consulta frecuente recorre toda la colección y nadie lo nota hasta que crece.

**Obligación.**

1. Una política de negocio bajo incertidumbre (sobreventa, reposición) **DEBE** declarar
   el costo de cada error y la distribución que supone, con su fuente y si es un supuesto.
2. **DEBE** compararse con la regla actual en una simulación con semilla y escenarios
   comunes, y adoptarse solo si el intervalo al 95 % de la diferencia de costo queda
   entero a su favor. Una política que no supera a la regla actual se rechaza.
3. Una asignación **DEBE** declarar restricciones y objetivo, y su resultado pasa por un
   verificador de factibilidad independiente del buscador.
4. Cuando no hay solución, **DEBE** explicar por qué con condiciones que se puedan
   comprobar a mano, y el valor de relajar una restricción (precio sombra) se puede
   calcular.
5. Cada consulta frecuente **DEBE** usar un índice; la revisión antes de salir lo comprueba.

**Aceptación observable.** Con 12 cupos, precio 15 000, compensación 60 000 y 88 % de
llegada, el costo esperado exacto es 21 600 si se aceptan 12, 22 634 con 13 y 44 166 con
14. La simulación con semilla 21 coincide con el valor exacto a menos de 3 %, y aceptar 13,
14 o 16 falla con `POLICY_NOT_BETTER_THAN_CURRENT`. Con 80 % de llegada y un vale de
20 000, el óptimo es aceptar 14 y se adopta. Para las capas, con demanda Poisson de media
20, sobrante 2000 y faltante 6000, la cantidad crítica es 23 (fracción 0,75), y supera a
pedir 20. El día de cinco salidas se asigna con costo 6 y el verificador no encuentra
violaciones. Si una salida pide francés, `ASSIGNMENT_INFEASIBLE` explica «s2 necesita 1
guía con fr y solo hay 0». Una salida más para un guía de planta vale 3; para uno de fuera,
0. Una consulta del día sin índice recorre 1000 reservas y falla con `QUERY_FULL_SCAN`.

**Prueba.** `replication/examples/decisiones-c13/test/politica.test.mjs`, con
`test/asignacion.test.mjs` y `test/indices.test.mjs`.

**Responsable.** Quien decide la política y quien arma la asignación.

**Costo.** Declarar costos y distribuciones con el negocio, mantener la simulación y
volver a correrla cuando cambian los supuestos.

**Límite.** Un periodo, demanda alta y llegadas independientes; búsqueda exacta solo para
problemas pequeños; almacén en memoria. Las cifras son supuestos didácticos.

**Retiro.** No se retira mientras la política o la asignación decidan sobre clientes o
personal.
