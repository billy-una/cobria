# Plan de ampliación: medir, experimentar y predecir con datos del negocio

**Estado:** aceptado el 22 de diciembre de 2026: Billy aceptó las decisiones D1 a D8 tal como se proponen. Olas 0 a 7 cerradas en local (falta republicar): fase 39 implementada en local sin validación operativa, con los cinco contratos implementados en local y llevados a libro y sitio y el manual 54 sin contrato (D5). La ola 9 de la fase 40 enmendó ENG-023 (censura) y ENG-026 (calibración, contrafactual y explicación local). Se alterna con las olas P0 de la fase 40 (D3 de ese plan).
**Fecha:** 17 de diciembre de 2026.
**Pidió el plan:** Billy, con tres libros de ciencia de datos como material de análisis.
**Alcance:** COBRIA Engineering y material pedagógico. No modifica COBRIA Core 1.0 ni la
política de analítica e IA de `specification/analytics-ai/`, que se respeta y se cita.

Este plan sigue el método de roadmap de ENG-014 (manual 40).

## 1. Diagnóstico

### Material analizado

| Libro | Qué se usó | Estado del archivo |
|---|---|---|
| Joel Grus, *Ciencia de datos desde cero* (2.ª ed. en español) | Índice y capítulos 5 a 17 y 26: estadística, probabilidad, inferencia, preparación de datos, aprendizaje automático con algoritmos escritos desde cero, y ética de los datos | PDF con texto, 478 páginas |
| Aurélien Géron, *Aprende Machine Learning con Scikit-Learn, Keras y TensorFlow* (3.ª ed.) | Parte I (capítulos 1 a 9): proyecto de punta a punta, clasificación, entrenamiento, validación y ajuste. La parte II (redes profundas) se revisó solo por su índice | PDF de 1160 páginas con traducción automática; solo se tomó la estructura de temas, nunca su redacción |
| Peter Bruce, Andrew Bruce y Peter Gedeck, *Estadística práctica para ciencia de datos con R y Python* (2.ª ed.) | Capítulos 1 a 4: análisis exploratorio, distribuciones y muestreo, experimentos y pruebas de significación, regresión y pronóstico | Escaneo de 180 páginas, sin texto; termina a mitad del capítulo 4, antes de interacciones, variables de confusión y diagnósticos |

Los libros son fuentes de temas, no de texto ni de código. COBRIA no copia sus párrafos,
ejemplos, conjuntos de datos ni figuras. Los talleres se escriben desde cero con datos
sintéticos de la reserva natural.

### Qué se buscó en COBRIA

Cada tema de los libros se buscó en `manuales/`, `specification/`, `partes/`,
`human-study/`, `preregistration/`, el currículo y `replication/examples/` el 17 de
diciembre de 2026. La búsqueda es por palabras clave. Un conteo bajo señala una brecha
probable; se confirmó leyendo el material que aparecía.

### Lo que COBRIA ya cubre

| Tema | Dónde |
|---|---|
| Conjuntos de datos con propósito, ámbito, tiempo válido y conocido, semilla y huella | `specification/analytics-ai/policy.json`, manual 19 |
| Fuga temporal y fuga entre entidades al partir los datos | manual 32, parte IV del libro |
| Registro de modelos con versión, evaluación, umbrales, responsable y retiro | manual 19, parte IV |
| Precisión y recuperación con denominador cero como `null` | manual 32 |
| Deriva: una alerta no reentrena sola | manual 19 |
| Rigor estadístico de la evaluación propia de COBRIA: preregistro, kappa, Holm, bootstrap | `preregistration/`, `human-study/`, manual 14, partes R8 y VII |
| Percentiles de latencia y presupuestos de rendimiento | manuales 17, 31 y 36 |

COBRIA gobierna bien qué datos puede tocar un modelo. Lo que no enseña al programador es
cómo **medir** el negocio, **comparar** dos versiones de un producto ni **decidir** si un
modelo sirve. El rigor estadístico existe, pero solo para evaluar a COBRIA misma.

### Hallazgos

| Id | Prioridad | Hallazgo | Evidencia |
|---|---|---|---|
| H1 | P0 | Métricas del negocio sin método: no se enseña cuándo el promedio engaña (montos y duraciones con cola larga), la mediana y los percentiles para el negocio, valores atípicos, ni que un dato faltante no es cero. | Atípico: 1. Cola larga: 0. Mediana y percentiles aparecen solo en rendimiento y en la evaluación propia. Fuente: Bruce, cap. 1; Grus, caps. 5 y 10. |
| H2 | P0 | Cifras sin incertidumbre: una métrica sacada de una muestra se presenta sin intervalo ni tamaño. Faltan el error estándar, el intervalo por bootstrap, el sesgo de selección y la regresión a la media. | Intervalo de confianza: 0. Sesgo de selección: 0. Regresión a la media: 0. Fuente: Bruce, cap. 2; Grus, caps. 6 y 7. |
| H3 | P0 | Experimentos de producto sin contrato: no se enseña la prueba A/B con grupo de control, la asignación estable por unidad, la hipótesis y el tamaño de muestra decididos antes, la prueba de permutación, el riesgo de mirar antes de tiempo ni las comparaciones múltiples. | Grupo de control: 0. Permutación: 0. Regla de parada: 0. A/B aparece solo como referencia. Fuente: Bruce, cap. 3; Grus, cap. 7. |
| H4 | P1 | Pronóstico de demanda ausente: cuántos visitantes llegarán, contra qué línea base ingenua compararse, validar en el tiempo y no al azar, intervalo de pronóstico y no extrapolar. | Pronóstico: 0. Regresión lineal: 0. Poisson: 0. Fuente: Bruce, caps. 2 y 4; Grus, caps. 14 y 15. |
| H5 | P1 | Modelo predictivo de punta a punta sin práctica: COBRIA gobierna el registro y la fuga, pero no enseña empezar por una regla simple, apartar la prueba y usarla una vez, validación cruzada, sobreajuste, ni elegir el umbral por el costo de cada error. | Validación cruzada: 0. Sobreajuste: 0. Umbral por costo: 2 menciones de paso. Fuente: Géron, caps. 1 a 3; Grus, caps. 11 y 16. |
| H6 | P1 | Un modelo en operación sin vigilancia práctica: la política exige revisar deriva, pero ningún taller compara las entradas de producción con las del entrenamiento ni mide el error real cuando llega la verdad. | Deriva: 5 menciones, ninguna ejecutable. Fuente: Géron, cap. 2 (lanzar, vigilar y mantener). |
| H7 | P1 | Preparar datos no se practica: valores faltantes, escalas distintas, categorías como variables, y que todo se ajusta solo con la partición de entrenamiento. | Valores faltantes: 8 menciones, sin práctica. Variables ficticias: 0. Fuente: Géron, cap. 2; Grus, cap. 10; Bruce, cap. 4. |
| H8 | P2 | Algoritmos sin abrir la caja: el lector junior nunca escribe una regresión, unos vecinos más cercanos, un Bayes ingenuo ni un k-medias, así que no sabe qué hace una biblioteca por dentro. | Regresión lineal, vecinos, Bayes, árbol y k-medias: 0. Fuente: Grus, caps. 8 y 12 a 20. |
| H9 | P2 | Equidad por grupos sin método: la política pide calidad por grupos, pero no se enseña a medir error por grupo ni a detectar que un modelo funciona peor para unos. | Equidad o por grupos: 4 menciones. Fuente: Grus, cap. 26. |

## 2. Temas nuevos

| Tema | Contrato | Manual | Cubre |
|---|---|---|---|
| A. Medir el negocio con honestidad | ENG-023 | `manuales/49-medir-el-negocio.md` | H1, H2 |
| B. Experimentos de producto | ENG-024 | `manuales/50-experimentos-de-producto.md` | H3 |
| C. Pronóstico de demanda | ENG-025 | `manuales/51-pronosticar-la-demanda.md` | H4 |
| D. Un modelo predictivo que sirve | ENG-026 | `manuales/52-modelo-predictivo-de-punta-a-punta.md` | H5, H7, H9 |
| E. Vigilar un modelo en operación | ENG-027 | `manuales/53-vigilar-un-modelo.md` | H6 |
| F. Algoritmos desde cero | Sin contrato (D5) | `manuales/54-algoritmos-desde-cero.md` | H8 |

### Contratos propuestos

- **ENG-023 Métricas del negocio.** Toda métrica publicada **DEBE** declarar unidad,
  población, período, tamaño y cómo trata faltantes y atípicos. Un dato faltante no se
  cuenta como cero. Una métrica de cola larga se publica con mediana y percentiles, no solo
  con el promedio. Una cifra sacada de una muestra **DEBE** llevar su intervalo, y un cambio
  entre períodos no se anuncia si el intervalo lo explica.
- **ENG-024 Experimentos.** Un experimento **DEBE** registrarse antes de empezar con
  hipótesis, métrica principal, métricas de protección, unidad de asignación, efecto mínimo
  de interés, tamaño de muestra por potencia, duración y regla de parada. La asignación es
  determinista y estable por unidad, y la exposición se registra. El análisis sigue lo
  registrado: no se detiene antes por mirar, corrige comparaciones múltiples y revisa que
  los grupos tengan el tamaño esperado.
- **ENG-025 Pronóstico.** Un pronóstico **DEBE** compararse con una línea base ingenua,
  validarse con cortes en el tiempo, publicar su intervalo y negarse a extrapolar fuera del
  rango observado. El error real se registra cuando llega el dato.
- **ENG-026 Modelo predictivo.** Antes de entrenar **DEBE** existir una regla simple como
  línea base y una partición de prueba apartada, que se usa una sola vez. La preparación de
  datos se ajusta solo con entrenamiento. El modelo se elige con validación cruzada y se
  adopta solo si supera la línea base. El umbral se elige con el costo declarado de cada
  error, y la calidad se publica también por grupo. Esto se suma a `analytics-ai/policy.json`.
- **ENG-027 Vigilancia de un modelo.** Un modelo en operación **DEBE** comparar sus entradas
  con las del entrenamiento, medir su error cuando llega la verdad y tener umbrales de
  alerta. Una alerta abre una revisión humana: no reentrena ni cambia el modelo sola.
  Siempre existe la vuelta a la línea base.

## 3. Productos

| Producto | Ubicación | Nota |
|---|---|---|
| Fase nueva | `specification/phase-39/` con README, `requirements.json`, `status.json` y ENG-023 a ENG-027 | Las fases 19, 37 y 38 no cambian |
| Manuales | `manuales/49-` a `manuales/54-` | Formato de los manuales 41 a 44 |
| Taller | `replication/examples/datos-c12/` | JavaScript sin paquetes externos (D3); datos sintéticos con semilla |
| Validador | `replication/scripts/validate-phase39.py` y `make verificar-fase-39` dentro de `make verificar` | |
| Referencias | `referencias.bib` y procedencia de la fase | Los tres libros como lectura complementaria (D8) |
| Libro, sitio, currículo y prácticas | Según D6 | Se generan desde las fuentes, nunca a mano |

### Taller `datos-c12`

Datos sintéticos de la reserva natural (D4): visitas guiadas, ventas de la tienda y
cancelaciones, generados con semilla fija. Cada módulo trae un caso aceptado y uno adverso.

| Módulo | Qué demuestra | Límite declarado |
|---|---|---|
| `azar.mjs` | Generador con semilla: la misma semilla da los mismos datos | No es criptográfico |
| `describir.mjs` | Media, mediana, percentiles, desviación absoluta mediana, atípicos y faltantes que no son cero | Datos sintéticos |
| `incertidumbre.mjs` | Error estándar e intervalo por bootstrap; un cambio que el intervalo explica no se anuncia | Supone observaciones independientes |
| `experimento.mjs` | Registro previo, asignación estable por hash, prueba de permutación, potencia, revisión de tamaños y corrección de Holm | No sustituye a un estadístico en decisiones de alto impacto |
| `pronostico.mjs` | Línea base ingenua y estacional, regresión lineal con validación en el tiempo, intervalo y negativa a extrapolar | Series cortas y sintéticas |
| `modelo.mjs` | Regla simple, partición apartada, preparación ajustada en entrenamiento, validación cruzada, umbral por costo y métricas por grupo | Regresión logística escrita a mano; no compite con bibliotecas |
| `vigilancia.mjs` | Comparación de distribuciones de entrada, error real cuando llega la verdad y alerta que no reentrena | Sin datos de producción |
| `desde-cero/` | Regresión, vecinos más cercanos, Bayes ingenuo y k-medias en pocas líneas, con pruebas | Didácticos, sin optimizar |

## 4. Decisiones de Billy

Billy aceptó las ocho propuestas el 22 de diciembre de 2026. Puede cambiar cualquiera antes de la ola que la usa.

| Id | Decisión | Propuesta | Usada en |
|---|---|---|---|
| D1 | Número de fase | Fase 39 nueva; la fase 38 no se amplía | Ola 0 |
| D2 | Orden frente a la fase 38 | Terminar antes las olas 5 a 8 de la fase 38 y empezar después esta fase | Todas |
| D3 | Lenguaje del taller | JavaScript sin paquetes, como los demás talleres. Python con bibliotecas sería más cercano a los libros, pero rompe la regla de cero dependencias | Ola 1 |
| D4 | Dominio del ejemplo | Visitas guiadas, tienda y cancelaciones de la reserva natural, con datos sintéticos | Ola 1 |
| D5 | ¿Los algoritmos desde cero llevan contrato? | No: son material de aprendizaje, no una propiedad del sistema | Ola 5 |
| D6 | Lugar en libro y sitio | Casos nuevos dentro del área de analítica e IA; se conservan las 17 áreas | Ola 6 |
| D7 | Redes profundas, visión, lenguaje y aprendizaje por refuerzo (parte II de Géron) | Fuera de alcance: requieren bibliotecas y hardware, y la gobernanza de modelos de lenguaje ya está en la parte IV | Todas |
| D8 | Citar los libros | Sí, en `referencias.bib` como lectura complementaria, sin copiar texto, ejemplos ni figuras | Ola 6 |

## 5. Olas

| Ola | Prioridad | Contenido | Puerta | Reversión |
|---|---|---|---|---|
| 0 | P0 | Decisiones D1 a D8 y esqueleto de la fase 39 con `status.json` en `proposal` | `make verificar`; ningún producto existente cambia | Revertir el commit |
| 1 | P0 | Tema A (H1, H2): ENG-023, manual 49, módulos `azar`, `describir` e `incertidumbre`. Cerrada | Un promedio de cola larga sin mediana se rechaza; un faltante no suma cero; un cambio dentro del intervalo no se anuncia | Revertir el lote |
| 2 | P0 | Tema B (H3): ENG-024, manual 50, módulo `experimento`. Cerrada | Un experimento sin registro previo no se analiza; la misma unidad cae siempre en el mismo grupo; un desbalance de tamaños se detecta | Revertir el lote |
| 3 | P1 | Tema C (H4): ENG-025, manual 51, módulo `pronostico`. Cerrada | Un modelo que no supera la línea base ingenua se rechaza; pedir fuera del rango falla | Revertir el lote |
| 4 | P1 | Temas D y E (H5, H6, H7, H9): ENG-026 y ENG-027, manuales 52 y 53, módulos `modelo` y `vigilancia`. Cerrada | Usar la partición de prueba dos veces falla; el umbral cambia cuando cambian los costos; la deriva alerta sin reentrenar | Revertir el lote |
| 5 | P2 | Tema F (H8): manual 54 y `desde-cero/`. Cerrada; incluye también el árbol de decisión | Cada algoritmo pasa sus pruebas con datos conocidos | Revertir el lote |
| 6 | P1 | Libro y sitio según D6, currículo, prácticas, referencias (D8) y validador de la fase 39. Cerrada: prácticas OP27-OP32 en el área de IA, procedencia por libro, validador ampliado y los tres libros en `referencias.bib`, junto con los de la fase 40 | `make verificar`; regeneración sin diferencias manuales | Regenerar desde el commit anterior |
| 7 | P1 | Cierre: estado honesto de la fase y republicación sin etiqueta nueva. Cerrada en local el 22 de diciembre de 2026: fase implementada en local sin validación operativa; la republicación espera la aprobación de Billy | Árbol público idéntico; Actions deshabilitado | Republicar el árbol anterior en un commit nuevo, sin forzar |

Cada lote termina con `make verificar`, un commit sin coautoría y la lista de lo que queda
sin demostrar.

### Calendario

No hay fechas comprometidas. Según D2, la ola 0 empieza cuando cierre la fase 38. Las olas
1 a 5 dependen solo de la ola 0; la ola 4 usa los módulos de la ola 1. La ola 6 necesita
las olas 1 a 5, y la ola 7 cierra. Cada ola se aprueba antes de empezar la siguiente.

### Definición de terminado

- Los cinco contratos tienen aceptación, prueba, responsable, costo y criterio de retiro.
- Cada manual tiene un recorrido ejecutable, un caso adverso, un ejercicio y su solución.
- El taller pasa sus pruebas sin red ni paquetes externos, y sus datos se regeneran con la
  misma semilla.
- Libro, sitio y manuales comparten fuente y se regeneran con su comando declarado.
- Ningún texto copia párrafos, ejemplos ni figuras de los tres libros, ni nombra los
  sistemas estudiados.
- Lo no demostrado queda escrito: experimentos con usuarios reales, pronósticos con datos
  reales, modelos en producción y revisión de un estadístico externo.

## 6. Riesgos

| Riesgo | Mitigación |
|---|---|
| Copiar contenido protegido de los libros | Se usan como fuente de temas; texto, código y datos se escriben desde cero; revisión antes de cada commit |
| Que el lector tome los talleres como estadística lista para decisiones de alto impacto | Cada módulo declara su límite y el manual indica cuándo pedir revisión de un estadístico |
| Que la estadística escrita a mano tenga errores | Pruebas contra valores conocidos calculados a mano y propiedades (semilla, simetría, casos límite) |
| Duplicar o contradecir la política de analítica e IA | ENG-026 y ENG-027 la citan y solo añaden obligaciones; un conflicto se resuelve a favor de la política vigente |
| Alargar el trabajo con dos fases abiertas | D2 termina primero la fase 38; las olas se aprueban una por una |

## 7. Qué no hace este plan

- No enseña redes profundas, visión, modelos generativos ni aprendizaje por refuerzo (D7).
- No modifica `specification/COBRIA-CORE-1.0.md`, `specification/analytics-ai/`,
  `replication/results/` ni las evidencias selladas.
- No usa datos reales de personas ni conecta servicios externos.
- No despliega el sitio, no crea etiquetas y no consulta ni ejecuta GitHub Actions.
