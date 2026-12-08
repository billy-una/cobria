# Capacidad y escala: de «que aguante a todo el país» a números que se pueden probar

Una meta como «miles de usuarios» no se puede probar ni diseñar. Esta guía la convierte en
un modelo de carga por nivel, encuentra el primer límite del almacén, calcula cuántas
instancias hacen falta y cómo repartir los datos, y mide una prueba de carga local con su
límite escrito.

Responsable: Billy Jak Cordero Porras. Versión local: 0.1.0, propuesta independiente.
Contratos: [ENG-009 y ENG-010](../specification/phase-37/REQUISITOS.md). Taller:
[`escala-c10`](../replication/examples/escala-c10/README.md). Esta guía no amplía Core 1.0.

## Abrir y probar

Desde la raíz de COBRIA, con Node.js 22.13 o superior y sin paquetes externos:

```sh
npm test --prefix replication/examples/escala-c10
npm start --prefix replication/examples/escala-c10
```

La demostración imprime un JSON con la marca `PROYECCION_SINTETICA`: todas sus cifras son
supuestos didácticos de una red ficticia de reservas naturales.

## 1. Cuentas no es lo mismo que usuarios simultáneos

La red tiene 25 guardaparques por reserva y unas 300 visitas diarias al portal público. En
el piloto de 20 reservas hay 6000 visitas al día, pero en la hora pico solo están
conectadas a la vez unas 300 (5 %), más 150 guardaparques (30 % en el cambio de turno).

El sistema sufre por los simultáneos, no por las cuentas. El modelo pide, por rol:

| Dato | Ejemplo guardaparque | Para qué sirve |
|---|---|---|
| Cuentas por unidad | 25 por reserva | Tamaño de la población |
| Fracción simultánea en el pico | 0,3 | Conexiones abiertas |
| Operaciones por minuto | 6 | Lecturas y escrituras por segundo |
| Fracción de escritura | 0,25 | Escrituras por segundo, que suelen limitar antes |
| Escuchas por sesión | 3 | Suscripciones en vivo que el servidor mantiene |

Cada dato lleva su fuente, `supuesto` o `medido`. Mientras quede uno supuesto, el
resultado es una proyección sintética y se presenta así.

## 2. Niveles de crecimiento

Diseñar solo para el lanzamiento obliga a rehacer pronto; diseñar solo para el máximo
encarece el piloto. El taller usa tres niveles:

| Nivel | Reservas | Simultáneos | Escrituras/s | Datos |
|---|---|---|---|---|
| N1 piloto | 20 | 450 | 3,95 | 0,8 GB |
| N2 año 1 | 150 | 3375 | 29,63 | 6 GB |
| N3 diseño | 1200 | 27 000 | 237 | 48 GB |

## 3. El primer límite

Con los límites del almacén hipotético del taller (100 000 conexiones, 1000 escrituras por
segundo y 10 GB por instancia), N3 usa el 27 % de las conexiones, el 24 % de las escrituras
y el 480 % del espacio. **El primer límite es el tamaño, no las conexiones.**

`evaluarLimites` lo calcula y `instanciasNecesarias` responde cuántas instancias mantienen
cada recurso por debajo del 70 %: siete. Use los límites que publica su proveedor; los del
taller son ilustrativos.

## 4. Repartir por ámbito

Con siete instancias, cada reserva va siempre a la misma: `crearEnrutador` usa una huella
estable del ámbito. Una operación sin ámbito se rechaza (`PARTITION_SCOPE_REQUIRED`),
porque ya no existe una base que contenga «todas las reservas».

Dos problemas no se arreglan con más instancias:

- **Clave caliente.** Si una reserva concentra el 70 % de las operaciones, su instancia se
  satura aunque las demás estén vacías. `clavesCalientes` la detecta; se reubica sola en
  una instancia.
- **Inquilino demasiado grande.** Si una sola reserva supera una instancia,
  `verificarInquilino` responde `PARTITION_TENANT_TOO_LARGE`. Hay que partirla por dentro
  (por año o por zona) o mover su histórico a otro almacén.

## 5. Límite de peticiones entre instancias

Un servicio con dos instancias que cuentan cada una por su lado permite el doble del
límite. La prueba `caso adverso` del taller lo muestra: diez peticiones pasan con un máximo
de cinco. Con un almacén compartido pasan cinco.

La identidad es actor y ámbito, no la IP: en una oficina de guardaparques todos salen por
la misma dirección, y contar por IP bloquearía a todos por culpa de uno.

## 6. Tareas programadas por lotes

Un barrido nocturno que lee todas las reservas de una vez crece con el sistema hasta que
deja de caber. `recorrerPorLotes` avanza en lotes fijos, en orden estable, y si un lote
falla devuelve un cursor para reanudar sin repetir lo hecho.

Las funciones en la nube tienen además arranque en frío: la primera petición tras un rato
sin uso tarda más. Se mide en staging y se mitiga con instancias mínimas en las rutas
críticas, que cuestan aunque no se usen. El taller no puede medirlo en local.

## 7. Prueba de carga local

`ejecutarPruebaCarga` reparte solicitudes entre escenarios según su peso, con una semilla
para repetir exactamente la misma secuencia, sin pasar de la concurrencia pedida, y
publica p50, p95 y p99 por escenario. Los errores se cuentan aparte y no entran en los
percentiles.

Mide lo que corre en su máquina. Para decidir capacidad, el mismo guion debe ejecutarse
contra staging, con red, datos y concurrencia realistas, y con autorización.

## Caso adverso y recuperación

Cambie en `escenario.json` el nivel N3 a 100 reservas: el modelo responde
`LOAD_LEVELS_NOT_INCREASING`. Quite la fuente de un dato: `LOAD_SOURCE_REQUIRED`. En ambos
casos no se calcula nada; se corrige el escenario y se vuelve a ejecutar.

## Alternativa y costo

Para un sistema de una sola organización con pocas decenas de usuarios, el modelo de carga
puede ser una tabla en el README. La partición agrega instancias, migraciones y consultas
por ámbito: no se adopta hasta que el modelo muestra que un nivel real la necesita.

## Tu ejercicio

Construya el escenario de un sistema suyo con dos roles y tres niveles. Diga qué límite
llega primero en cada nivel y cuántas instancias necesita el último.

## Solución explicada

Una respuesta completa marca cada dato como supuesto o medido, muestra que los
simultáneos son una fracción pequeña de las cuentas, nombra el recurso que se agota
primero con su porcentaje de uso y explica qué haría si un solo inquilino no cupiera en
una instancia.

## Límites

El taller no mide un proveedor real, no conoce sus límites ni su costo y no reproduce
latencia de red ni arranques en frío. Sus cifras son supuestos y se presentan como tales.
