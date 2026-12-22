# Arquitectura pedagógica de COBRIA

**Estado:** fuente editorial de la candidata pública; no normativa  
**Fuente estructurada construida:** `editorial/curriculum.json`  
**Fuentes editables:** `editorial/pedagogy.json`, `editorial/pedagogy-extension.json`, `editorial/labs.json` y `editorial/engineering-practices.json`  
**Trazabilidad:** `editorial/content-map.json`

## Separación de productos

| Producto | Pregunta que responde | Autoridad |
|---|---|---|
| Documento maestro | ¿Cómo se desarrolló y evaluó la investigación? | Desarrollo metodológico |
| Artículo científico | ¿Cuál es la contribución concreta y qué evidencia la sostiene? | Síntesis científica |
| Especificación Core | ¿Qué debe cumplir una implementación C1, C2 o C3? | Normativa |
| Libro | ¿Cómo aprende y aplica una persona cada decisión? | Pedagógica |
| Sitio | ¿Cómo navega, practica y consulta el mismo contenido? | Pedagógica e interactiva |

El libro y el sitio comparten una ruta de diecisiete partes, 85 lecciones y 30
laboratorios auténticos. El artículo describe esa
ruta únicamente como artefacto de transferencia; no la presenta como prueba de eficacia
educativa. El maestro y la especificación no se copian completos dentro de cada lección:
se traducen según la necesidad del lector y se enlazan cuando una precisión normativa o
metodológica resulta necesaria.

Cuarenta y dos prácticas OP01-OP42 conectan los módulos con organización, diccionario,
catálogos, consultas, cachés, listeners, offline, UX, Functions, cobertura, telemetría,
entrega; desde la fase 37, capacidad, partición, alcance mundial, seguridad web,
rendimiento del cliente y roadmap, y desde la fase 38, dinero y pagos, migración en
producción, proveedores externos, trabajo en segundo plano, salida a producción, avisos,
costo por cliente y trabajo en equipo con git; desde la fase 39, métricas, experimentos,
pronósticos y modelos predictivos vigilados, y desde la fase 40, escrituras simultáneas,
identidad, criptografía aplicada, abuso, caché HTTP, pruebas con personas, búsqueda
evaluada, modelos de lenguaje con presupuesto y decisiones con simulación.
Son profundización transversal y no incrementan el número de lecciones ni laboratorios
de la ruta. Se publican íntegramente en el libro y `/construir`, con vínculos desde los
módulos y el buscador. Cinco mecanismos de OP01-OP12 tienen código y pruebas en
`replication/examples/operacion-documental/`; OP13-OP17 se ejecutan en
`replication/examples/escala-c10/` y OP18 en `replication/scripts/validar-roadmap.mjs`;
OP19-OP25 se ejecutan en `replication/examples/negocio-c11/`; OP27-OP31 en
`replication/examples/datos-c12/`, y OP33-OP42 en los módulos de `negocio-c11`,
`escala-c10`, `api-ux-c5`, `analitica-c7` y `decisiones-c13` que citan sus contratos.
OP26, OP32 y OP39 son prácticas sin contrato (decisiones D2 de la fase 38 y D5 de las
fases 39 y 40) y los otros fragmentos son contratos orientativos.

Tres casos guiados de dominio del libro (decisión D7 de la fase 38) aplican esas prácticas
a un punto de venta, a un servicio multimedia y a reservas con cupo. Viven en
`editorial/casos-dominio.json`, no llevan contrato y separan lo que el taller
`negocio-c11` ejecuta de lo que queda como contrato orientativo.

## Modelo de una lección

1. **Situación:** problema reconocible antes de introducir vocabulario técnico.
2. **En palabras sencillas:** una sola idea principal.
3. **Paso a paso:** acciones breves y ordenadas.
4. **Ejemplo realista:** caso neutral de observaciones de biodiversidad.
5. **Error frecuente:** atajo plausible y su consecuencia.
6. **Código o contrato mínimo:** fragmento legible, no pseudocomplejidad ornamental.
7. **Evidencia:** forma observable de comprobar el resultado.

## Reglas editoriales

- El lector no necesita formación previa en arquitectura.
- Todo término se explica antes de utilizarse como requisito.
- Una lección introduce una decisión principal y termina con una entrega revisable.
- Los ejemplos son NoSQL documentales, neutrales y sin nombres de los proyectos de origen.
- No se atribuye a COBRIA la invención aislada de mecanismos conocidos.
- La seguridad, la accesibilidad, la privacidad y la operación forman parte del recorrido,
  no anexos opcionales.
- Una prueba local no se describe como validación universal o humana.
- La web debe reflejar el mismo orden, títulos, ejemplos y resultados del libro.

## Criterio de completitud

Los requisitos siguientes son de completitud estructural. No acreditan profundidad,
ejecución de cada ejercicio ni comprensión del lector. La evaluación de cierre vigente
se rige por `archivo/registros/ROADMAP-CIERRE-C0-C15.md` y la línea base `editorial/c0/coverage.json`.
Los campos de evidencia de las lecciones expresan qué comprobar, no que esa
comprobación ya se haya ejecutado.

Una parte está completa cuando posee propósito, resultados de aprendizaje, proyecto,
entrega, al menos cinco lecciones con el modelo anterior, un punto de control, fuentes,
vínculo navegable para cada lección y representación equivalente en el libro. El
recorrido completo contiene exactamente 30 laboratorios con procedimiento, resultado
esperado, solución comprobable y comando. La construcción debe detectar rutas faltantes,
contenido en inglés no justificado y diferencias entre la cantidad declarada y la real.

## Flujo de publicación

1. Se editan las cuatro fuentes humanas del currículo.
2. `node editorial/build-curriculum.mjs` valida y genera currículo y trazabilidad.
3. El libro y el sitio importan `curriculum.json`; ninguno mantiene una segunda lista.
4. Las fases de investigación permanecen en el anexo técnico, no en la ruta del lector.
5. Las cifras experimentales se leen de resultados verificables, nunca del currículo.
