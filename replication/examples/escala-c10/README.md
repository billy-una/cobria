# Taller de capacidad y escala

Taller de los contratos ENG-009 a ENG-013 de la
[fase 37](../../../specification/phase-37/REQUISITOS.md). Una red ficticia de reservas
naturales crece de 20 a 1200 reservas: el taller calcula su carga, dice qué límite del
almacén llega primero, cuántas instancias hacen falta y cómo se reparten, limita la tasa
entre instancias y mide una prueba de carga local. Después revisa su seguridad web:
cabeceras, CORS, subidas en cuarentena, aislamiento entre reservas y política por ambiente.
Por último, con visitantes en varios continentes, elige región y revisa latencia, conexiones,
caché local y el estado real de la base. Además mide cuántos bytes descarga el navegador
en cada ruta del sitio de COBRIA.

Guías paso a paso: [Capacidad y escala](../../../manuales/36-capacidad-y-escala.md),
[Usuarios en todo el mundo](../../../manuales/37-usuarios-en-todo-el-mundo.md),
[Seguridad web aplicada](../../../manuales/38-seguridad-web-aplicada.md) y
[Rendimiento del cliente](../../../manuales/39-rendimiento-del-cliente.md) ,
[Identidad y sesiones](../../../manuales/56-identidad-y-sesiones.md) y
[Caché HTTP y red](../../../manuales/59-cache-http-y-red.md).

Desde la raíz de COBRIA, con Node.js 22.13 o superior y sin paquetes externos:

```sh
npm test --prefix replication/examples/escala-c10
npm start --prefix replication/examples/escala-c10
```

No usa red, no escribe archivos y no necesita otras carpetas. Las excepciones son dos
órdenes que se aplican al sitio de COBRIA. La primera revisa sus cabeceras; la segunda
mide el sitio construido y escribe `mediciones/sitio-cliente.json`:

```sh
node replication/examples/escala-c10/revisar-cabeceras-sitio.mjs
npm run build --prefix sitio
node replication/examples/escala-c10/medir-sitio.mjs
```

## Mapa de archivos

| Archivo | Responsabilidad | Límite |
|---|---|---|
| `escenario.json` | Niveles de crecimiento, supuestos por rol y límites por instancia | Cifras didácticas; los límites son de un almacén hipotético |
| `modelo-carga.mjs` | `proyectarCarga`: usuarios simultáneos, operaciones, escrituras, escuchas y bytes por nivel; marca la proyección como sintética si hay supuestos | No mide nada |
| `particion.mjs` | `evaluarLimites`, `instanciasNecesarias`, `verificarInquilino`, `crearEnrutador` y `clavesCalientes` | Supone carga pareja salvo las claves calientes declaradas |
| `lotes.mjs` | `recorrerPorLotes`: tarea nocturna acotada con cursor para reanudar | Secuencial; no reparte entre procesos |
| `limite-tasa.mjs` | `crearLimitador` con almacén compartido, por actor y ámbito | El almacén en memoria solo se comparte dentro de un proceso |
| `prueba-carga.mjs` | `ejecutarPruebaCarga`: escenarios con peso, semilla, concurrencia máxima y p50, p95 y p99 | No predice capacidad ni latencia en la nube |
| `alcance.json` | Regiones candidatas, zonas con usuarios y presupuesto, factor de ruta y consultas en serie | Coordenadas aproximadas; regiones que no son de un proveedor |
| `conexion.mjs` | `idaYVueltaMinimaMs`, `evaluarZonas`, `elegirRegion`, `crearGrupoConexiones`, `crearCacheLocal` y `crearMonitorConexion` | Calcula el mínimo físico; no mide la red |
| `cabeceras.mjs` | `evaluarCabeceras`, `politicaEstricta` con nonce, `calcularIntegridad`, `verificarSri` y `crearCors` por ambiente | Revisa texto; no comprueba lo que sirve un servidor |
| `subidas.mjs` | `crearCuarentena`: tipo por contenido, tamaño, análisis antes de liberar y descarga solo en el mismo ámbito | El analizador de ejemplo solo mira acciones en PDF; no reemplaza un antivirus |
| `aislamiento.mjs` | `probarAislamiento`: un caso negativo por endpoint, fugas en la respuesta, recurso intacto y cobertura | Prueba dos inquilinos; no explora parámetros |
| `matriz-autorizacion.mjs` | `declararMatriz`, `decidir` y `recorrerMatriz`: rol × operación × relación (propio, asignado, ajeno) dentro del inquilino; ignora rol, dueño o precio del cuerpo y las cabeceras que reescriben el método | Catálogo de roles y operaciones didáctico |
| `cache-http.mjs` | `declararPoliticas`, `responderGet`, `etagDesdeRevision`, `crearPlazo`, `decidirReintento`, `interpretarRetryAfter`, `idasYVueltas`, `permitir0RTT` y `tiempoDescargaMs` | Calcula cabeceras y decisiones; no comprueba una CDN real |
| `identidad.mjs` | `crearIdentidad` y `guardarContrasena`: scrypt con sal y versión, ingreso que no revela cuentas, límite por correo, restablecimiento de un uso, cookie `__Host-`, rotación, CSRF, vencimiento y salida que revoca | En memoria y en un proceso; sin MFA, OIDC ni correo real |
| `deteccion.mjs` | `validarRegla`, `evaluar`, `declarar` y `magnitud`: reglas con umbral, ventana y dueño sobre la bitácora, paso de señal a incidente y qué tocó una identidad | Bitácora en memoria; las reglas no sustituyen la revisión humana |
| `servicio-patrullas.mjs` | Servicio en memoria con cuatro endpoints y la opción de olvidar el ámbito en uno | Solo para el taller |
| `politica-seguridad.mjs` | `evaluarPolitica` (MFA, rotación, puerta de dependencias, atestación, intrusión) y `evaluarAuditoria` sobre `npm audit --json` | Revisa lo declarado; no comprueba la configuración real |
| `seguridad.json` | Declaración ficticia por ambiente, con nombres de secretos y fechas, sin valores | |
| `revisar-cabeceras-sitio.mjs` | Aplica `evaluarCabeceras` a las cabeceras que fija el worker del sitio | Lee el código, no el sitio desplegado |
| `presupuesto-cliente.mjs` | `extraerRecursos`, `importsDe`, `fuentesDe`, `medirRuta` y `evaluarPresupuesto`: bytes comprimidos por tipo, carga diferida y contenido sin JavaScript | Cuenta las fuentes como cota superior |
| `presupuesto-cliente.json` | Límites por ruta en bytes comprimidos, marcados como supuestos | |
| `medir-sitio.mjs` | Pide cada ruta del mapa del sitio al Worker construido y registra la medición | Necesita `sitio/dist`; no mide un navegador ni la red |
| `mediciones/sitio-cliente.json` | Medición registrada; se regenera con su comando, nunca a mano | Vale para la construcción que indica |
| `demo.mjs` | Recorrido completo con salida JSON | |
| `test/` | 77 pruebas: un caso aceptado y uno rechazado por mecanismo | |

## Qué no demuestra

Capacidad real de un proveedor, latencia medida entre regiones, arranque en frío de
funciones ni costo.
Tampoco reemplaza una prueba de intrusión externa ni demuestra que un servidor real envíe
las cabeceras revisadas.
Para eso hace falta repetir el modelo con mediciones de staging y una prueba de carga
contra infraestructura autorizada.
