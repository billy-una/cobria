# Registro de cambios

Los cambios relevantes del Ecosistema COBRIA se registran aquí. El proyecto usa versionado
semántico y distingue candidatas de versiones estables.

## Sin publicar

### Añadido

- Ronda de revisión humana sobre rc13: tarjetas paso a paso, hoja de cribado bibliográfico, hoja de
  decisión e invitaciones. No hay participantes ni revisiones recibidas.

### Cambiado

- Sitio: componentes propios con aspecto de libreta de campo (botones en forma de etiqueta,
  índices en renglones, senda de las partes y barra de desplazamiento en forma de regla), también
  en las fichas HTML. En celular, el índice del manual es una tira que se desliza.

### Corregido

- Sitio: botones sin margen interior fuera de la portada y listas ordenadas sin sus números.

## 1.0.0-rc13 — 2026-12-27

### Añadido

- Fase 37, capacidad y alcance (ENG-009 a ENG-014, manuales 36 a 40): modelo de carga, límites
  del almacén, usuarios en todo el mundo, seguridad web, rendimiento del cliente y roadmap.
- Fase 38, operación de negocio (ENG-015 a ENG-022, manuales 41 a 48): dinero y pagos, migración
  de datos, proveedores externos, trabajo en segundo plano, salida a producción, notificaciones,
  costo por cliente y git en equipo.
- Fase 39, medir, experimentar y predecir (ENG-023 a ENG-027, manuales 49 a 53).
- Fase 40, lecciones de la biblioteca de informática (ENG-028 a ENG-036, manuales 54 a 64):
  escrituras simultáneas, identidad y sesiones, criptografía aplicada, abuso y controles
  internos, caché HTTP, pruebas con personas, buscador evaluado, presupuesto de un modelo y
  decisiones de asignación; además, algoritmos desde cero y unidades 12 a 16 del taller inicial.
- Ejemplos ejecutables `escala-c10`, `negocio-c11`, `datos-c12` y `decisiones-c13`, con sus
  prácticas en libro y sitio.
- Tabla del conflicto de edición en C5 y C8, con y sin JavaScript.

Las cuatro fases están implementadas y probadas solo en local; no tienen validación operativa.

### Corregido

- Actualización perdida en el adaptador de MongoDB y formularios de C5 y C8.
- Sitio: política de contenido con nonce, fuentes WOFF2 y JavaScript por ruta.
- Maquetación de los PDF.
- El validador de procedencia R2 espera los dos repositorios vigentes y forma parte de
  `make verificar`.

### Seguridad

- Herramientas del sitio: `vite` pasa de 8.3.5 a 8.3.7 y `semver` a 6.3.2 y 7.8.6; corrigen una
  vulnerabilidad crítica y una moderada publicadas después de rc12.
- `mongodb` pasa de 7.6.0 a 7.9.0 en `replication`, con la enmienda 01 del protocolo PC2. El
  registro congelado original se conserva y los resultados anteriores no se repitieron.

### Cambiado

- Los documentos designan por dominio los sistemas observados y no enlazan repositorios privados.
- C0 y el registro RC2 llevan la marca «[retirado por PC-9]» y conservan la huella original.
- Raíz del repositorio ordenada, portada reescrita y código documentado en español.

## 1.0.0-rc12 — 2026-12-07

### Cambiado

- El anexo técnico designa por dominio («Operación hotelera», «Eventos deportivos») los dos
  sistemas comparados en la fase 23, con los mismos datos.
- Los documentos de trabajo describen las tareas sin nombrar herramientas de asistencia; la
  declaración de uso de IA del artículo se conserva.
- El historial de Git se reescribió sin líneas de coautoría y con los mismos árboles; las
  equivalencias de SHA están en `editorial/cierre-candidata/HISTORIAL-REESCRITO.md`.
- La evidencia del sistema de eventos deportivos se recongeló sobre `10f4973`, porque ese
  repositorio reescribió su historia y el commit anterior quedó sin referencia. Las fases 4, 23,
  24, 25, 27 y 28 se regeneraron con sus comandos y dan los mismos resultados (4/8 contratos,
  3/3 dimensiones, 48 decisiones pendientes).
- El control de cegamiento de la fase 28 busca la clave `expectedRemote` en lugar de cualquier
  aparición de «remote», que rechazaba una opción de línea de comandos sin identificar proyecto.

### Retirado

- Los tres libros ilustrados de la etapa NoSQL de `archivo/artefactos/pdf/` (102 MB).
- El ayudante de inicio de sesión del sitio que ninguna página usaba, las secciones de la
  plantilla de alojamiento del README y un ajuste para un entorno ajeno en `vite.config.ts`.

## 1.0.0-rc11 — 2026-12-07

### Retirado

- Todas las ilustraciones de COBRIA, por decisión del autor del 7 de diciembre de 2026: las
  once del libro (portadas, aperturas de familia y fichas de patrón), las nueve del sitio
  (portada de inicio y arco de las cabeceras) y el encargo de ilustraciones de los 30 patrones
  (T9). Los diagramas generados desde código y las gráficas de resultados se conservan.
- La página «Vocabulario visual» del libro, que describía la metáfora ilustrada.

### Cambiado

- Portadas del libro, el cuaderno, el anexo y los talleres en color sólido, sin imagen.
- Imagen para redes (`og.png`) tipográfica.
- Guion de sesión con una persona principiante para la tarea `revision-editorial`
  (`editorial/ep11/SESION-PRINCIPIANTE.md`).

## 1.0.0-rc10 — 2026-12-06

### Añadido

- Página «Prepara tu equipo» (`/comenzar/preparar`): instalar Node.js, descargar el código
  (ZIP o `git clone`), abrir la terminal en su carpeta y comprobar que todo funciona, con los
  tropiezos más comunes. Se enlaza desde la Guía, el taller desde cero y cada práctica.
- Atajo `npm --prefix replication/examples/ecosistema-app run leccion 01.1` para las 25
  prácticas ejecutables; ejecuta exactamente la misma prueba que el comando completo, que
  sigue disponible. Prueba propia en `replication/tests/leccion-atajo.test.mjs`.
- Índice `/patrones` con los 30 patrones por familia y su frase «para qué sirve».
- Cada lección indica «Lección X de Y» y unos minutos, repartiendo el tiempo declarado de
  su parte.

### Cambiado

- Todo el material para lectores trata de «tú»: currículo, prácticas, talleres, guía de
  lectura, libro y sitio.
- La lección 01.1 explica en la misma frase identidad, capacidad, ámbito, finalidad y clave
  de idempotencia, sin omitir ninguno.
- Las prácticas ejecutables ya no repiten los requisitos técnicos en «Antes de empezar».
- Menú: «Patrones» abre el índice, la búsqueda es una lupa y «Mapa» pasa al pie de página.
- Identidad visual del bosque en las páginas internas, pie de página por grupos, selectores
  propios, sin subrayados y Privacidad reescrita en lenguaje claro; correo de contacto
  dev@bcordero.com.

### Estado

- candidata preparada localmente, no estable y no certificada; sustituye a rc9.

## 1.0.0-rc9 — 2026-12-05

### Cambiado

- Cada patrón tiene una frase «En palabras simples» escrita sin términos técnicos; el
  validador la rechaza si usa alguno de los 24 de `editorial/pattern-teaching/terminos.json`.
  Aparece en la ficha web y en la página «Antes y después» del libro.
- La ficha web muestra «Palabras de esta ficha»: los términos técnicos que usa, explicados en
  una línea para quien empieza.
- La evidencia completa del proyecto (código de referencia y entradas de prueba) queda plegada
  en «Ver la evidencia completa del proyecto»; la ficha muestra primero el problema, el antes,
  el después y el diagrama.
- Sesiones con lectores: se registra que usarán el material de rc8 o posterior (D1) y un
  borrador con tareas nuevas, sin aprobar. Las ilustraciones explicativas quedan para una
  persona ilustradora (T9).

### Estado

- candidata preparada localmente, no estable y no certificada; sustituye a rc8.

## 1.0.0-rc8 — 2026-12-04

### Cambiado

- Tipos de patrón: de 16 etiquetas a cuatro, con una definición cada uno (patrón conocido,
  regla COBRIA, criterio de decisión y experimental), asignados según la revisión EP3. El
  catálogo conserva la etiqueta anterior en `tipoOriginal`. La web muestra el tipo y su
  significado en cada patrón; el libro lo usa en la insignia y explica los cuatro tipos.
- Lecciones (`editorial/lesson-specifics.json`): las 85 tienen un término propio, un criterio
  de rúbrica observable y un requisito previo concreto, y cada archivo enlazado dice qué
  responsabilidad tiene. Sustituyen cuatro textos genéricos repetidos.

### Estado

- candidata preparada localmente, no estable y no certificada; sustituye a rc7.

## 1.0.0-rc7 — 2026-12-03

### Añadido

- Páginas de síntomas (`editorial/pattern-teaching/sintomas.json`): 21 problemas que se
  reconocen en un sistema, con una pregunta para confirmarlo y los patrones que lo resuelven;
  entre todos llevan a los 30 patrones. En la web, `/sintomas`; cada ficha de patrón muestra
  los síntomas que llevan a ella. En el libro, un índice de síntomas (502 páginas).

### Estado

- candidata preparada localmente, no estable y no certificada; sustituye a rc6.

## 1.0.0-rc6 — 2026-12-02

### Añadido

- Fichas didácticas de los 30 patrones (`editorial/pattern-teaching/`): código «antes» y
  «después» sin ayudantes ocultos, pruebas propias por patrón (122), pasos, pros y contras,
  qué medir, diferencia con cada patrón relacionado, límites y diagrama de estructura generado.
  `make verificar-fichas-didacticas` forma parte de `make verificar`.

### Cambiado

- La página web de cada patrón sigue un orden fijo y ya no repite costo y métricas; cada
  ficha muestra el comando para probar solo ese patrón.
- El libro añade una página «Antes y después» por patrón: pasa de 471 a 501 páginas.
- Sin cambios en cifras experimentales ni en la especificación normativa.

### Estado

- candidata preparada localmente, no estable y no certificada; sustituye a rc5.

## 1.0.0-rc5 — 2026-12-01

### Cambiado

- PC-9 (D20): un tercer sistema estudiado, de terceros, se retira del estudio y no se menciona.
  La observación estructural pasa de tres perfiles a dos; las fases 23 a 30 usan dos proyectos
  (48 decisiones, 96 juicios); la fase 19 conserva una nota anónima de origen y la fase 21
  queda retirada. Sin cambios en cifras experimentales (R7, PC2, PC3).
- `make verificar` comprueba con `verificar-retiro-pc9` que el árbol vigente no contiene
  identificadores del sistema retirado.

### Estado

- candidata preparada localmente, no estable y no certificada; sustituye a rc4. Las
  candidatas anteriores y la versión 21 publicada siguen conteniendo lo ya publicado.

## 1.0.0-rc4 — 2026-11-30

### Corregido

- dependencias del sitio: `react`, `react-dom` y `react-server-dom-webpack` 19.3.1, que
  corrige una vulnerabilidad crítica de React Server Components, y `typescript-eslint` 8.74.0;
- validadores de la construcción pública que exigían la identidad rc2 o 469 páginas;
- reconstrucción EP10 desde clones reales del commit y evidencia reproducible.

### Estado

- candidata preparada localmente, no estable y no certificada; sustituye a rc3, cuya etiqueta
  (`aff889a`) conserva la dependencia vulnerable y no supera la construcción pública;
- publicación del sitio reservada a autorización de Billy.

## 1.0.0-rc3 — 2026-11-30

### Incorporado

- correcciones científicas PC-1 a PC-8 y erratas E-TEX-1 a 7 en artículo, maestro y
  especificación; declaraciones finales del artículo;
- matriz pública con los 18 requisitos normativos y estados conservadores (D12);
- descargas limitadas a su manifiesto (D13); taller con once unidades, sección de bases
  documentales y recuperación propia en las 85 lecciones (D14, C9);
- compilación con TeX Live 2026.

### Estado

- candidata preparada localmente, no estable y no certificada; sustituye a rc2
  (`10a1601`, fuente de la versión 21 publicada);
- publicación del sitio y envío de la etiqueta reservados a autorización de Billy;
- revisión humana, transferencia y réplica externa siguen pendientes.

### Detalle de los cambios incluidos

- Cierre de la candidata (4 de noviembre de 2026): auditoría de preparación pública y
  [plan único de cierre](editorial/cierre-candidata/PLAN-CIERRE.md). Se actualizan estados
  obsoletos y la entrada para principiantes. No cambia cifras, Core, fuentes científicas
  ni documentos publicados; las correcciones de fondo y las erratas quedan como propuesta.
  Paquete de evaluación ELW21-P2, propuesta sin aprobar: piloto de 6 + 2 sesiones,
  consentimiento completado parcialmente y tarjetas de accesibilidad. ELW21-P1 se conserva.

- EP10–EP12 y preparación de evaluación (29 de octubre a 3 de noviembre de 2026):
  verificación local sin GitHub Actions, flujo de recepción EP11 sin evidencia humana,
  [publicación de la versión 21](editorial/ep12/CIERRE-PUBLICO.md) como candidata educativa
  y preprint y paquetes ELW21-P1. Revisiones humanas pendientes; no hay versión estable.

- Ecosistema 17–18: revisión de la candidata interna por huella, inventario del ZIP y
  restauración de fuentes verificadas; consulta completa de cuatro bloqueos npm.
  Decisión estable conservadora, regresiones contra evidencia de otra versión y
  declaraciones humanas simuladas; plan de entrega y mantenimiento. No se publica,
  no se cambia Core 1.0 y las correcciones requieren otra candidata revisada.

- C10: cuatro rutas de entrada, diecisiete repasos y etiquetas de fragmento en las
  85 lecciones. Búsqueda sin distinción de tildes con cinco talleres, navegación
  interna, manejo de copia denegada y mapa web en español. Código impreso a 9 puntos
  con lenguajes separados; mapa paginado y revisión geométrica sin ocultar contenido.

- C9: recorrido documental ejecutable, tutorial, referencia, ADR del agregado y
  recuperación local. Toolkit rechaza argumentos incompletos/repetidos, símbolos
  inválidos, enlaces detectados y salidas de informe existentes. La validación no
  modifica los manifiestos cargados. Quince generadores prueban simulación sin
  escrituras y ejecutabilidad de sus esqueletos; no se atribuye semántica de negocio.

- C8: integración local con formulario, HTTP y PouchDB/LevelDB en disco. Un agregado
  por ámbito confirma hecho, idempotencia y proyección; doce pruebas de integración
  incluyen concurrencia, respuesta perdida, reconstrucción y proceso nuevo.
  Libro y web comparten el recorrido. No acredita producción ni caída eléctrica.

- C7: taller con dos cortes, cronología verificable, exclusiones y fuga por entidad;
  manifiesto y característica versionada. Recuperación léxica autorizada con citas,
  abstención y herramienta de solo lectura. Doce pruebas y diez consultas sintéticas
  conservan un falso positivo y un falso negativo. Libro y web comparten el recorrido;
  no se atribuyen entrenamiento, proveedor, consentimiento real ni calidad de un LLM.

- C6: defecto deliberado de caché entre ámbitos y corrección con el mecanismo
  existente; respaldo documental a archivo exclusivo, restauración nueva y verificada,
  handler local y ensayo de candidata/reversión por huella. Quince pruebas y una
  microcomparación con protocolo, calentamiento y treinta pares; no son mediciones
  de motores, despliegue, aprobación humana ni recuperación integral del servicio.
  Libro y módulos de calidad/operación comparten el recorrido y sus límites.

- C5: taller HTTP loopback y formulario que reutilizan la aplicación C3. Sesiones
  DEMO temporales del servidor, ámbito/capacidad verificados antes del repositorio,
  formato y tamaño acotados, errores sin detalles internos, privacidad y estados UX.
  Una fuente compartida alimenta el libro y los módulos API/seguridad de la web.
  Doce pruebas HTTP y nueve comprobaciones automatizadas de navegador; no se
  atribuyen autenticación externa, atomicidad, certificación ni revisión humana.

- C4: treinta alternativas y límites específicos compartidos por el libro y el
  catálogo. Las fichas web incorporan código probado, entradas conformes y adversas,
  costo, no uso y comandos. Se distingue demostración en memoria de conformidad
  Core; una bandera de transacción no acredita atomicidad. Sin publicación ni
  modificación de Core 1.0 o del ZIP RC2.

- C3: recorrido de registro por capas, sustitución explícita de un repositorio local,
  mapa de responsabilidades de todos los archivos y diez prácticas ejecutables de
  Arquitectura y Capas. Se corrigen firmas y capacidades de los ejemplos anteriores.
  El análisis AST comprueba imports y ciclos con fixtures no ejecutados; no sustituye
  revisión semántica, seguridad ni pruebas de motores remotos. Sin cambios en Core 1.0.
  El PDF del cuaderno imprime ahora las respuestas plegables; una comprobación
  verifica que las soluciones de los cuatro laboratorios C3 estén presentes.

- C2: diccionario alineado con el Dater inicial, catálogo por ediciones, consulta
  acotada y migración v1 a v2 sin mutaciones; cinco lecciones ejecutables de Datos.
  Se distingue el contrato local de la referencia de gobernanza de fase 3. No se
  atribuyen índices creados, motores remotos ni validación con lectores al taller.
  El Dater v1 rechaza ahora campos incompletos, desconocidos y tipos de texto
  inválidos; ocho códigos nuevos tienen catálogo y mensajes en español. El catálogo
  de errores pasa a 1.1.0, sin cambiar la versión ni el contenido de Core 1.0.

- C1: ruta inicial con terminal, directorios, resultados y recuperación de fallos;
  diez instrucciones comprobadas en copia nueva y prácticas enlazadas en libro/web.
  La demostración usa contexto sintético autorizado y muestra registro, idempotencia,
  cantidad cero y ámbito ajeno. La simulación de generación calcula el plan sin
  escribir; no se declara aprendizaje validado con personas ni se modifica el ZIP RC2.

- Fase C0: alcance C0–C15 congelado y auditoría de las 17 áreas contra el commit
  `deca1b1`, con 85 lecciones inventariadas, diez brechas y una crítica confirmada en
  un directorio temporal. Matriz, fuentes con huellas y sondas quedan separadas de
  resultados científicos y validación humana. Ocho pruebas evitan equiparar presencia
  de contenido con completitud; Core 1.0 y el ZIP RC2 no se modifican.

- Comprobación pública endurecida: exige el paquete local, verifica fuentes y bytes
  optimizados desde el ZIP aprobado, no sigue URLs declaradas por el servidor y
  conserva informes fechados fuera de la candidata. Trece regresiones sin red cubren
  aceptación y rechazos; no equivalen a una comprobación del despliegue real.
- La puerta histórica de preparación pública obtiene la candidata de la identidad
  editorial vigente en lugar de mantener RC1 fijada en el código.

- 17 de octubre: registro automático de la doble construcción aprobada de RC2
  (`cf59f07`), con huella del ZIP y dependencia explícita de referencias locales.
  La configuración posterior de GitHub Actions prepara esas referencias por separado,
  con acceso de solo lectura y fallo explícito si falta autorización. Cuatro pruebas
  protegen esa separación. No se modifica el ZIP anterior ni se acredita CI remota,
  publicación o revisión humana con este registro.

- Actualización de herramientas Cloudflare/Wrangler y sustitución acotada de la cadena
  glob vulnerable por un adaptador local sobre tinyglobby. Auditoría completa del
  sitio del 16 de octubre: cero avisos conocidos; instalación y pruebas de compatibilidad
  verificadas. No equivale a seguridad exhaustiva ni cierre de publicación.
- Verificación opcional del sitio en copia temporal con `COBRIA_SITE_ISOLATED=1`,
  sin borrar salidas locales bloqueadas; mismas comprobaciones funcionales.
- R6 compara el conjunto exacto de rutas del currículo vigente, sin conservar el
  conteo histórico de 51 rutas que ya no correspondía al contenido actual.

- Publicación estable bloqueada hasta completar revisión humana, transferencia y réplica
  externa declaradas en la puerta de publicación.

## 1.0.0-rc2 — 2026-09-23

### Incorporado

- resultados confirmatorios internos R7 y sincronización editorial R8;
- catálogo pedagógico, ejemplos ejecutables y sitio unificado;
- construcción R9 doble desde clones limpios;
- paquete con seis PDF, sitio, fuentes, SBOM, manifiesto y SHA-256;
- guía de reproducción e incidencias conocidas explícitas.

### Estado

- candidata preparada localmente, no estable y no certificada;
- publicación, firma y despliegue reservados a autorización humana;
- validación externa y decisión estable continúan en R10.

## 1.0.0-rc1 — 2026-09-21

### Incorporado

- especificación del ecosistema y Core 1.0 congelado;
- catálogo de patrones, manuales, Toolkit y aplicación neutral de referencia;
- artículo, documento maestro, libro, cuaderno, anexo y sitio interactivo;
- paquetes reproducibles, SBOM, huellas SHA-256 y auditoría automática;
- licencias diferenciadas, notas de versión, guía y matriz de trazabilidad.

### Verificado

- dos construcciones equivalentes de la candidata;
- pruebas del Toolkit, aplicación neutral y sitio;
- lint, dependencias de producción e integridad de seis PDF canónicos.

### Pendiente

- revisión humana independiente y doble cribado bibliográfico;
- estudio de transferencia con consentimiento;
- réplica externa en otra computadora;
- firma autorizada y depósito público, si se decide realizarlos.
