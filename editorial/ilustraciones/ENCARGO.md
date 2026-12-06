# Encargo de ilustraciones para los 30 patrones de COBRIA

**Estado:** encargo preparado el 6 de diciembre de 2026 a partir de `ecosistema-1.0.0-rc9`; sin
persona ilustradora asignada, sin contrato y sin ilustraciones recibidas. Este archivo se genera
con `node editorial/ilustraciones/generar-encargo.mjs`; no se edita a mano.

Por decisión de Billy (5 de diciembre de 2026, tarea T9), estas ilustraciones las hace una persona
ilustradora, no Claude.

## Para qué sirven

Cada patrón de COBRIA explica un problema de datos y su solución con código «antes y después», un
diagrama de cajas y una frase en palabras simples. Falta lo que hace fácil entender una idea antes
de leer: **un dibujo del problema y otro de la solución**. El público son personas que empiezan,
sin experiencia en bases de datos.

## Qué se pide

- **60 ilustraciones:** dos por patrón, una del problema y otra de la solución.
- **Empezar por un piloto de dos patrones** (marcados abajo). Billy decide con el piloto si se
  siguen con los 28 restantes.
- Cada par debe contar una historia que se entienda sin leer el texto: en la primera algo sale mal;
  en la segunda, con la solución, ya no.

## Estilo

- Mantener el lenguaje visual del libro, «el bosque documental»: las raíces son los documentos
  oficiales, el tronco los contratos, las ramas los servicios, los nidos las copias para leer, los
  senderos las reservas u organizaciones y los colibríes los cambios que viajan.
- Fauna y paisaje de Coto Brus (colibríes, ranas, tucanes, mariposas, perezosos, dantas), sin
  pretender exactitud científica.
- Que se lea bien en pequeño: en el libro ocupa entre la mitad y dos tercios del ancho de una página
  carta; en la web, desde 320 píxeles de ancho.
- Sin texto dentro del dibujo, salvo etiquetas cortas en español si son imprescindibles.
- No depender solo del color para distinguir problema y solución: usar también forma, posición o
  símbolos (por ejemplo, una marca de error y una de correcto).
- Sin personas reconocibles, marcas, logotipos ni personajes de terceros. No imitar el estilo ni
  los personajes de otros sitios de enseñanza de patrones.

## Entrega

- SVG si es posible; si no, PNG de al menos 2400 píxeles de ancho. Proporción 3:2.
- Nombres de archivo como se indica en cada patrón.
- Por cada ilustración, un texto alternativo de una o dos frases que describa lo que se ve.
- Declaración de autoría y licencia compatible con CC BY 4.0, que es la de las ilustraciones
  actuales del libro.

## Lo que decide Billy antes de encargar

1. Quién ilustra y en qué condiciones (contrato, plazo, pago).
2. Si se aceptan herramientas generativas en el proceso de la persona ilustradora. Las
   ilustraciones actuales del libro se generaron con una herramienta y así consta en
   `PROVENANCE.md`; las nuevas deben declarar su origen de la misma forma.
3. Quién revisa y aprueba cada entrega.

Al recibirlas: se añaden a la web y al libro, se actualiza `PROVENANCE.md` con autoría y licencia,
y se inspeccionan las páginas que cambien.

## Los 30 patrones

### 01. Objeto canónico (piloto)

Familia: Modelado documental · Tipo: Regla COBRIA

- **La idea en una frase:** Cuando varias pantallas cambian el mismo dato, elige una sola copia oficial y haz que todas las demás lean de ella.
- **Escena 1, el problema:** El expediente de un árbol patrimonial se edita desde la pantalla de campo y desde la oficina. Cada una guarda su propia copia, así que el mismo árbol termina con dos especies distintas.
- **Lo que debe notarse que sale mal:** { campo: 'roble', oficina: 'encino' }: dos verdades del mismo árbol y ninguna regla para elegir.
- **Escena 2, la solución:** Un único expediente canónico por ámbito e identificador. Solo guardar() escribe: exige identidad y la revisión que la persona vio, para que un cambio viejo no pise uno nuevo. Pantallas, mapas y resúmenes leen de ahí.
- **Imagen de apoyo (analogía):** Es el original firmado de un documento. Pueden existir fotocopias anotadas y resúmenes, pero una disputa vuelve al original.
- **Archivos:** `01-objeto-canonico-problema.svg` y `01-objeto-canonico-solucion.svg`

### 02. Dato fechado

Familia: Modelado documental · Tipo: Patrón conocido

- **La idea en una frase:** Guarda dos fechas para cada dato: cuándo pasó y cuándo te enteraste; así una corrección no borra lo que sabías antes.
- **Escena 1, el problema:** Tras una tormenta, la estación del río envía el nivel con retraso y luego llega una corrección. Con un solo campo de fecha, la corrección pisa el valor anterior y la fecha ya no dice si es la de la medición o la del envío.
- **Lo que debe notarse que sale mal:** { nivelCm: 210, fecha: '07:00' }: el 180 que se conocía a las 06:16 desapareció y la medición parece de las 07:00.
- **Escena 2, la solución:** Cada lectura guarda dos tiempos (observadoEn y conocidoEn) y su procedencia, y el historial solo crece. Una corrección es una lectura nueva con el mismo observadoEn y un conocidoEn posterior, así que se puede preguntar qué se sabía en cualquier momento.
- **Imagen de apoyo (analogía):** Un periódico posee fecha del acontecimiento y fecha de publicación. Confundirlas cambia la historia narrada.
- **Archivos:** `02-dato-fechado-problema.svg` y `02-dato-fechado-solucion.svg`

### 03. Repositorio con ámbito

Familia: Seguridad por ámbito · Tipo: Patrón conocido

- **La idea en una frase:** Antes de buscar o guardar algo, pregunta siempre de qué reserva es, y no muestres nada de otra reserva.
- **Escena 1, el problema:** Las observaciones de varias reservas viven en el mismo almacén. El repositorio busca solo por id y confía en que cada pantalla filtre por reserva. Una pantalla lo olvida y alguien de Las Tablas ve el registro sensible de un jaguar en Corcovado.
- **Lo que debe notarse que sale mal:** buscar('obs-184') devuelve el documento de corcovado a quien pregunta desde las-tablas.
- **Escena 2, la solución:** Todas las operaciones del repositorio piden el ámbito como primer dato. La clave del almacén incluye el ámbito, así que buscar en otra reserva no encuentra nada, y sin ámbito la consulta falla antes de tocar el almacén.
- **Imagen de apoyo (analogía):** Es una caja de seguridad cuya llave abre un compartimento específico, no todo el edificio.
- **Archivos:** `03-repositorio-con-ambito-problema.svg` y `03-repositorio-con-ambito-solucion.svg`

### 04. Catálogo versionado

Familia: Catálogos y vocabularios · Tipo: Regla COBRIA

- **La idea en una frase:** Cuando un código cambia de significado, crea una edición nueva de la lista de códigos en lugar de editar la vieja.
- **Escena 1, el problema:** Los códigos de especies se usan desde hace diez años. En 2024 el código AV-03 pasó de «ave migratoria» a «ave residente» y alguien lo cambió dentro del programa. Los informes de 2019 ahora dicen algo distinto de lo que decían, y un código mal escrito se convierte en «otro» sin avisar.
- **Lo que debe notarse que sale mal:** describir('AV-03') da el significado de hoy aunque el dato sea de 2019, y describir('AV-99') devuelve 'otro'.
- **Escena 2, la solución:** El catálogo vive fuera del código, con una versión por edición. Quien traduce un código dice qué versión usa y lo deja registrado. Un código o una versión desconocidos se rechazan con un error claro.
- **Imagen de apoyo (analogía):** Un diccionario posee edición. Conocer la palabra sin saber qué edición se utilizó puede producir una traducción equivocada.
- **Archivos:** `04-catalogo-versionado-problema.svg` y `04-catalogo-versionado-solucion.svg`

### 05. Proyección de lectura

Familia: Proyecciones de lectura · Tipo: Patrón conocido

- **La idea en una frase:** Si una pantalla necesita un resumen rápido, calcúlalo a partir de los datos oficiales y nunca lo corrijas a mano.
- **Escena 1, el problema:** El panel diario de avistamientos va sumando conteos por su cuenta. Mezcla reservas porque nadie filtró, y cuando alguien ve un número raro lo corrige a mano en el panel. El panel ya no coincide con ninguna observación.
- **Lo que debe notarse que sale mal:** El panel muestra 11 tucanes (incluye otra reserva) y después de la corrección muestra 3, que no sale de ningún dato.
- **Escena 2, la solución:** El panel se construye desde las observaciones de un ámbito con una función pura. Declara de dónde sale y que no es autoridad: no se edita; si está mal, se corrige la fuente y se vuelve a construir.
- **Imagen de apoyo (analogía):** Es el índice de un libro: acelera la búsqueda, pero puede rehacerse desde las páginas y no modifica la obra.
- **Archivos:** `05-proyeccion-de-lectura-problema.svg` y `05-proyeccion-de-lectura-solucion.svg`

### 06. Proyección de cobertura

Familia: Proyecciones de lectura · Tipo: Regla COBRIA

- **La idea en una frase:** Para consultar sin conexión, llévate solo los campos que vas a mirar, ni uno más.
- **Escena 1, el problema:** Los guardaparques consultan el riesgo de cada zona sin conexión. La tableta se lleva el documento completo, con notas internas que no necesitan y que no deberían salir de la oficina.
- **Lo que debe notarse que sale mal:** La ficha offline incluye detalle: 'interno'.
- **Escena 2, la solución:** La ficha copia solo los campos que la consulta usa (riesgo y ubicación). Si a la fuente le falta uno, falla en lugar de rellenar con vacío, y una comprobación confirma que la ficha responde igual que la fuente.
- **Imagen de apoyo (analogía):** Un formulario de viaje lleva solo pasaporte, boleto y dirección; no transporta todo el archivo personal.
- **Archivos:** `06-proyeccion-de-cobertura-problema.svg` y `06-proyeccion-de-cobertura-solucion.svg`

### 07. Reconstrucción total

Familia: Reconstrucción · Tipo: Regla COBRIA

- **La idea en una frase:** Para rehacer un resumen dañado, constrúyelo de nuevo aparte, revísalo y solo entonces muéstralo.
- **Escena 1, el problema:** El mapa de calor de nacientes se recalcula encima del que está publicado. Mientras corre, el público ve un mapa vacío; y si una fuente trae un dato inválido, el mapa queda roto con un total imposible.
- **Lo que debe notarse que sale mal:** { version: 'v3', total: -2 }: el mapa publicado quedó con un valor imposible.
- **Escena 2, la solución:** La reconstrucción produce una candidata aparte desde las fuentes, rechaza datos inválidos y la verifica contra un cálculo independiente. La versión activa sigue visible hasta que la candidata se publique por separado.
- **Imagen de apoyo (analogía):** Es rehacer un índice desde el libro completo, no corregir entradas aisladas cuya procedencia se desconoce.
- **Archivos:** `07-reconstruccion-total-problema.svg` y `07-reconstruccion-total-solucion.svg`

### 08. Reconstrucción incremental

Familia: Reconstrucción · Tipo: Regla COBRIA

- **La idea en una frase:** Recuerda hasta dónde llegaste la última vez y procesa solo lo nuevo, para no contar dos veces lo mismo.
- **Escena 1, el problema:** El conteo de visitantes por sendero se actualiza sumando los pasos que llegan. Tras un corte de luz, la misma pasada se repite y los visitantes se cuentan dos veces, porque nadie recuerda hasta dónde se llegó.
- **Lo que debe notarse que sale mal:** El conteo dice 4 visitantes cuando fueron 2.
- **Escena 2, la solución:** Un cursor guarda la última revisión aplicada. Cada pasada toma solo los cambios con revisión mayor, en orden, y devuelve el nuevo cursor junto con el resultado. De vez en cuando se compara con un conteo total para detectar desvíos.
- **Imagen de apoyo (analogía):** Es actualizar las páginas cambiadas de un índice, conservando la posibilidad de regenerarlo completo si hay dudas.
- **Archivos:** `08-reconstruccion-incremental-problema.svg` y `08-reconstruccion-incremental-solucion.svg`

### 09. Publicación por versión

Familia: Eventos y consistencia · Tipo: Regla COBRIA

- **La idea en una frase:** Prepara la versión nueva aparte y cámbiala de golpe, para que nadie vea un trabajo a medias.
- **Escena 1, el problema:** La nueva clasificación del estado del bosque se escribe parcela por parcela en la misma tabla que lee el público. Si algo falla a mitad, la tabla queda con parcelas nuevas, parcelas viejas y valores vacíos.
- **Lo que debe notarse que sale mal:** El público ve ['bosque secundario', undefined]: ni la versión 6 ni la 7.
- **Escena 2, la solución:** La versión nueva se construye y verifica aparte. Publicar es cambiar un puntero de cobertura-v6 a cobertura-v7 en un solo paso, y la versión anterior se conserva para volver atrás con otro cambio de puntero.
- **Imagen de apoyo (analogía):** Un teatro ensaya detrás del telón y cambia el escenario cuando la nueva escena está lista.
- **Archivos:** `09-publicacion-por-version-problema.svg` y `09-publicacion-por-version-solucion.svg`

### 10. Procesamiento idempotente (piloto)

Familia: Eventos y consistencia · Tipo: Patrón conocido

- **La idea en una frase:** Dale un número a cada mensaje y, si llega repetido, reconócelo y no lo apliques otra vez.
- **Escena 1, el problema:** El sensor de humedad no recibe confirmación y reenvía la misma lectura. El sistema la guarda otra vez y el promedio del día queda inflado.
- **Lo que debe notarse que sale mal:** Dos lecturas guardadas para un único evento sensor-17:8842.
- **Escena 2, la solución:** Cada evento trae una identidad estable. El consumidor recuerda qué identidades ya aplicó: un reenvío idéntico se reconoce y no hace nada, y el mismo id con otro contenido se rechaza como conflicto.
- **Imagen de apoyo (analogía):** Presionar dos veces el botón de un ascensor no debe crear dos ascensores.
- **Archivos:** `10-procesamiento-idempotente-problema.svg` y `10-procesamiento-idempotente-solucion.svg`

### 11. Revisión obsoleta rechazada

Familia: Eventos y consistencia · Tipo: Regla COBRIA

- **La idea en una frase:** Si alguien guarda un cambio hecho sobre datos viejos, detenlo y pídele que mire primero lo último.
- **Escena 1, el problema:** Dos brigadas editan el mismo sendero. La brigada A lo cierra por un derrumbe; la brigada B, que abrió el formulario antes, guarda después la dificultad. Su formulario todavía decía «abierto», así que el cierre desaparece.
- **Lo que debe notarse que sale mal:** El sendero vuelve a figurar abierto: el cierre de la brigada A se perdió sin aviso.
- **Escena 2, la solución:** Cada edición dice qué revisión vio. Si la revisión actual ya es otra, el cambio se rechaza con STALE_REVISION; la persona recarga, ve el cierre y vuelve a aplicar su cambio sobre datos actuales.
- **Imagen de apoyo (analogía):** Dos personas editan una hoja: la segunda debe saber que la primera ya entregó una nueva versión.
- **Archivos:** `11-revision-obsoleta-rechazada-problema.svg` y `11-revision-obsoleta-rechazada-solucion.svg`

### 12. Cola de salida transaccional

Familia: Eventos y consistencia · Tipo: Patrón conocido

- **La idea en una frase:** Guarda el cambio y el aviso pendiente al mismo tiempo, y envía el aviso después, reintentando si falla.
- **Escena 1, el problema:** Un sensor detecta movimiento de tierra. El sistema guarda la medición y luego llama al servicio de alertas. Si ese servicio está caído, la medición queda guardada pero la alerta de deslizamiento nunca sale, y no queda nada que la reintente.
- **Lo que debe notarse que sale mal:** Hay una medición guardada y ninguna alerta, ni pendiente ni enviada.
- **Escena 2, la solución:** En la misma transacción se guarda la medición y un mensaje pendiente en una tabla de salida. Un publicador aparte recorre los pendientes, los envía y los marca como entregados; si el envío falla, el mensaje sigue pendiente para la próxima pasada.
- **Imagen de apoyo (analogía):** Es preparar la carta dentro de la misma oficina donde se registra el trámite y enviarla después con acuse.
- **Archivos:** `12-cola-de-salida-transaccional-problema.svg` y `12-cola-de-salida-transaccional-solucion.svg`

### 13. Reparación verificable

Familia: Reconstrucción · Tipo: Regla COBRIA

- **La idea en una frase:** Antes de arreglar una copia, compárala con el original, arregla solo lo que difiere y anota qué cambiaste.
- **Escena 1, el problema:** El índice de especies quedó incompleto. Alguien añade a mano la especie que cree que falta, sin comparar con la fuente. Sigue faltando una, ahora sobra otra y no queda registro de qué se cambió.
- **Lo que debe notarse que sale mal:** El índice queda ['a', 'c']: falta 'b', sobra 'c' y nadie sabe qué pasó.
- **Escena 2, la solución:** Primero se calculan las diferencias con la fuente (faltantes y sobrantes). Si las hay, el índice se regenera desde la fuente, se vuelve a comparar y se guarda qué se reparó y qué se retiró como evidencia del incidente.
- **Imagen de apoyo (analogía):** Es comparar inventario físico con registro y reconstruir el estante, no ajustar el número para ocultar la diferencia.
- **Archivos:** `13-reparacion-verificable-problema.svg` y `13-reparacion-verificable-solucion.svg`

### 14. Conjunto de datos reproducible

Familia: Analítica reproducible · Tipo: Regla COBRIA

- **La idea en una frase:** Anota exactamente qué datos, qué fecha y qué fórmula usaste, para que otra persona obtenga el mismo resultado.
- **Escena 1, el problema:** El estudio anual de presencia de aves toma las observaciones «de hoy» y elige una muestra al azar. Cuando un revisor pide repetir el análisis, sale otra muestra con otro número de filas y no hay forma de saber cuál se usó.
- **Lo que debe notarse que sale mal:** Cada ejecución da un número de filas distinto; el estudio no se puede repetir.
- **Escena 2, la solución:** El conjunto se define por sus fuentes (en orden fijo), un corte de tiempo, una semilla y la versión de la transformación. Ese manifiesto se guarda con el estudio; con la misma semilla la muestra es idéntica.
- **Imagen de apoyo (analogía):** Es una receta con ingredientes, cantidades y fecha de cosecha, no solo una fotografía del plato.
- **Archivos:** `14-conjunto-de-datos-reproducible-problema.svg` y `14-conjunto-de-datos-reproducible-solucion.svg`

### 15. Característica versionada

Familia: Analítica reproducible · Tipo: Regla COBRIA

- **La idea en una frase:** Ponle nombre y número a cada fórmula, y guarda junto a cada resultado qué fórmula lo produjo.
- **Escena 1, el problema:** El índice de sequedad para riesgo de incendio se calcula con una fórmula escrita en el código. Alguien la ajusta para que la lluvia pese el doble. Con el mismo clima, el índice pasa de 65 a 61 y nadie sabe si bajó el riesgo o cambió la fórmula.
- **Lo que debe notarse que sale mal:** Histórico 65, hoy 61, con los mismos datos: la serie mezcla dos fórmulas sin decirlo.
- **Escena 2, la solución:** Cada fórmula se registra con una versión (is-1, is-2). Calcular exige indicar la versión y devuelve el valor junto con ella; las versiones desconocidas se rechazan y solo se comparan valores de la misma versión.
- **Imagen de apoyo (analogía):** Es una unidad de medida calibrada: el número carece de sentido sin definición y versión.
- **Archivos:** `15-caracteristica-versionada-problema.svg` y `15-caracteristica-versionada-solucion.svg`

### 16. Recuperación limitada por ámbito

Familia: IA con procedencia · Tipo: Regla COBRIA

- **La idea en una frase:** Un asistente solo debe buscar entre los documentos que la persona tiene permiso de ver.
- **Escena 1, el problema:** El asistente de una estación biológica busca en todo el corpus los textos más parecidos a la pregunta y después intenta filtrar. El fragmento más parecido es de otra estación e incluye claves de acceso.
- **Lo que debe notarse que sale mal:** La mejor coincidencia es doc-2, de otra estación.
- **Escena 2, la solución:** El ámbito se aplica antes de buscar parecidos: solo los documentos autorizados llegan a compararse. Cada cita conserva su fuente y revisión, y si no hay evidencia suficiente dentro del ámbito, el asistente se abstiene.
- **Imagen de apoyo (analogía):** Una bibliotecaria entra primero a la sala autorizada y después busca el libro; no revisa todas las salas y oculta resultados al final.
- **Archivos:** `16-recuperacion-limitada-por-ambito-problema.svg` y `16-recuperacion-limitada-por-ambito-solucion.svg`

### 17. Herramienta de agente gobernada

Familia: IA con procedencia · Tipo: Regla COBRIA

- **La idea en una frase:** Un asistente puede sugerir una acción, pero una persona la aprueba y el sistema la hace con sus reglas normales.
- **Escena 1, el problema:** Un asistente decide que hay que cerrar un sendero y su herramienta escribe directamente en los datos. No comprueba si puede hacerlo, no deja la evidencia y nadie lo aprueba.
- **Lo que debe notarse que sale mal:** El sendero los-monos queda cerrado por decisión del modelo, sin rastro de por qué.
- **Escena 2, la solución:** La herramienta comprueba que el asistente tenga la capacidad declarada, que traiga evidencia y que una persona haya aprobado. Aun así, solo deja una propuesta validada: la acción la ejecuta el caso de uso normal, con sus propias reglas.
- **Imagen de apoyo (analogía):** Es un aprendiz con herramientas etiquetadas: puede observar libremente, pero necesita supervisión para acciones irreversibles.
- **Archivos:** `17-herramienta-de-agente-gobernada-problema.svg` y `17-herramienta-de-agente-gobernada-solucion.svg`

### 18. Frontera lectura—escritura

Familia: Gobernanza del ciclo de vida · Tipo: Criterio de decisión

- **La idea en una frase:** Una copia para leer rápido nunca se edita: los cambios se hacen en el original, y la copia solo existe si ahorra más de lo que cuesta.
- **Escena 1, el problema:** El resumen público de calidad del agua se puede editar. Alguien cambia «regular» por «buena» en el resumen, pero las muestras siguen diciendo «regular». Ya no se sabe qué es verdad, y nadie había comprobado si ese resumen ahorraba algo.
- **Lo que debe notarse que sale mal:** Resumen 'buena', muestras 'regular': la copia se volvió una segunda verdad.
- **Escena 2, la solución:** Hay una frontera clara: el resumen solo se lee y cualquier intento de escribir en él se rechaza; los cambios van a las muestras. Además, la copia solo se justifica si lecturas × ahorro por lectura supera escrituras × costo por escritura.
- **Imagen de apoyo (analogía):** Una carretera nueva se justifica solo si el ahorro acumulado de viajes paga construcción y mantenimiento.
- **Archivos:** `18-frontera-lectura-escritura-problema.svg` y `18-frontera-lectura-escritura-solucion.svg`

### 19. Índice antes que proyección

Familia: Gobernanza del ciclo de vida · Tipo: Criterio de decisión

- **La idea en una frase:** Antes de crear otra copia para acelerar una búsqueda, mide si basta con ayudar a la base de datos a buscar mejor.
- **Escena 1, el problema:** La búsqueda de viveros por cantón es lenta. La reacción es crear una copia optimizada, y luego otra para buscar por especie. Nadie probó si un índice sobre la colección original bastaba, y ahora hay dos copias que mantener.
- **Lo que debe notarse que sale mal:** Dos copias nuevas y ninguna medición que las justifique.
- **Escena 2, la solución:** Se mide el ahorro del mejor índice razonable y el de la copia, y se resta lo que cuesta mantener la copia. La copia solo gana si su ahorro neto supera al índice y responde exactamente lo mismo que la fuente.
- **Imagen de apoyo (analogía):** Antes de construir una vía paralela, se mejora la señalización de la vía existente.
- **Archivos:** `19-indice-antes-que-proyeccion-problema.svg` y `19-indice-antes-que-proyeccion-solucion.svg`

### 20. Retiro de proyección

Familia: Gobernanza del ciclo de vida · Tipo: Regla COBRIA

- **La idea en una frase:** Quita las copias que nadie usa, poco a poco y con forma de volver atrás.
- **Escena 1, el problema:** Un mapa de 2019 parece que nadie lo consulta y alguien lo borra. Al día siguiente se rompe un informe mensual que todavía lo leía, y la fuente con la que se construyó ya no está.
- **Lo que debe notarse que sale mal:** El mapa tenía 1 consumidor y se borró igual.
- **Escena 2, la solución:** Solo se propone retirar si no quedan consumidores y la fuente sigue disponible para rehacerlo. El retiro avanza por fases: detener a quienes lo actualizan, observar un tiempo sin uso con posibilidad de volver atrás y, al final, borrar los datos.
- **Imagen de apoyo (analogía):** Es retirar una carretera con mantenimiento permanente cuando existe una ruta mejor y nadie la utiliza.
- **Archivos:** `20-retiro-de-proyeccion-problema.svg` y `20-retiro-de-proyeccion-solucion.svg`

### 21. Identidad documental estable

Familia: Modelado documental · Tipo: Patrón conocido

- **La idea en una frase:** Dale a cada cosa un código que no cambie, aunque cambien su nombre o su lugar.
- **Escena 1, el problema:** Una cámara trampa se identifica por su ubicación. Cuando la mueven de sendero, el sistema crea «otra» cámara y las fotos que apuntaban a la anterior quedan huérfanas.
- **Lo que debe notarse que sale mal:** El id pasa de camara@sendero-sur a camara@sendero-norte y buscar() de la foto devuelve undefined.
- **Escena 2, la solución:** La identidad es un código opaco asignado dentro del ámbito (cam-0091) que no dice nada del lugar. La ubicación es un atributo con historial: puede cambiar sin tocar la identidad ni las referencias.
- **Imagen de apoyo (analogía):** Como el número de una muestra de campo: la etiqueta continúa aunque cambie de caja o estante.
- **Archivos:** `21-identidad-documental-estable-problema.svg` y `21-identidad-documental-estable-solucion.svg`

### 22. Validación en frontera

Familia: Modelado documental · Tipo: Regla COBRIA

- **La idea en una frase:** Revisa los datos en la puerta de entrada; si algo está mal, no guardes nada y explica todos los errores.
- **Escena 1, el problema:** El formulario ciudadano de avistamientos guarda lo que llega. Una latitud de 100 entra al almacén, el mapa la descarta, el informe la cuenta y cada uno escribe la especie de otra forma.
- **Lo que debe notarse que sale mal:** El mapa muestra ['tucan-pico-iris'] y el informe ['TUCAN-PICO-IRIS', 'tucan']: dos lectores, dos reglas, dos respuestas.
- **Escena 2, la solución:** recibir() comprueba coordenadas y especie antes de escribir, normaliza el texto y, si algo falla, devuelve todos los motivos sin guardar nada. Los lectores ya no validan: confían en lo que hay adentro.
- **Imagen de apoyo (analogía):** Como una estación biológica: cada muestra se registra y revisa antes de entrar al archivo.
- **Archivos:** `22-validacion-en-frontera-problema.svg` y `22-validacion-en-frontera-solucion.svg`

### 23. Contrato documental versionado

Familia: Modelado documental · Tipo: Patrón conocido

- **La idea en una frase:** Cuando cambies la forma de un documento, marca cada uno con su versión y convierte los viejos al leerlos.
- **Escena 1, el problema:** El campo codigoEspecie pasó a llamarse especieCodigo. Las tabletas de campo que no se han actualizado siguen enviando el nombre viejo, y el lector nuevo pierde la especie sin dar ningún error.
- **Lo que debe notarse que sale mal:** { especie: undefined }: el dato se perdió en silencio.
- **Escena 2, la solución:** Cada documento declara versionEsquema. El lector acepta un rango conocido, convierte las versiones viejas paso a paso con migraciones deterministas y rechaza con un código claro lo que no conoce o no declara versión.
- **Imagen de apoyo (analogía):** Como una guía de especies por ediciones: cada observación indica con qué edición fue clasificada.
- **Archivos:** `23-contrato-documental-versionado-problema.svg` y `23-contrato-documental-versionado-solucion.svg`

### 24. Lectura coherente por revisión

Familia: Eventos y consistencia · Tipo: Regla COBRIA

- **La idea en una frase:** Todas las partes de un informe deben salir del mismo momento de los datos, o no deben mezclarse.
- **Escena 1, el problema:** Un informe combina un mapa y unas estadísticas. Se piden por separado y, entre una y otra petición, llega una actualización. El mapa es de la revisión 884 y las cifras de la 885: no cuadran y nadie lo advierte.
- **Lo que debe notarse que sale mal:** Un informe con mapa de la revisión 884 y estadísticas de la 885.
- **Escena 2, la solución:** Cada parte informa su revisión. El informe solo se arma si todas coinciden; si no, falla con MIXED_REVISIONS. Mejor aún, se fija una revisión objetivo y se piden todas las partes en esa revisión.
- **Imagen de apoyo (analogía):** Como comparar fotografías de una misma parcela: todas deben pertenecer al mismo levantamiento.
- **Archivos:** `24-lectura-coherente-por-revision-problema.svg` y `24-lectura-coherente-por-revision-solucion.svg`

### 25. Ventana de frescura declarada

Familia: Eventos y consistencia · Tipo: Regla COBRIA

- **La idea en una frase:** Muestra cuándo se calculó cada dato y avisa si es demasiado viejo para confiar en él.
- **Escena 1, el problema:** El tablero de incendios forestales muestra tres focos activos. No dice cuándo se calculó: pueden ser datos de hace cinco minutos o de hace dos horas, y la brigada decide a dónde ir con esa cifra.
- **Lo que debe notarse que sale mal:** { focos: 3 }: ningún dato de cuándo se generó ni de si sigue vigente.
- **Escena 2, la solución:** El tablero publica cuándo se generó y cuál es su ventana de frescura (10 minutos). Al leerlo se calcula su edad: si está dentro de la ventana se muestra con la edad; si no, se muestra con un aviso claro en lugar de pasar por actual.
- **Imagen de apoyo (analogía):** Como un boletín meteorológico: su utilidad depende de cuándo fue observado y cuándo se consulta.
- **Archivos:** `25-ventana-de-frescura-declarada-problema.svg` y `25-ventana-de-frescura-declarada-solucion.svg`

### 26. Manifiesto de proyección

Familia: Reconstrucción · Tipo: Regla COBRIA

- **La idea en una frase:** Junto a cada mapa o informe, guarda de qué archivos exactos salió y quién lo hizo.
- **Escena 1, el problema:** Se publica el mapa de corredores biológicos con solo un número de versión. Meses después alguien pregunta qué capa de bosque se usó, y nadie puede decir qué archivo exacto fue ni si ha cambiado desde entonces.
- **Lo que debe notarse que sale mal:** { version: 'corredores-12' }: no hay fuentes, ni huellas, ni responsable.
- **Escena 2, la solución:** Junto al mapa se guarda un manifiesto que no cambia: versión, fuentes, la huella SHA-256 de cada fuente y el responsable. Sin esos datos, el manifiesto no se crea y el mapa no se publica.
- **Imagen de apoyo (analogía):** Como la ficha de una colección científica: origen, fecha, método y responsable acompañan al conjunto.
- **Archivos:** `26-manifiesto-de-proyeccion-problema.svg` y `26-manifiesto-de-proyeccion-solucion.svg`

### 27. Partición analítica sin fuga

Familia: Analítica reproducible · Tipo: Regla COBRIA

- **La idea en una frase:** Para probar si un modelo funciona, evalúalo con casos que nunca vio al aprender.
- **Escena 1, el problema:** Para predecir la floración se reparten las filas al azar. El mismo árbol tiene filas en entrenamiento y en evaluación, así que el modelo parece acertar mucho: en realidad reconoce árboles que ya vio.
- **Lo que debe notarse que sale mal:** arbol-a aparece en los dos lados; la precisión medida es engañosa.
- **Escena 2, la solución:** Se reparten entidades, no filas: todas las filas de un árbol van al mismo lado. Antes de calcular métricas, una auditoría comprueba que ninguna entidad de evaluación aparezca en entrenamiento.
- **Imagen de apoyo (analogía):** Como estudiar aves por rutas distintas: no se cuenta la misma bandada como descubrimiento independiente.
- **Archivos:** `27-particion-analitica-sin-fuga-problema.svg` y `27-particion-analitica-sin-fuga-solucion.svg`

### 28. Abstención con evidencia

Familia: IA con procedencia · Tipo: Regla COBRIA

- **La idea en una frase:** Un asistente debe decir «no lo sé» cuando no tiene pruebas suficientes, en lugar de adivinar.
- **Escena 1, el problema:** Un asistente identifica especies en fotos. Con una foto borrosa su confianza es 0,41, pero igual responde «tangara». Quien lo usa no sabe que la respuesta es casi un volado y la registra como dato.
- **Lo que debe notarse que sale mal:** Responde 'tangara' con 0,41 de confianza, como si fuera seguro.
- **Escena 2, la solución:** Se fija un umbral mínimo de confianza. Por encima, el asistente responde; por debajo, devuelve una abstención con su causa (EVIDENCIA_INSUFICIENTE). Un umbral mal configurado es un error, no una respuesta.
- **Imagen de apoyo (analogía):** Como una guía responsable: si no observa señales suficientes, declara que no puede identificar la especie.
- **Archivos:** `28-abstencion-con-evidencia-problema.svg` y `28-abstencion-con-evidencia-solucion.svg`

### 29. Presupuesto de derivados

Familia: Gobernanza del ciclo de vida · Tipo: Criterio de decisión

- **La idea en una frase:** Antes de crear otro tablero o resumen, pregunta quién lo usará, cuánto aporta y cuánto cuesta mantenerlo.
- **Escena 1, el problema:** Cada equipo pide su propio tablero y siempre se aprueba. Al año hay docenas de tableros, varios casi iguales, sin responsable, y el costo de mantenerlos crece sin que nadie lo vea.
- **Lo que debe notarse que sale mal:** Cuatro tableros aprobados sin costo, beneficio, responsable ni fecha de revisión.
- **Escena 2, la solución:** Toda propuesta declara beneficio mensual, costo mensual y consumidores. Sin consumidores no se evalúa; se aprueba solo si deja margen y si, sumada a lo existente, cabe en el presupuesto total del sistema.
- **Imagen de apoyo (analogía):** Como senderos en una reserva: cada nuevo recorrido necesita propósito, mantenimiento y cierre seguro.
- **Archivos:** `29-presupuesto-de-derivados-problema.svg` y `29-presupuesto-de-derivados-solucion.svg`

### 30. Auditoría narrativa reconstruible

Familia: Modelado documental · Tipo: Experimental

- **La idea en una frase:** Guarda cada paso con quién lo hizo y cuándo pasó, para poder contar después por qué se tomó una decisión.
- **Escena 1, el problema:** Hay que explicar por qué se cerró una reserva. Los sistemas dejaron líneas sueltas: «aprobó cierre», «detectó lluvia». Llegaron en otro orden y no dicen quién actuó ni con qué versión de los datos.
- **Lo que debe notarse que sale mal:** ['aprobó cierre', 'detectó lluvia']: la historia sale al revés y sin responsables.
- **Escena 2, la solución:** narrar() solo acepta eventos completos (cuándo ocurrió, revisión, responsable y acción), los ordena por la hora del hecho y devuelve una historia legible con el detalle enlazado. La historia explica; no es autoridad ni corrige los datos.
- **Imagen de apoyo (analogía):** Como un cuaderno de campo: cada observación enlaza lugar, momento, responsable y evidencia.
- **Archivos:** `30-auditoria-narrativa-reconstruible-problema.svg` y `30-auditoria-narrativa-reconstruible-solucion.svg`
