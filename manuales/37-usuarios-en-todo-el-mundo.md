# Usuarios en todo el mundo: región, latencia, conexiones y caché local

Cuando los usuarios están lejos de la base, la distancia pone un piso que ningún proveedor
puede bajar. Esta guía calcula ese piso por zona, lo compara con un presupuesto, muestra
por qué juntar consultas vale más que mudar la región y enseña a decidir el estado real de
la conexión.

Responsable: Billy Jak Cordero Porras. Versión local: 0.1.0, propuesta independiente.
Contrato: [ENG-011](../specification/phase-37/REQUISITOS.md). Taller:
[`escala-c10`](../replication/examples/escala-c10/README.md). Esta guía no amplía Core 1.0.

## Abrir y probar

Desde la raíz de COBRIA, con Node.js 22.13 o superior y sin paquetes externos:

```sh
npm test --prefix replication/examples/escala-c10
npm start --prefix replication/examples/escala-c10
```

La sección `alcanceMundial` de la demostración resume esta guía. Sus cifras salen de
`alcance.json`: coordenadas aproximadas, regiones que no pertenecen a un proveedor y un
factor de ruta supuesto.

## 1. El piso físico

La luz en fibra recorre unos 200 km por milisegundo, y las rutas no son líneas rectas. El
taller multiplica la distancia por un factor de ruta de 1,5 (supuesto, marcado así en
`alcance.json`). `idaYVueltaMinimaMs` da la ida y vuelta mínima entre dos puntos; desde la
región de Norteamérica este:

| Zona | Ida y vuelta mínima |
|---|---:|
| Centroamérica | 50 ms |
| Sudamérica andina | 85 ms |
| Europa | 92 ms |
| Asia oriental | 163 ms |

Es un mínimo: la red real suma colas, saltos y el tiempo del servidor.

## 2. Cada pantalla paga varias idas y vueltas

Abrir una conexión cuesta tres idas y vueltas: TCP, TLS 1.3 y la consulta. Una conexión
reutilizada paga solo la consulta. Y una pantalla que hace tres consultas, una después de
otra, paga tres veces. `evaluarZonas` multiplica y compara con el presupuesto de cada zona.

## 3. Elegir región, y por qué no alcanza

`elegirRegion` prueba cada región candidata y se queda con la que deja más usuarios dentro
de su presupuesto. Con la pantalla de patrullas de tres consultas en serie:

| Región | Usuarios dentro del presupuesto |
|---|---:|
| Norteamérica este | 60 % |
| Sudamérica este | 25 % |
| Europa oeste | 12 % |

Ninguna región sirve a todos. Pero si el servidor junta las tres consultas en una, la
misma región deja todas las zonas dentro del presupuesto: Asia oriental baja de 489 ms a
163 ms. En cambio, con las tres consultas en serie y una conexión nueva cada vez, ninguna
zona cumple. Antes de
pensar en varias regiones, reduzca las idas y vueltas.

## 4. Reutilizar conexiones

`crearGrupoConexiones({ abrir, maximo })` abre como máximo `maximo` conexiones y las
reutiliza. Quien llega cuando todas están ocupadas espera su turno en lugar de abrir otra.
En la demostración, 200 operaciones con un grupo de cuatro abren cuatro conexiones. Si una
operación falla, la conexión vuelve al grupo; al cerrarlo, quien esperaba recibe
`POOL_CLOSED`.

## 5. Caché local con límite

`crearCacheLocal` guarda en el equipo (en el navegador sería IndexedDB) con dos plazos:

- dentro de `frescoMs`, sirve lo guardado sin ir a la red;
- después intenta la red; si falla y la copia es más nueva que `maximoVencidoMs`, la sirve
  como `cache-vencida` con `CACHE_SERVED_STALE`, para que la pantalla diga desde cuándo;
- si la copia es más vieja, responde `CACHE_UNAVAILABLE`: mostrar datos de hace días como
  actuales es peor que avisar.

La clave lleva el ámbito: dos reservas que comparten un equipo no ven los datos de la otra,
y sin ámbito la caché responde `CACHE_SCOPE_REQUIRED`.

## 6. Estado real de la conexión

Que el navegador diga «en línea» solo significa que hay red local. `crearMonitorConexion`
sondea la base con un tiempo máximo y distingue:

| Estado | Cuándo |
|---|---|
| `sin-red` | El navegador no tiene red |
| `conectado` | La base respondió a tiempo |
| `degradado` | Una falla o una respuesta tardía |
| `base-caida` | Fallas seguidas hasta el umbral (dos en el taller) |

Una sola falla no declara la base caída: así una pérdida de paquete no cambia la pantalla
a modo sin conexión.

## Caso adverso y recuperación

Quite `presupuestoMs` de una zona en `alcance.json`: la evaluación responde
`LATENCY_BUDGET_REQUIRED` y no elige región. Una zona sin presupuesto no se puede cumplir
ni incumplir; se recupera declarando el presupuesto.

## Alternativa y costo

Si todos los usuarios están en la misma zona que la base, basta una región y no hace falta
caché vencida. Varias regiones con réplicas reducen la distancia, pero traen escrituras
que viajan entre regiones, conflictos y más costo: se consideran solo después de juntar
consultas y reutilizar conexiones.

## Tu ejercicio

Tome una pantalla de un sistema suyo. Cuente sus consultas en serie, elija tres zonas de
usuarios con su presupuesto y diga qué región cumple más zonas, antes y después de juntar
las consultas.

## Solución explicada

Una respuesta completa declara el factor de ruta como supuesto, cuenta las idas y vueltas
de la conexión y de cada consulta, muestra que juntar consultas cambia más que la región,
y dice qué datos de esa pantalla pueden mostrarse vencidos y por cuánto tiempo.

## Límites

El taller calcula un mínimo físico, no mide la red. No representa a ningún proveedor ni
reemplaza una medición desde cada zona contra un ambiente de prueba, que queda pendiente y
declarada en la fase 37.
