# Taller local de API y experiencia de usuario

Puente HTTP real hacia la aplicación de `../ecosistema-app`, con sesiones DEMO
temporales inyectadas en el servidor y documentos en memoria. No es un servidor
desplegable ni un nuevo motor evaluado.

Desde la raíz de COBRIA, con Node.js 22.13 o superior:

```sh
npm start --prefix replication/examples/api-ux-c5
npm test --prefix replication/examples/api-ux-c5
```

No requiere paquetes externos para servir o probar HTTP. No copie solo esta carpeta:
también necesita la aplicación hermana. La guía completa está en
`manuales/30-api-ux-seguridad-y-privacidad.md`; la evaluación con personas, en
`manuales/60-probar-con-personas.md`.

| Archivo | Responsabilidad | No le corresponde |
|---|---|---|
| `demo.mjs` | Crear sesión aleatoria de 30 minutos y abrir loopback | Autenticar personas reales |
| `server.mjs` | Traducir HTTP, validar frontera campo por campo y obtener contexto de sesión | Reescribir reglas del dominio |
| `pagina.mjs` y `formulario-html.mjs` | Armar la página en el servidor: el formulario se envía a `/formulario` y funciona sin JavaScript; los errores vuelven junto a cada campo y en un resumen enlazado | Guardar la sesión: nunca se vuelve a escribir en la página |
| `conflicto.mjs` | Conflicto de edición: compara base, su versión y la actual, reaplica lo que no choca (sin guardar), arma el 409 con `errors[]` por campo y la tabla accesible | El servidor lo usa en el 409 de la API con las versiones que guardó en memoria. Con JavaScript o sin él, la página muestra la tabla (la API la manda como datos en `comparacion`), trae la propuesta combinada si nada choca y apunta a la revisión actual; nada se guarda hasta reenviar |
| `evaluacion.mjs` | Objetivos de usabilidad, registro de sesiones con seudónimo y consentimiento, rechazo de resultados simulados, contraste con intervalo de Wilson, hallazgos heurísticos con gravedad, puerta de salida y protección de acciones | Conducir sesiones: valida registros, no los produce; los ejemplos se marcan como ejercicio |
| `public/app.js` | Mejora progresiva: estados, consulta, reintento, errores por campo sin recargar y presentación como texto | Persistir sesión o documento |
| `public/conflicto-cliente.js` | Dibujar la tabla del conflicto con JavaScript; lo comparten C5 y C8 | Guardar o decidir por la persona |
| `public/style.css` | Contraste, foco y adaptación móvil | Crear controles de autorización |
| `test/http.test.mjs` | Aceptación y rechazo sobre sockets locales | Demostrar producción o concurrencia atómica |
| `verificar-interfaz.mjs` | Recorrido automatizado con Playwright | Sustituir revisión con lector de pantalla |

El mapa C3 conserva sus 27 archivos de la aplicación original; este puente vive fuera
de su `src` y depende de su composición pública. El dominio y la aplicación no importan
HTTP, HTML ni el taller. La fuente compartida libro/web es `editorial/c5/workshop.json`.

Las sesiones y sus documentos se pierden al cerrar. No use credenciales reales ni
datos personales. La captura opcional de interfaz se toma después de vaciar el token.

Sin JavaScript se puede registrar: el servidor responde la misma página con lo escrito y
los errores marcados (`aria-invalid`, mensaje junto al campo y resumen enlazado). La
sesión no se vuelve a escribir, así que tras un error hay que pegarla de nuevo. La
consulta necesita JavaScript, porque la sesión no viaja en la URL; sin él, su botón no
aparece. La API responde los errores de campo en `errors[]` con `field`, `code` y `detail`.
