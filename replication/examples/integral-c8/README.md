# Aplicación integral C8

Recorrido unificado EP4 y responsabilidades:
[proyecto conductor](../../../editorial/ep4/ENTREGA.md).
Desde la raíz: `node replication/examples/integral-c8/recorrido-ep4.mjs`.

Recorrido y límites: [guía del taller](../../../manuales/33-aplicacion-integral-neutral.md).
Ejecute desde la raíz `npm ci --prefix replication`, después
`npm start --prefix replication/examples/integral-c8`.

PouchDB 9.0.0/LevelDB real, datos ficticios locales que permanecen en disco.
`npm test --prefix replication/examples/integral-c8` ejecuta integración real;
`npm run verificar --prefix replication/examples/integral-c8` conserva copia y
comprueba reapertura, restauración y reconstrucción. No es producción ni un benchmark.

## Mapa de archivos

| Archivo | Responsabilidad |
|---|---|
| `application/registrar-durable.mjs` | Caso de uso `RegistrarDurable`: usa la entidad de `ecosistema-app` y un puerto atómico, sin conocer PouchDB ni HTTP |
| `infrastructure/repositorio-pouch.mjs` | `RepositorioPouch`: único archivo que conoce PouchDB y el formato físico (a través del Dater de `ecosistema-app`). Guarda un documento de estado por ámbito, registra con idempotencia y revisión, exporta, importa a un motor nuevo y reconstruye el resumen; valida el estado completo en cada lectura |
| `catalogo.json` | Catálogo versionado de especies admitidas |
| `composition.mjs` | `componer` conecta repositorio, casos de uso y controladores; `abrirIntegral` además abre el servidor de `api-ux-c5` |
| `demo.mjs` | Abre la aplicación con una sesión DEMO aleatoria en una carpeta temporal marcada; `--reanudar` reabre esa carpeta |
| `pagina.mjs` | Página armada por el servidor: guardar en disco funciona sin JavaScript |
| `public/` | Mejora con JavaScript (`app.js`: consultas, errores y tabla de conflicto sin recargar; la tabla usa el módulo de C5) y estilos (`style.css`) |
| `recorrido-ep4.mjs` | Recorrido unificado del proyecto conductor EP4 (`ejecutarRecorrido`) |
| `verificar.mjs` | Guarda, cierra, reabre, respalda, restaura y reconstruye sobre disco |
| `verificar-interfaz.mjs` | Recorrido de la interfaz con Chromium en un viewport de celular |
| `test/integracion.test.mjs` | HTTP, catálogo, proyección, procedencia, rechazos y concurrencia sobre el motor real |
| `test/pc5-roles.test.mjs` | Sesiones vencidas y roles rechazados antes de acceder al motor |
| `test/worker.mjs` | Proceso auxiliar que las pruebas lanzan para comprobar persistencia entre procesos |
