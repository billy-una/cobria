# Aplicación de referencia COBRIA

El [recorrido por capas C3](../../../manuales/28-arquitectura-y-capas-paso-a-paso.md)
continúa el mismo registro y admite un repositorio inyectado en `crearAplicacion`.
Desde la raíz: `node replication/examples/ecosistema-app/src/demo-capas.mjs`.
La variante documental usa Map y Dater v1: no es otro motor ni un despliegue remoto.

El [taller de datos C2](../../../manuales/27-datos-desde-cero.md) añade un diccionario
local, catálogos, consulta acotada y migración pura v1 a v2. Se ejecuta desde la raíz:
`node replication/examples/ecosistema-app/src/demo-datos.mjs`. No cambia la composición
en memoria ni hace que los adaptadores existentes escriban el formato 2.

Ejemplo pequeño y neutral para aprender COBRIA sin depender de un motor de base de datos. El dominio registra observaciones de biodiversidad; la infraestructura en memoria puede sustituirse por MongoDB, CouchDB u otro almacén documental.

```bash
cd replication/examples/ecosistema-app
npm test
npm start
```

El cambio de carpeta anterior parte de la raíz de COBRIA. Desde otra ubicación,
abre primero esa raíz. No hay dependencias externas que instalar para esta aplicación.
La ruta inicial completa está en [Tu primer proyecto](../../../manuales/26-primer-proyecto-paso-a-paso.md).
La demo usa identidad sintética y memoria; no autentica usuarios reales ni conserva
datos después de cerrar el proceso.

El ejemplo muestra una entidad canónica, capas explícitas, puerto de aplicación, Dater,
controlador neutral, composición con inyección, ámbito obligatorio, revisiones
monotónicas, idempotencia, autorización antes de leer, una proyección reconstruible y
pruebas de aislamiento. También incluye conjuntos analíticos reproducibles, separación de
tiempo válido/conocido, rechazo de fuga por entidad, recuperación por ámbito, citas,
abstención y evaluación de deriva sin autoridad de escritura. Aplicación no importa SDK
de un proveedor: las dependencias se conectan en composición.

El recorrido completo está en [GUIA-PASO-A-PASO.md](GUIA-PASO-A-PASO.md) y su trazabilidad
en [HITOS.json](HITOS.json).

## Mapa de archivos

Las dependencias van de fuera hacia dentro: presentación e infraestructura conocen la
aplicación y el dominio; el dominio no importa nada de las otras capas. Solo
`src/composition.mjs` conecta implementaciones.

| Carpeta o archivo | Responsabilidad |
|---|---|
| `src/domain/` | `observacion.mjs` (entidad y sus reglas) y `error-cobria.mjs` (errores con código estable) |
| `src/application/` | Casos de uso: registrar, listar y reconstruir el resumen |
| `src/application/ports/` | Puerto `RepositorioObservaciones`: las capacidades que la aplicación pide a un almacén |
| `src/application/security/` | Autorizador por capacidad, ámbito y finalidad, antes de leer o escribir |
| `src/application/analytics/` | Conjunto analítico con consentimiento, tiempo válido y conocido, y partición sin fuga |
| `src/application/ai/` | Recuperación por ámbito con citas y abstención; evaluación de deriva sin escritura |
| `src/infrastructure/` | Repositorios en memoria, documental en memoria, MongoDB y CouchDB, que cumplen el mismo puerto |
| `src/infrastructure/data/` | `observacion-dater.mjs` traduce claves físicas y canónicas; `taller-datos.mjs` contiene catálogo, migración v1 a v2 y consulta acotada del taller C2 |
| `src/infrastructure/security/`, `crypto/` | Auditoría en memoria sin datos sensibles y huella SHA-256 |
| `src/presentation/` | Controladores neutrales, problema HTTP con `traceId` y mensajes en español por código |
| `src/composition.mjs` | `crearAplicacion`: inyecta el repositorio y comprueba la forma del puerto |
| `src/demo.mjs`, `demo-capas.mjs`, `demo-datos.mjs` | Demostraciones de `npm start`, del recorrido C3 y del taller C2 |
| `src/primer-recorrido.mjs`, `recorrido-build.mjs` | Recorridos deterministas con identidad sintética |
| `data/` | Mapa de capas C3, catálogo de especies y diccionario de datos C2 |
| `taller-inicial/` | Once pasos numerados para empezar desde cero, de problema a prueba |
| `taller-siguiente/` | Unidades 12 a 16 para después del taller inicial: recorrer colecciones, esperar sin bloquear, expresiones regulares ancladas, recursión y depurar con captura selectiva; `siguiente.test.mjs` comprueba cada salida y cada fallo provocado (manual 61) |
| `taller-areas/` | `casos.mjs` con un caso por área y `ejecutar.mjs AREA [CANTIDAD]` para correrlo |
| `scripts/leccion.mjs` | Ejecuta la práctica de una lección por su número |
| `test/` | Pruebas de la aplicación, del taller C2, de las capas C3, del primer recorrido y del recorrido build |
| `GUIA-PASO-A-PASO.md`, `HITOS.json` | Recorrido completo y su trazabilidad |
| `AGENTS.md` | Reglas para modificar el ejemplo |
