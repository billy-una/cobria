# Seguridad web aplicada: de «tenemos cabeceras» a casos que fallan cuando algo se abre

Tener una política de seguridad escrita no protege si nadie la prueba. Esta guía revisa
cabeceras, orígenes, subidas, secretos, dependencias y aislamiento entre inquilinos con
pruebas que fallan cuando algo queda abierto, y la aplica al propio sitio de COBRIA.

Responsable: Billy Jak Cordero Porras. Versión local: 0.1.0, propuesta independiente.
Contrato: [ENG-012](../specification/phase-37/REQUISITOS.md). Taller:
[`escala-c10`](../replication/examples/escala-c10/README.md). Esta guía no amplía Core 1.0.

## Abrir y probar

Desde la raíz de COBRIA, con Node.js 22.13 o superior y sin paquetes externos:

```sh
npm test --prefix replication/examples/escala-c10
npm start --prefix replication/examples/escala-c10
npm run build --prefix sitio
node replication/examples/escala-c10/revisar-cabeceras-sitio.mjs
```

La sección `seguridadWeb` de la demostración resume cada mecanismo. Las dos últimas
órdenes construyen el sitio y revisan sus cabeceras; terminan con código 1 si hay hallazgos.

## 1. La política de contenido

`evaluarCabeceras` lee la CSP y las demás cabeceras y devuelve hallazgos con código:

| Código | Qué significa |
|---|---|
| `HEADERS_CSP_UNSAFE_INLINE` | Scripts o estilos inline permitidos: lo que se inyecte se ejecuta |
| `HEADERS_CSP_UNSAFE_EVAL` | `eval` permitido |
| `HEADERS_CSP_WILDCARD` | Scripts o estilos de cualquier origen |
| `HEADERS_CSP_OBJECT_SRC` | Falta `object-src 'none'` |
| `HEADERS_CSP_BASE_URI`, `HEADERS_CSP_FRAME_ANCESTORS` | Directivas que no heredan de `default-src` y faltan |
| `HEADERS_HSTS_WEAK` | HSTS ausente o menor que 180 días |
| `HEADERS_NOSNIFF_MISSING`, `HEADERS_REFERRER_MISSING` | Cabeceras básicas ausentes |

Si `script-src` no existe, rige `default-src`: un `'unsafe-inline'` puesto ahí también
cuenta. La alternativa es `politicaEstricta({ nonce })`: un nonce nuevo por respuesta, y
solo los `<script>` y `<style>` que lo llevan se ejecutan. Lo inyectado no lo conoce.

## 2. El caso del sitio de COBRIA

La primera revisión encontró `HEADERS_CSP_UNSAFE_INLINE` en `script-src` y en `style-src`
del sitio. Cada página traía entre 26 y 51 scripts en línea que el framework genera para
hidratar, y tres lecturas tenían cientos de atributos `style` en sus tablas.

La corrección:

- `sitio/worker/index.ts` crea un nonce nuevo por respuesta y lo pone en la cabecera
  `Content-Security-Policy` de la petición. Vinext lo lee de ahí y lo agrega a cada
  `<script>` que genera; la respuesta lleva `script-src 'self' 'nonce-…'`.
- `style-src` queda en `'self'`. Los dos estilos en línea del código pasaron a la hoja
  de estilos o a JavaScript (CSSOM), y el generador de lecturas convierte las
  alineaciones de pandoc en clases.
- Los archivos estáticos reciben la política sin nonce: ningún script en línea.

`revisar-cabeceras-sitio.mjs` carga el Worker construido, pide la portada y un archivo
estático, evalúa las cabeceras que devuelve y comprueba que cada script ejecutable lleve
el nonce. El resultado actual no tiene hallazgos. El JSON-LD no lleva nonce porque el
navegador no lo ejecuta.

## 3. Recursos de otro origen

`verificarSri` revisa los recursos externos: sin `integrity` da `SRI_MISSING`, con un
formato que no es `sha256-`, `sha384-` o `sha512-` da `SRI_INVALID`. Los del propio origen
no lo necesitan. `calcularIntegridad(bytes)` produce el valor `sha384-…` para copiar en la
etiqueta. Si un CDN cambia el archivo, el navegador lo rechaza.

## 4. CORS por ambiente

`crearCors({ ambiente, origenes })` recibe una lista por ambiente y responde cabeceras solo
a un origen de esa lista; a cualquier otro le devuelve `null` y el navegador bloquea. Se
niega a arrancar con el comodín (`CORS_WILDCARD_FORBIDDEN`), con un origen local en
producción (`CORS_LOCAL_ORIGIN_IN_PRODUCTION`) o con un ambiente sin lista
(`CORS_ENVIRONMENT_UNKNOWN`). Nunca devuelve el origen que llega sin comprobarlo.

## 5. Subidas en cuarentena

`crearCuarentena` recibe un archivo y lo deja en `cuarentena`:

1. Identifica el tipo por los primeros bytes, no por el nombre. Un texto llamado `foto.png`
   da `UPLOAD_TYPE_NOT_ALLOWED`; un PDF declarado como imagen, `UPLOAD_TYPE_MISMATCH`.
2. Usa como id el resumen del contenido con su ámbito. El nombre original solo se guarda
   para mostrarlo, sin barras: `../../foto.png` no puede salir de su carpeta.
3. `liberar` ejecuta el analizador. El de ejemplo rechaza un PDF con `/OpenAction` o
   `/JavaScript`; en una instalación real lo reemplaza un antivirus o servicio de análisis.
4. `descargar` solo entrega lo liberado, como descarga (`attachment`) y con `nosniff`. Otra
   reserva recibe `UPLOAD_NOT_FOUND`, igual que un id inventado.

## 6. Un caso negativo por endpoint

El error más común entre inquilinos no lo encuentran las pruebas positivas: un endpoint
busca por id y olvida comprobar el ámbito. `probarAislamiento` crea una patrulla como
`reserva-sur` y la intenta leer, listar, cambiar y borrar como `reserva-norte`. Cada caso
pasa solo si:

- la respuesta es 403 o 404 (o, en un listado, 200 sin nada de la otra reserva);
- la respuesta no contiene la marca única de la patrulla;
- después de un cambio o borrado, la dueña sigue viendo su patrulla intacta.

`servicio-patrullas.mjs` permite olvidar el ámbito en un endpoint. La prueba lo hace en
los cuatro, uno por vez, y los cuatro se detectan como `ISOLATION_LEAK`. Si un endpoint
declarado no tiene caso, el resultado es `ISOLATION_ENDPOINT_UNTESTED`: un endpoint nuevo
sin su caso negativo rompe la prueba.

## 7. Política por ambiente

`seguridad.json` declara, por ambiente, MFA de administradores, secretos con su fecha de
rotación y plazo, la puerta de dependencias, la atestación y la prueba de intrusión.
Nombra los secretos, nunca sus valores: un campo `valor` da
`POLICY_SECRET_VALUE_FORBIDDEN`. `evaluarPolitica` usa la fecha de revisión del archivo,
así el resultado no cambia con el día.

En la declaración ficticia, producción pasa y desarrollo tiene una clave de mapas rotada
hace 221 días con un plazo de 180: `POLICY_SECRET_ROTATION_OVERDUE`. La prueba de intrusión
de producción no es un error del código, pero tampoco se da por hecha: queda en
`pendientesExternos` hasta que haya evidencia. La atestación se declara `aplica: false`
cuando no hay app móvil o de escritorio que la use.

`evaluarAuditoria` lee el informe de `npm audit --json` y bloquea si hay alguna
vulnerabilidad en el umbral o por encima (`DEPENDENCY_GATE_FAILED`).

## Caso adverso y recuperación

Agregue a `servicio-patrullas.mjs` un endpoint `archivar` y declárelo en `ENDPOINTS` sin
agregar su caso a `casosPatrullas`: la prueba de aislamiento falla con
`ISOLATION_ENDPOINT_UNTESTED`. Se recupera escribiendo el caso negativo, no quitando el
endpoint de la lista.

## Alternativa y costo

Un sitio estático sin cuentas ni subidas necesita solo las cabeceras y SRI. Pasar de
`'unsafe-inline'` a nonce cuesta reescribir lo inline y generar el nonce en el servidor;
la cuarentena cuesta un analizador y una espera antes de mostrar el archivo; el caso
negativo cuesta una prueba por endpoint, para siempre.

## Tu ejercicio

Tome un sistema suyo con dos inquilinos. Escriba la lista de sus endpoints y, para cada
uno, el caso negativo: qué crea el inquilino A, qué intenta el B y qué respuesta espera.

## Solución explicada

Una respuesta completa cubre todos los endpoints, incluidos listados, búsquedas,
exportaciones y descargas de archivos; espera 403 o 404 sin datos de A; comprueba que A
conserva su recurso después de un cambio o borrado intentado por B; y hace que un
endpoint nuevo sin caso rompa la prueba.

## Límites

El taller revisa texto y declaraciones: no comprueba lo que sirve un servidor desplegado,
no analiza malware real y no reemplaza la prueba de intrusión externa, que queda pendiente
y declarada en la fase 37.
