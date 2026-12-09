# Requisitos de COBRIA Engineering ampliado

Estos contratos continúan ENG-001 a ENG-008 de la
[fase 19](../phase-19/REQUISITOS-ENGINEERING.md) y no amplían COBRIA Core 1.0. Un equipo
adopta solo los que correspondan a sus riesgos.

| ID | Área | Estado | Obligación |
|---|---|---|---|
| ENG-009 | capacidad | implementado | Modelo de carga con usuarios simultáneos por rol, operaciones, escuchas, escrituras y picos por nivel; lo supuesto se marca como supuesto. |
| ENG-010 | datos | implementado | Declarar qué límite del almacén llega primero, cómo se reparte por inquilino o grupo y cómo se limita la tasa entre instancias sin usar la IP como identidad. |
| ENG-011 | operación | implementado | Ver abajo. |
| ENG-012 | seguridad | implementado | Ver abajo. |
| ENG-013 | rendimiento | implementado | Ver abajo. |
| ENG-014 | planificación | implementado | Ver abajo. |

ENG-009, ENG-010 y ENG-014 se desarrollan abajo; los demás, cuando se implementen.

## ENG-009 — Capacidad

**Problema.** «Tiene que aguantar a todo el país» no se puede probar. Sin un modelo, nadie
sabe cuántas conexiones, escrituras ni bytes supone esa meta, y el primer aviso es la caída.

**Obligación.** Un sistema que declara una meta de usuarios **DEBE** tener un modelo de
carga que:

1. separe cuentas registradas de usuarios simultáneos en la hora pico, por rol;
2. derive operaciones y escrituras por segundo, escuchas en vivo y bytes acumulados;
3. lo haga por nivel de crecimiento (por ejemplo, piloto, año 1 y diseño), con niveles crecientes;
4. registre la fuente de cada dato (supuesto o medido) y marque el resultado como
   proyección sintética mientras quede algún supuesto.

**Aceptación observable.** `proyectarCarga` devuelve los totales por nivel y la marca
`PROYECCION_SINTETICA` o `MODELO_MEDIDO`; un dato sin fuente, una fracción mayor que 1 o
niveles que no crecen se rechazan con un código `LOAD_*`.

**Prueba.** `replication/examples/escala-c10/test/modelo-carga.test.mjs`.

**Responsable.** Quien diseña la arquitectura; el dueño del producto fija los niveles.

**Costo.** Medir cada supuesto en staging o con el uso real y actualizar el modelo.

**Límite.** El modelo es tan bueno como sus supuestos; no sustituye una prueba de carga.

**Retiro.** Se reemplaza cuando todos sus datos son medidos y otro modelo los incorpora.

## ENG-010 — Partición, límites del almacén y límite de tasa

**Problema.** Se suele pensar en conexiones, pero el primer límite que se alcanza puede
ser otro: el tamaño de la base, las escrituras por segundo o la descarga. Añadir
instancias tampoco sirve si un solo inquilino no cabe en una. Y un límite de peticiones
que cada instancia cuenta por su cuenta, o que identifica por IP, deja pasar demasiado o
bloquea a quien no debe.

**Obligación.** El diseño **DEBE**:

1. comparar la carga de cada nivel con los límites publicados del almacén y declarar cuál
   se alcanza primero;
2. calcular las instancias necesarias con un uso objetivo menor que 100 %;
3. enrutar por ámbito (inquilino o grupo) de forma estable y rechazar operaciones sin ámbito;
4. detectar claves calientes y comprobar que ningún inquilino supere por sí solo una instancia;
5. limitar la tasa con un almacén compartido entre instancias, por actor y ámbito, nunca por IP;
6. hacer las tareas programadas por lotes acotados, con cursor para reanudar.

**Aceptación observable.** Con el escenario del taller, el nivel de diseño agota primero
los bytes y necesita siete instancias; dos instancias del servicio con almacén compartido
permiten exactamente el máximo; una tarea interrumpida se reanuda sin repetir ámbitos.

**Prueba.** `replication/examples/escala-c10/test/particion.test.mjs` y
`replication/examples/escala-c10/test/limite-tasa.test.mjs`.

**Responsable.** Quien diseña la arquitectura de datos.

**Costo.** Más instancias, un almacén compartido para el límite y migraciones cuando se
reubica un inquilino.

**Límite.** Los límites del taller son de un almacén hipotético; deben reemplazarse por los
del proveedor. El taller no mide un motor real ni arranques en frío.

**Retiro.** Una partición se retira cuando la carga vuelve a caber en una instancia con el
uso objetivo; se migra primero y se retira después.

## ENG-011 — Alcance mundial

**Problema.** Con usuarios lejos de la región, la distancia pone un piso que ningún
proveedor baja: la luz en fibra tarda. Cada conexión nueva paga varias idas y vueltas más
y cada consulta en serie paga otra. Además, que el navegador diga «en línea» no significa
que la base responda, y una caché local sin límite muestra datos viejos como si fueran
actuales.

**Obligación.** La aplicación **DEBE**:

1. declarar su región y, por zona de usuarios, un presupuesto de latencia;
2. calcular el mínimo físico de cada zona con las idas y vueltas reales de una pantalla y
   compararlo con el presupuesto antes de elegir región;
3. reutilizar conexiones con un grupo acotado, sin abrir una por operación;
4. guardar en el equipo una caché por ámbito con tiempo de frescura y límite de
   vencimiento, marcando lo vencido cuando lo sirve;
5. decidir el estado de la conexión sondeando la base con tiempo máximo, distinguiendo
   «sin red», «degradado» y «base caída».

**Aceptación observable.** En el taller, con tres consultas en serie la mejor región cubre
el 60 % de los usuarios; con una sola consulta y conexión reutilizada cubre todas las
zonas, y con las tres consultas y sin reutilizar la conexión no cubre ninguna.
Diez operaciones con un grupo de dos abren dos conexiones. Sin red, la caché sirve lo
vencido hasta su límite y después informa el error. Dos sondeos fallidos seguidos
declaran la base caída aunque el navegador esté en línea.

**Prueba.** `replication/examples/escala-c10/test/conexion.test.mjs`.

**Responsable.** Quien opera la aplicación.

**Costo.** Juntar consultas en el servidor, mantener el grupo de conexiones, decidir qué
datos pueden mostrarse vencidos y sondear la base.

**Límite.** El taller calcula el mínimo físico con un factor de ruta supuesto; no mide
latencia entre regiones ni representa a un proveedor. Una medición real se hace desde
cada zona contra staging.

**Retiro.** Si todos los usuarios quedan en la misma zona que la región, el presupuesto
por zona se reduce a uno y la caché vencida puede retirarse.

## ENG-012 — Seguridad web aplicada

**Problema.** Una política de contenido con `'unsafe-inline'` deja ejecutar lo que un
atacante logre inyectar. Un CORS que refleja cualquier origen, un archivo subido que se
sirve sin revisar, un secreto que nunca se rota o una dependencia vulnerable que no
bloquea la publicación abren la puerta aunque el resto esté bien. Y el error más común
entre inquilinos no se ve en las pruebas positivas: un endpoint que busca por id y olvida
comprobar el ámbito.

**Obligación.** Cada ambiente **DEBE**:

1. enviar una CSP sin `'unsafe-inline'` ni `'unsafe-eval'` en scripts y estilos, con
   `object-src 'none'`, `base-uri` y `frame-ancestors`, además de HSTS, `nosniff` y
   `Referrer-Policy`; la alternativa a lo inline es un nonce por respuesta;
2. cargar recursos de otro origen solo con integridad (SRI), o servirlos desde el propio;
3. responder CORS solo a una lista explícita de orígenes por ambiente, sin comodín y sin
   orígenes locales en producción;
4. exigir MFA a los administradores y activar la atestación de la app donde exista;
5. dejar cada subida en cuarentena, decidir su tipo por el contenido y servirla solo
   después del análisis, como descarga y dentro de su ámbito;
6. declarar sus secretos por nombre, nunca por valor, con fecha de rotación y plazo máximo;
7. bloquear la publicación cuando la auditoría de dependencias encuentra severidad igual o
   mayor que el umbral;
8. tener un caso negativo de aislamiento por endpoint: lo creado por un inquilino no se
   lee, lista, cambia ni borra desde otro.

**Aceptación observable.** En el taller, la política con nonce no tiene hallazgos y la que
usa `'unsafe-inline'` sí; un PDF con acciones automáticas queda rechazado; olvidar el
ámbito en cualquiera de los cuatro endpoints se detecta como fuga y un endpoint sin caso
negativo cuenta como falla; la política ficticia marca un secreto vencido y deja la
prueba de intrusión como pendiente externa.

**Prueba.** `replication/examples/escala-c10/test/seguridad-web.test.mjs`.

**Responsable.** Quien responde por la seguridad del producto.

**Costo.** Reescribir lo inline para usar nonce, mantener la lista de orígenes, un
analizador de archivos, la rotación de secretos y un caso negativo por cada endpoint nuevo.

**Límite.** El taller revisa texto y declaraciones; no comprueba lo que sirve un servidor
desplegado ni reemplaza la prueba de intrusión externa, que queda como evidencia pendiente.
Aplicada al sitio de COBRIA, la revisión encontró `'unsafe-inline'` en `script-src` y
`style-src`. Se corrigió con un nonce por respuesta y sin estilos en línea; la revisión
del Worker construido ya no tiene hallazgos.

**Retiro.** Una regla se retira solo si la plataforma la impone por otro medio verificable;
el caso negativo de un endpoint se retira con el endpoint.

## ENG-013 — Rendimiento del cliente

**Problema.** Un presupuesto escrito sobre el tamaño del código fuente no dice cuánto
descarga el navegador. Lo que pesa de verdad aparece al seguir el HTML servido: módulos
precargados, sus importaciones, hojas de estilo y las fuentes que esas hojas piden. Y una
página que solo muestra su contenido después de ejecutar JavaScript queda en blanco si el
script tarda o falla.

**Obligación.** El proyecto **DEBE**:

1. declarar un presupuesto por ruta en bytes comprimidos para HTML, JavaScript, CSS y
   fuentes, marcando cada límite como supuesto o medido;
2. medir cada ruta desde el HTML que sirve una construcción reproducible, siguiendo las
   importaciones estáticas y separando las dinámicas como carga diferida;
3. contar cada recurso una sola vez por ruta y declarar las fuentes como cota superior;
4. comprobar que el título y el texto principal están en el HTML sin ejecutar JavaScript;
5. registrar la medición con el comando que la produce y regenerarla, nunca editarla.

**Aceptación observable.** En el taller, un módulo importado de forma dinámica no se suma
y se cuenta como diferido; una fuente declarada pero no usada no se cuenta; una página
vacía sin JavaScript y un recurso ausente son hallazgos. La medición registrada del sitio
de COBRIA cubre las 144 rutas de su mapa, sin excesos.

**Prueba.** `replication/examples/escala-c10/test/presupuesto-cliente.test.mjs`.

**Responsable.** Quien responde por el rendimiento del cliente.

**Costo.** Una construcción antes de medir, mantener el presupuesto y corregir lo que se
exceda: subconjuntos y formato WOFF2 para fuentes, división del JavaScript por ruta.

**Límite.** La medición usa brotli de calidad 11 y no reproduce un navegador, la red, la
caché ni las métricas de experiencia (Core Web Vitals), que requieren equipos reales.
Aplicada al sitio, encontró que todas las rutas excedían el límite de fuentes (archivos
TTF) y 88 el de JavaScript. Se corrigió con WOFF2 en subconjunto y sin el currículo en el
JavaScript del cliente; la medición registrada ya no tiene hallazgos.

**Retiro.** Un límite se retira o se cambia con una medición en equipos reales que lo
justifique, nunca para que la medición pase.

## ENG-014 — Roadmap de un proyecto

**Problema.** Un roadmap que solo enumera tareas no dice por qué van en ese orden, cuándo
está terminada cada una ni qué hacer si sale mal. Quien lo hereda no puede continuarlo
sin preguntar al autor.

**Obligación.** Un roadmap **DEBE** tener:

1. un diagnóstico medido, con fecha y fuente de cada medición;
2. hallazgos con identificador, prioridad P0, P1 o P2 y evidencia;
3. cada hallazgo asignado a algún tema, ola o lote;
4. una tabla de decisiones del dueño del producto, separadas del trabajo técnico;
5. olas o etapas con prioridad, puerta de salida y reversión;
6. una definición de terminado en forma de lista;
7. un calendario, aunque solo diga el orden si las fechas no están comprometidas;
8. una tabla de riesgos con su mitigación.

**Prioridades.** P0 bloquea: seguridad, pérdida de datos o una medición falsa sobre la que
se decide. P1 afecta a usuarios o a costos de forma medible. P2 es deuda que no daña hoy.

**Aceptación observable.** `node replication/scripts/validar-roadmap.mjs RUTA.md` sale con
0 y no informa errores.

**Prueba.** `replication/tests/phase37-roadmap.test.mjs`: un roadmap completo se acepta y
cada parte ausente se rechaza con un código `ROADMAP_*` estable. La misma prueba valida el
[plan de esta fase](../../editorial/ampliacion-ingenieria/PLAN.md).

**Responsable.** Quien redacta el roadmap; el dueño del producto firma las decisiones.

**Costo.** Medir antes de planificar y mantener las tablas al día. Un roadmap de una
semana de trabajo no necesita olas: basta una lista con puerta y reversión.

**Límite.** El validador comprueba que el roadmap esté completo, no que sea correcto. No
sabe si una evidencia es real, si una prioridad está bien elegida ni si una puerta basta.
Eso exige revisión humana.

**Retiro.** Un roadmap se archiva cuando todas sus olas cerraron o cuando otro lo
reemplaza; el nuevo enlaza al anterior.
