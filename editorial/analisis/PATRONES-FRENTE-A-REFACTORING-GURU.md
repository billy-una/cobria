# Análisis: patrones y lecciones de COBRIA frente a refactoring.guru

**Fecha:** 2 de diciembre de 2026. **Estado:** análisis y propuestas; no se cambió ningún
contenido. **Base:** rc5 (`088d32e`), sitio local, `editorial/generated/pattern-catalog.json`,
`editorial/curriculum.json` y `replication/examples/patterns-r4`.

refactoring.guru se usa solo como referencia de **forma de enseñar** (estructura de páginas,
orden de secciones, tipo de ejemplos). No se copia su texto ni sus imágenes.

## Seguimiento

El mismo día se aplicaron las propuestas 1, 2, 3, 4 y 7 a las 30 fichas: fuente en
`editorial/pattern-teaching/`, comprobación con `make verificar-fichas-didacticas`, página web en
orden fijo y una página «Antes y después» por patrón en el libro. El 3 de diciembre se añadieron
las páginas de síntomas (propuesta 6) y el 4 de diciembre los cuatro tipos de patrón según EP3
(propuesta 5) y los campos propios de las 85 lecciones (propuesta 8). El 5 de diciembre se añadieron
la frase «en palabras simples», las palabras técnicas explicadas en cada ficha y la evidencia
plegada. Quedan pendientes las ilustraciones (por una persona ilustradora) y la lectura con
personas reales.

## Resumen en una frase

COBRIA tiene buen contenido técnico y pruebas reales, pero cada ficha de patrón se lee como un
formulario repetido: el mismo texto aparece varias veces, el código no se entiende sin abrir
otro archivo y no hay un «antes y después» ni un dibujo que muestre la idea.

## Cómo enseña refactoring.guru

| Tipo de página | Orden fijo de secciones | Qué la hace fácil |
|---|---|---|
| Patrón | Propósito → Problema (con dibujo) → Solución (con dibujo) → Analogía → Estructura (diagrama numerado) → Pseudocódigo comentado → Aplicabilidad → Cómo implementarlo (pasos) → Pros y contras → Relaciones → Ejemplos por lenguaje | Una idea por sección; dibujo en problema y solución; analogía cotidiana; relaciones que explican la **diferencia** con patrones parecidos |
| Mal olor de código | Síntomas → Causas → Tratamiento (enlaces a técnicas) → Beneficio → Rendimiento | Empieza por algo que el lector **reconoce** en su código |
| Técnica de refactorización | Problema (una frase) → Solución (una frase) → Código **antes/después** en 5 lenguajes, 10-15 líneas → Por qué → Beneficios → Pasos numerados → Relaciones | El cambio se ve en el código, corto y completo |
| Catálogo | Grupos por intención, con una frase de propósito e icono por ficha | Se elige por la pregunta que uno tiene |

## Lo que COBRIA ya hace bien

- **Analogía** en cada patrón (por ejemplo, el original firmado frente a sus fotocopias).
- **Caso negativo ejecutable:** cada patrón tiene una entrada adversa con su código de error, y
  las 30 se prueban. refactoring.guru no tiene esto.
- **Alternativa más sencilla y cuándo no usarlo:** evita aplicar patrones por ceremonia.
- **Límite de la demostración:** dice qué no prueba el ejemplo.
- **Proyecto conductor** (la reserva y sus colibríes) que une libro, web y código.

## Dónde cuesta entender (medido)

### Fichas de patrones (30)

| Hallazgo | Medida | Efecto en el lector |
|---|---|---|
| Texto repetido dentro de la misma página | «Costo que debe medir» y «Métricas y relaciones» son idénticos en **30/30**; «Cuándo aplicarlo» ya incluye el «Cuándo no usarlo» que viene después | Lee lo mismo dos veces y pierde confianza |
| Campos iguales en todas las fichas | `fuerzas` idénticas en **30/30**; `seguridad`, segundo antipatrón y `resultadoEsperado` del ejercicio idénticos en **30/30** | No ayudan a distinguir un patrón de otro |
| Problema genérico | `problemaIngenuo` = `problema` en **30/30** | Falta el «así se hace mal» concreto del ejemplo |
| Código que no se entiende solo | 18/30 usan `texto(...)`, `exigir(...)` y tipos `Entrada`/`Resultado` definidos en otro archivo; mediana de **7 líneas** | El fragmento parece mágico; no muestra la estructura del patrón |
| Sin «antes/después» | 0/30 | No se ve qué cambia al aplicar el patrón |
| Sin dibujo en la web | 0 imágenes y 0 diagramas en la página del patrón (el libro sí tiene ilustración, pero decorativa) | La estructura queda en una línea de flechas |
| Un lenguaje | TypeScript en 30/30; solo 3 añaden otro | Aceptable para COBRIA; no es lo prioritario |
| Taxonomía confusa | **16 tipos distintos** para 30 fichas («Contrato», «Contrato compuesto», «Mecanismo», «Adaptación COBRIA», «Heurística»…) | El lector no sabe qué significa cada etiqueta |
| Práctica genérica | Pasos «Prepare un caso válido / Provoque un fallo / Conserve la evidencia» iguales en todas | No guía la práctica concreta |
| Comando de prueba global | El «ejemplo ejecutable» corre los 30 patrones a la vez | No se puede ejecutar solo el patrón que se está leyendo |

### Lecciones (85)

| Hallazgo | Medida |
|---|---|
| Vocabulario repite «ámbito» como primer término | 85/85 |
| Responsabilidad de cada archivo con la misma frase genérica | 85/85 |
| Cuarto criterio de la rúbrica igual | 85/85 |
| Requisitos previos genéricos | 60/85 |

La recuperación ya se hizo específica en C9; quedan estos cuatro campos.

## Propuestas, por prioridad

### 1. Quitar repeticiones (bajo esfuerzo, gran efecto)

- Una sola sección «Costo y métricas»; eliminar la copia en «Métricas y relaciones».
- «Cuándo aplicarlo» solo con el *cuándo sí*; el *cuándo no* queda en su propia sección.
- Ocultar los campos idénticos en todas las fichas (`fuerzas`, `seguridad`, segundo antipatrón,
  resultado esperado del ejercicio) o escribirlos de verdad para cada patrón.
- Cambio en la fuente: el generador del catálogo y `sitio/app/patrones/[slug]/page.tsx`.

### 2. Añadir «antes y después» corto a cada patrón (esfuerzo medio, el mayor salto de claridad)

Con el mismo ejemplo de la reserva, dos bloques de 8 a 15 líneas, sin funciones auxiliares
ocultas:

- **Antes:** la forma ingenua (por ejemplo, dos pantallas escriben su propio conteo).
- **Después:** el patrón aplicado, con la validación escrita a la vista.

El código completo y probado sigue en `patterns-r4`; la ficha enlaza a él. `problemaIngenuo`
pasa a describir ese «antes» concreto.

### 3. Un diagrama de estructura por patrón (esfuerzo medio)

Un SVG simple generado desde `participantes` y `secuencia` (cajas y flechas numeradas), como el
diagrama de estructura de refactoring.guru. Sirve en web y libro, y se puede generar
automáticamente para las 30 fichas.

### 4. Orden de secciones fijo y predecible (bajo esfuerzo)

Propuesta para la página del patrón:

1. Para qué sirve (una frase)
2. El problema, con el «antes»
3. La solución, con el «después» y el diagrama
4. Analogía
5. Cuándo usarlo / cuándo no / alternativa más sencilla
6. Cómo aplicarlo paso a paso (pasos propios del patrón)
7. Pros y contras (dos listas cortas, incluido el costo)
8. Cómo comprobarlo: caso válido, caso adverso y comando **solo de este patrón**
9. Relacionados, diciendo **en qué se diferencia** de cada uno
10. Límites de la demostración

### 5. Simplificar la clasificación (bajo esfuerzo, requiere decisión)

Pasar de 16 tipos a 3 o 4 que un principiante entienda (por ejemplo: **patrón conocido
adaptado**, **regla de COBRIA**, **técnica de comprobación**, **experimental**), con una frase
que explique cada uno en el catálogo.

### 6. Páginas de «mal olor» (esfuerzo medio, muy práctico)

Una página por síntoma reconocible que lleve al patrón, igual que la sección de smells de
refactoring.guru. Ejemplos tomados del propio contenido de COBRIA:

| Síntoma | Lleva a |
|---|---|
| «Dos pantallas muestran conteos distintos del mismo dato» | Objeto canónico, Proyección de lectura |
| «Al repetir la petición se duplicó el registro» | Procesamiento idempotente |
| «Una consulta devolvió datos de otra reserva» | Repositorio con ámbito |
| «Nadie sabe de dónde salió esta cifra» | Conjunto de datos reproducible, Manifiesto de proyección |

### 7. Comando de prueba por patrón (bajo esfuerzo)

Permitir `node --test --test-name-pattern='objeto-canonico' …` en `patterns-r4` y mostrarlo en
la ficha, para que el lector ejecute solo lo que está leyendo.

### 8. Lecciones: concretar los cuatro campos genéricos (esfuerzo medio)

Vocabulario propio de cada lección, responsabilidad real de cada archivo enlazado, criterio de
rúbrica específico y requisitos previos concretos, como se hizo con la recuperación en C9.

## Orden sugerido

1. Propuestas 1, 4 y 7 juntas: limpieza y orden, sin contenido nuevo.
2. Propuesta 2 en **una ficha piloto** (Objeto canónico) para validar el formato contigo.
3. Si el piloto convence: propuestas 2 y 3 para las 30 fichas.
4. Propuestas 5, 6 y 8.

Cada paso cambia libro y web, así que cerraría en una candidata nueva con su verificación. No
cambia cifras experimentales ni la especificación normativa.

## Límites de este análisis

- Lo hizo un asistente, no lectores reales: «fácil de entender» se confirma con las sesiones
  con lectores (T1), no con este documento.
- Se compararon la estructura y el método de refactoring.guru, no la exactitud de sus
  contenidos. Sus patrones son de diseño orientado a objetos general; los de COBRIA son de
  datos documentales, así que no todo su formato aplica igual.
