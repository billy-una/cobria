# Caché HTTP y red: no reenviar lo que no cambió y no esperar de más

Dos errores opuestos cuestan caro en la web. El primero es guardar en caché lo que no se
debe: una CDN guarda la lista de observaciones de la reserva Sur y se la entrega al
visitante de la reserva Norte. El segundo es no guardar nada: cada visita descarga otra vez
los mismos datos, y cada llamada entre servicios espera sin límite. Esta guía enseña a
declarar la caché de cada ruta, a responder 304 cuando nada cambió y a trabajar con un
plazo total.

Responsable: Billy Jak Cordero Porras. Versión local: 0.1.0, propuesta independiente.
Contrato: [ENG-032](../specification/phase-40/REQUISITOS.md). Taller:
[`escala-c10`](../replication/examples/escala-c10/README.md), módulo `cache-http.mjs`.
Continúa los manuales [37](37-usuarios-en-todo-el-mundo.md),
[39](39-rendimiento-del-cliente.md) y [43](43-proveedores-externos.md). Esta guía no amplía
Core 1.0.

## Abrir y probar

```sh
node --test replication/examples/escala-c10/test/cache-http.test.mjs
make verificar-fase-40
```

## 1. Cada ruta declara su caché

`declararPoliticas` recibe una política por ruta y la traduce a una cabecera fija:

| Tipo | `Cache-Control` | Para qué |
|---|---|---|
| `publico-inmutable` | `public, max-age=31536000, immutable` | Archivos con huella en el nombre, como `app.3f9c.js` |
| `publico-breve` | `public, max-age=300, must-revalidate` | Catálogo de especies, igual para todos |
| `privado-revalidar` | `private, no-cache` y `Vary: Cookie, Authorization` | Datos de una reserva o una persona |
| `sensible` | `no-store` | Cuenta, pagos, datos personales |

Dos reglas protegen contra el error caro:

- **Una ruta con ámbito nunca es pública.** Declarar `/api/reservas` con ámbito y tipo
  público falla con `CACHE_SCOPED_PUBLIC` al arrancar, antes de servir nada. `private`
  impide que una caché compartida (CDN, proxy) guarde la respuesta.
- **Una ruta sin política falla cerrada.** `CACHE_POLICY_MISSING` evita que una ruta nueva
  herede lo que decida la CDN por omisión.

`no-cache` no significa «no guardar», sino «guardar y preguntar antes de usar». Para no
guardar se usa `no-store`.

## 2. ETag y 304

La ETag identifica una versión de la respuesta. `etagDesdeRevision` la deriva del ámbito,
el id y la revisión: cambia solo cuando cambia el dato, y dos reservas con la misma revisión
no comparten ETag. El navegador la guarda y en la siguiente consulta envía
`If-None-Match`. Si la revisión sigue igual, `responderGet` contesta **304 sin cuerpo**; si
cambió, 200 con los datos nuevos. Calcularla desde la revisión es barato: no hace falta
generar la respuesta para saber si cambió.

## 3. Un plazo para toda la petición

Una persona espera, como mucho, unos segundos. Si cada servicio interno tiene su propio
límite de 10 segundos, la cadena puede tardar 30. `crearPlazo` fija un plazo **total** y
cada paso recibe lo que queda:

- `cabecera()` lo envía al siguiente servicio (`x-plazo-ms`) para que también lo respete;
- `exigir(500, 'consultar al proveedor')` falla con `DEADLINE_EXCEEDED` si quedan menos de
  500 ms. Es mejor no empezar que dejar trabajo a medias que nadie va a leer.

## 4. Reintentar sin pasarse

`decidirReintento` solo reintenta errores transitorios (429, 502, 503, 504) y con espera
exponencial. Si el servidor envía `Retry-After` (en segundos o como fecha), se espera al
menos eso. Pero si la espera no cabe en el plazo, no se reintenta: con 4 s de plazo, un 503
con `Retry-After: 2` se reintenta, y un 429 con `Retry-After: 10` se informa de inmediato.

## 5. Lo que la red cobra

Antes del primer byte de la respuesta hay idas y vueltas fijas en una conexión nueva:

| Protocolo | Idas y vueltas |
|---|---|
| HTTP/1.1 o HTTP/2 sobre TCP y TLS 1.3 | 3 (TCP, TLS y la petición) |
| HTTP/3 sobre QUIC | 2 (transporte y cifrado juntos, y la petición) |
| HTTP/3 con 0-RTT al reanudar | 1 |

Con 150 ms de ida y vuelta y 10 Mbps, descargar 500 kB toma unos 850 ms: 450 de idas y
vueltas y 400 de bytes. En conexiones lejanas, reducir viajes rinde tanto como reducir
bytes (manual 37).

**0-RTT** envía la petición con el primer paquete, pero un atacante puede repetirla.
`permitir0RTT` solo la admite en GET, HEAD y OPTIONS, que no cambian nada.

## 6. Tiempo real: avisos del servidor y WebSocket

Para que el tablero de guías muestre una reserva nueva sin recargar hay dos caminos. Los
**avisos del servidor** (SSE) van en un solo sentido, sobre HTTP, y el navegador se
reconecta solo indicando el último evento que recibió. **WebSocket** va en los dos sentidos y
sirve cuando el cliente también envía mucho, como en un chat. Para avisos, SSE suele
bastar.

En los dos casos rigen las mismas reglas:

- cada conexión se autoriza con ámbito, igual que una petición, y se cierra cuando la sesión
  vence;
- hay un máximo de conexiones por persona y un latido periódico, porque los intermediarios
  cortan las conexiones calladas;
- al reconectar, el cliente pide los cambios desde su última revisión. El canal en vivo es
  una pista: la fuente sigue siendo el documento.

Esta sección viene de la fase 40 (H25): no tiene contrato ni taller.

## 7. Subidas que se pueden reanudar

Subir un video de 300 MB desde una estación de campo con mala señal falla a la mitad. Una
subida reanudable parte el archivo en trozos con su posición. El servidor guarda cuántos
bytes recibió, y el cliente, al volver, pregunta y continúa desde ahí. Al final se compara la
huella del archivo completo y pasa a cuarentena como cualquier subida
([manual 38](38-seguridad-web-aplicada.md)). Las subidas incompletas vencen y se borran.
Existen protocolos abiertos para esto, como tus; conviene usar uno antes que inventarlo.

Esta sección viene de la fase 40 (H25): no tiene contrato ni taller.

## Caso adverso y recuperación

Un visitante de la reserva Norte ve observaciones de la Sur. La causa: la ruta se agregó
sin política y la CDN la guardó como pública. Primero se **purga la CDN** para esa ruta.
Después se declara la política `privado-revalidar` con ámbito y se revisa en la bitácora de
la CDN quién recibió respuestas cruzadas, para avisar según el manual 46. Para cerrar, el
arranque falla ante rutas sin política y se agrega una prueba que pide la misma ruta con
dos sesiones y compara.

## Tu ejercicio

Una API de reservas responde `Cache-Control: public, max-age=600` en `/api/mis-reservas`
«para aliviar la base», sin ETag, y cada llamada al proveedor de pagos tiene 10 s de límite
y tres reintentos inmediatos. ¿Qué cambiarías?

## Solución explicada

`/api/mis-reservas` depende de la persona: va como `privado-revalidar` con ámbito, nunca
`public`. Para aliviar la base se agrega una ETag desde la revisión: el navegador pregunta y
recibe 304 si nada cambió, que es mucho más barato que una consulta completa. Las llamadas
al proveedor usan el plazo total de la petición, no 10 s propios, y reintentan con espera
exponencial, respetan `Retry-After` y no reintentan si la espera excede el plazo. Tres
reintentos inmediatos contra un proveedor saturado solo empeoran la saturación.

## Límites

El taller calcula cabeceras y decisiones; no comprueba lo que guarda una CDN real ni mide
la red. Las idas y vueltas corresponden a una conexión nueva sin pérdidas. El arranque lento
de TCP, la pérdida de paquetes y el TTL de DNS durante una migración se mencionan en el
plan, pero el taller no los simula.
