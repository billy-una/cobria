# Requisitos de COBRIA Engineering ampliado

Estos contratos continúan ENG-001 a ENG-008 de la
[fase 19](../phase-19/REQUISITOS-ENGINEERING.md) y no amplían COBRIA Core 1.0. Un equipo
adopta solo los que correspondan a sus riesgos.

| ID | Área | Estado | Obligación |
|---|---|---|---|
| ENG-009 | capacidad | propuesto | Modelo de carga con usuarios simultáneos por rol, operaciones, escuchas, escrituras y picos por nivel; lo supuesto se marca como supuesto. |
| ENG-010 | datos | propuesto | Declarar qué límite del almacén llega primero, cómo se reparte por inquilino o grupo y cómo se limita la tasa entre instancias sin usar la IP como identidad. |
| ENG-011 | operación | propuesto | Región, presupuesto de latencia por zona, reutilización de conexión, caché local y detección de la conexión real a la base. |
| ENG-012 | seguridad | propuesto | Cabeceras y orígenes cerrados, cuentas con MFA, subidas en cuarentena, secretos con rotación, puerta de dependencias y un caso negativo de aislamiento por endpoint. |
| ENG-013 | rendimiento | propuesto | Presupuesto medido en bytes reales por ruta y construcción reproducible. |
| ENG-014 | planificación | implementado | Ver abajo. |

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
