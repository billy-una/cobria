# Requisitos de COBRIA Engineering ampliado

Estos contratos continúan ENG-001 a ENG-008 de la
[fase 19](../phase-19/REQUISITOS-ENGINEERING.md) y no amplían COBRIA Core 1.0. Un equipo
adopta solo los que correspondan a sus riesgos.

| ID | Área | Estado | Obligación |
|---|---|---|---|
| ENG-009 | capacidad | implementado | Modelo de carga con usuarios simultáneos por rol, operaciones, escuchas, escrituras y picos por nivel; lo supuesto se marca como supuesto. |
| ENG-010 | datos | implementado | Declarar qué límite del almacén llega primero, cómo se reparte por inquilino o grupo y cómo se limita la tasa entre instancias sin usar la IP como identidad. |
| ENG-011 | operación | propuesto | Región, presupuesto de latencia por zona, reutilización de conexión, caché local y detección de la conexión real a la base. |
| ENG-012 | seguridad | propuesto | Cabeceras y orígenes cerrados, cuentas con MFA, subidas en cuarentena, secretos con rotación, puerta de dependencias y un caso negativo de aislamiento por endpoint. |
| ENG-013 | rendimiento | propuesto | Presupuesto medido en bytes reales por ruta y construcción reproducible. |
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
