# Manuales del ecosistema COBRIA

Lo pendiente se ordena en el [plan de cierre](../editorial/cierre-candidata/PLAN-CIERRE.md).
El cierre pedagógico anterior es [C0 a C15](../archivo/registros/ROADMAP-CIERRE-C0-C15.md).
La [matriz C0](../editorial/c0/AUDITORIA-C0.md) distingue presencia de contenido,
ejecución, pruebas y comprensión por lectores. El
[roadmap anterior](../archivo/registros/ROADMAP-CIERRE-ECOSISTEMA-COBRIA.md) se conserva como antecedente.

Si nunca ha programado, comience por [De una idea a tu primera prueba](35-programar-desde-cero.md)
y continúe con [Tu primer proyecto](26-primer-proyecto-paso-a-paso.md). Si ya programa, use
`01-fundamentos.md`, continúe con `02-layers.md` y seleccione una ruta en
`14-rutas-de-aprendizaje.md` según su experiencia y objetivo.

COBRIA enseña a pasar de una necesidad a software mantenible mediante fundamentos, capas, patrones, datos, calidad, operación, analítica e inteligencia artificial. COBRIA Core continúa siendo la especificación normativa para datos canónicos y proyecciones NoSQL reconstruibles.

Todos los manuales se interpretan conforme al [Manifiesto COBRIA](../MANIFESTO.md), al
[mapa del ecosistema](../specification/MAPA-ECOSISTEMA.md) y al
[glosario canónico](../editorial/GLOSARIO-CANONICO.md). Ningún manual amplía por sí solo
los requisitos de conformidad de COBRIA Core.

La guía de documentación, comentarios, errores, idioma, fechas, monedas y unidades
se encuentra en `specification/phase-6/`.

## Rutas

[Capacidad y escala](36-capacidad-y-escala.md): modelo de carga por nivel, primer
límite del almacén, partición por ámbito, límite de tasa compartido y prueba de carga local.

[Usuarios en todo el mundo](37-usuarios-en-todo-el-mundo.md): latencia mínima por zona,
elección de región, consultas en serie, grupo de conexiones, caché local con límite y
estado real de la base.

[Seguridad web aplicada](38-seguridad-web-aplicada.md): política de contenido sin
`unsafe-inline`, SRI, CORS por ambiente, subidas en cuarentena, un caso negativo de
aislamiento por endpoint y política de secretos y dependencias.

[Rendimiento del cliente](39-rendimiento-del-cliente.md): bytes comprimidos por ruta
desde el HTML servido, carga diferida, fuentes, contenido sin JavaScript y la medición del
sitio de COBRIA.

[Crear el roadmap de un proyecto](40-crear-un-roadmap.md): diagnóstico medido,
hallazgos priorizados, decisiones, olas con puerta y reversión, y su validador.

[Dinero y pagos](41-dinero-y-pagos.md): montos enteros en la unidad mínima, un solo
redondeo, reparto sin perder céntimos, tipo de cambio con procedencia, libro que solo se
anexa, estados de un pago con proveedor y conciliación.

[Migrar datos en producción](42-migrar-datos-en-produccion.md): plan determinista con
huella, simulacro, lotes reanudables, conciliación, activación por inquilino, datos
maestros reales y reversión por compensación.

[Proveedores externos](43-proveedores-externos.md): contrato por proveedor con
ambiente, secreto por referencia, tiempo límite, reintentos acotados, cortacircuito y
estados (sintético, sandbox, certificado, producción) que avanzan con evidencia.

[Decidir y asignar](64-decidir-y-asignar.md): sobreventa y reposición por valor esperado con
simulación, asignación de guías con verificador, precio sombra e índices.

[Buscador y evaluación](62-buscador-y-evaluacion.md): normalizar, índice invertido, BM25,
juicios de relevancia, nDCG y comparación pareada.

[Presupuesto de un modelo](63-presupuesto-de-un-modelo.md): versión fijada, costo y
latencia con tope, conformidad al cambiar de proveedor y juez validado contra personas.

[Programar sin miedo](61-programar-sin-miedo.md): las unidades 12 a 16 después del taller
inicial y Git individual con una puerta local versionada.

[Abuso y controles internos](58-abuso-y-controles-internos.md): casos negativos por
transición, doble control, suplantación auditada, auditoría encadenada, peticiones
salientes y registro de riesgos.

[Probar con personas](60-probar-con-personas.md): objetivos de usabilidad medibles, sesiones
con cinco personas, evaluación heurística con gravedad, ningún resultado simulado y cuándo
confirmar o deshacer.

[Caché HTTP y red](59-cache-http-y-red.md): política de caché por ruta, ninguna respuesta
con ámbito en una caché compartida, ETag y 304, plazo total propagado y `Retry-After`.

[Criptografía aplicada](57-criptografia-aplicada.md): avisos firmados verificados sobre el
cuerpo crudo, cifrado de campos atado a su contexto, claves con versión y propósito, y
huellas con clave.

[Algoritmos desde cero](54-algoritmos-desde-cero.md): regresión, vecinos más cercanos, Bayes
ingenuo, k-medias y árbol de decisión en pocas líneas, para saber qué hace una biblioteca.

[Modelo predictivo de punta a punta](52-modelo-predictivo-de-punta-a-punta.md): regla simple,
prueba que se abre una vez, preparación solo con entrenamiento, validación cruzada, umbral
por costo y calidad por grupo.

[Vigilar un modelo](53-vigilar-un-modelo.md): deriva de entradas, error real, alertas que
abren una revisión humana y vuelta a la línea base.

[Pronosticar la demanda](51-pronosticar-la-demanda.md): superar a la regla ingenua,
validar en el tiempo, publicar el intervalo, no extrapolar y registrar el error real.

[Experimentos de producto](50-experimentos-de-producto.md): prueba A/B registrada antes de
empezar, tamaño por potencia, asignación estable, desbalance de grupos, por qué no se mira
cada día y corrección de Holm.

[Medir el negocio](49-medir-el-negocio.md): mediana y percentiles cuando hay cola larga,
faltantes que no son cero, intervalos por bootstrap y cambios que no se anuncian porque son
ruido.

[Identidad y sesiones](56-identidad-y-sesiones.md): contraseñas con derivación lenta,
ingreso que no revela cuentas, restablecimiento de un uso, cookie segura, CSRF y salida que
revoca en el servidor.

[Escrituras simultáneas](55-escrituras-simultaneas.md): comprobar y escribir en una sola
operación condicional, conflictos con nombre, retenciones idempotentes y reconexión que
detecta lo que otro cambió.

[Notificaciones](46-notificaciones.md): tipos y canales, preferencias que no apagan lo
transaccional, bandeja con clave de idempotencia, intentos registrados y avisos sin secretos.

[Costo por cliente](47-costo-por-cliente.md): precios con fuente y marcados como supuestos,
costo por plan frente a un tope, un defecto convertido en costo y corrección con la medición.

[Trabajo en equipo con git](48-trabajo-en-equipo-con-git.md): ramas cortas, solicitud de
cambio y revisión, deshacer sin reescribir lo publicado y liberar con procedencia.

[Salir a producción](45-salir-a-produccion.md): puertas con evidencia, aceptación por
persona y escenario, una decisión que no supera su evidencia, acompañamiento, incidentes
por síntoma y soporte que nunca pide secretos.

[Trabajo en segundo plano](44-trabajo-en-segundo-plano.md): trabajos que llegan dos
veces, leases con ficha, reintentos y trabajos muertos, cupos que se retienen y vencen,
pasadas acotadas y el «hoy» del negocio según su zona horaria.

[Cómo recorrer el libro y la web](35-como-recorrer-el-libro-y-la-web.md): rutas de
entrada, búsqueda, lectura de fragmentos y repaso con límites explícitos.

[Documentación y herramientas prácticas](34-documentacion-y-herramientas-practicas.md):
generación segura, comentarios, tutorial, referencia, ADR y recuperación del mismo caso.

Integración real local: [El cuaderno que permanece](33-aplicacion-integral-neutral.md),
con formulario, HTTP, PouchDB en disco, proyección y recuperación verificable.

Prácticas iniciales: [Tu primer proyecto](26-primer-proyecto-paso-a-paso.md) y
[Datos desde cero](27-datos-desde-cero.md), con diccionario, Dater, catálogo,
consulta y migración comprobables sin infraestructura remota.
Continúa con [un registro por capas](28-arquitectura-y-capas-paso-a-paso.md):
responsabilidades, puertos, composición y comprobación de dependencias del mismo caso.

1. [Fundamentos](01-fundamentos.md)
2. [Layers: arquitectura por capas](02-layers.md)
3. [Pattern Design](03-pattern-design.md)
4. [Bases de datos y COBRIA Data](04-bases-de-datos.md)
5. [Calidad y operación](05-calidad-operacion.md)
6. [Analítica e inteligencia artificial](06-analitica-ia.md)
7. [COBRIA Build: programa completo](07-build.md)
8. [Hoja de ruta por fases](08-hoja-de-ruta-fases.md)
9. [Prompts para cada fase](09-prompts-por-fase.md)
10. [Repositorios de referencia](10-repositorios-de-referencia.md)
11. [Estado y roadmap integral](11-estado-y-roadmap-integral.md)
12. [Prompts del roadmap integral 0–18](12-prompts-roadmap-integral.md)
13. [COBRIA Engineering](13-engineering.md)
14. [Rutas de aprendizaje](14-rutas-de-aprendizaje.md)
15. [COBRIA API & UX](15-api-ux.md)
16. [COBRIA Security](16-security.md)
17. [COBRIA Quality y Performance](17-quality-performance.md)
18. [COBRIA Cloud y Operations](18-cloud-operations.md)
19. [COBRIA Analytics & AI](19-analytics-ai.md)
20. [COBRIA Build: aplicación de referencia](20-build-reference.md)
21. [COBRIA Toolkit](21-toolkit.md)
22. [COBRIA Evidence y transferencia](22-evidence-transfer.md)
23. [Metodología aplicada: del reporte al cierre verificable](23-metodologia-de-correccion-verificable.md)
24. [Organización y operación de un proyecto](24-organizacion-y-operacion-del-proyecto.md)
25. [Normas y evaluación de calidad: SQuaRE y referencias por área](25-normas-y-evaluacion-de-calidad.md)
26. [Tu primer proyecto paso a paso](26-primer-proyecto-paso-a-paso.md)
27. [Datos desde cero](27-datos-desde-cero.md)
28. [Arquitectura y capas paso a paso](28-arquitectura-y-capas-paso-a-paso.md)
29. [Core y patrones en la práctica](29-core-y-patrones-en-la-practica.md)
30. [API, experiencia, seguridad y privacidad](30-api-ux-seguridad-y-privacidad.md)
31. [Calidad, rendimiento y operación](31-calidad-rendimiento-y-operacion.md) (avanzado: supone 28 y 30; puede saltarse en una primera lectura)
32. [Analítica e IA con procedencia](32-analitica-e-ia-con-procedencia.md)

## Método didáctico

Cada unidad responde:

- qué problema observable existe;
- qué responsabilidad debe aislarse;
- qué patrón ayuda y cuándo no usarlo;
- cómo se expresa en código;
- qué prueba permite aceptar o rechazar la solución;
- qué costo operativo introduce.

Los ejemplos públicos son neutrales. Se inspiran en problemas recurrentes observados en sistemas deportivos, hoteleros y comerciales, sin copiar sus nombres, datos privados o reglas particulares.
