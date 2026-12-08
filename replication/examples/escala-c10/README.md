# Taller de capacidad y escala

Taller de los contratos ENG-009 y ENG-010 de la
[fase 37](../../../specification/phase-37/REQUISITOS.md). Una red ficticia de reservas
naturales crece de 20 a 1200 reservas: el taller calcula su carga, dice qué límite del
almacén llega primero, cuántas instancias hacen falta y cómo se reparten, limita la tasa
entre instancias y mide una prueba de carga local.

Guía paso a paso: [Capacidad y escala](../../../manuales/36-capacidad-y-escala.md).

Desde la raíz de COBRIA, con Node.js 22.13 o superior y sin paquetes externos:

```sh
npm test --prefix replication/examples/escala-c10
npm start --prefix replication/examples/escala-c10
```

No usa red, no escribe archivos y no necesita otras carpetas.

## Mapa de archivos

| Archivo | Responsabilidad | Límite |
|---|---|---|
| `escenario.json` | Niveles de crecimiento, supuestos por rol y límites por instancia | Cifras didácticas; los límites son de un almacén hipotético |
| `modelo-carga.mjs` | `proyectarCarga`: usuarios simultáneos, operaciones, escrituras, escuchas y bytes por nivel; marca la proyección como sintética si hay supuestos | No mide nada |
| `particion.mjs` | `evaluarLimites`, `instanciasNecesarias`, `verificarInquilino`, `crearEnrutador` y `clavesCalientes` | Supone carga pareja salvo las claves calientes declaradas |
| `lotes.mjs` | `recorrerPorLotes`: tarea nocturna acotada con cursor para reanudar | Secuencial; no reparte entre procesos |
| `limite-tasa.mjs` | `crearLimitador` con almacén compartido, por actor y ámbito | El almacén en memoria solo se comparte dentro de un proceso |
| `prueba-carga.mjs` | `ejecutarPruebaCarga`: escenarios con peso, semilla, concurrencia máxima y p50, p95 y p99 | No predice capacidad ni latencia en la nube |
| `demo.mjs` | Recorrido completo con salida JSON | |
| `test/` | 21 pruebas: un caso aceptado y uno rechazado por mecanismo | |

## Qué no demuestra

Capacidad real de un proveedor, latencia de red, arranque en frío de funciones ni costo.
Para eso hace falta repetir el modelo con mediciones de staging y una prueba de carga
contra infraestructura autorizada.
