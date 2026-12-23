# Procedencia de la fase 39

Los hallazgos de [`PLAN.md`](../../editorial/ampliacion-datos/PLAN.md) salen de comparar
COBRIA con tres libros de ciencia de datos y estadística. Los libros se citan como
lectura complementaria (decisión D8) en `referencias.bib`, no como norma.

| Libro | Qué se tomó | Contratos |
|---|---|---|
| Joel Grus, *Ciencia de datos desde cero* (2.ª ed. en español) | Temas de estadística, probabilidad, inferencia, preparación de datos y algoritmos escritos desde cero | ENG-023, ENG-024, manual 54 |
| Aurélien Géron, *Aprende Machine Learning con Scikit-Learn, Keras y TensorFlow* (3.ª ed.) | La secuencia de un proyecto de punta a punta: partición, validación cruzada, umbral y métricas | ENG-026, ENG-027 |
| Peter Bruce, Andrew Bruce y Peter Gedeck, *Estadística práctica para ciencia de datos con R y Python* (2.ª ed.) | Análisis exploratorio, muestreo, experimentos y pruebas, regresión y pronóstico | ENG-023, ENG-024, ENG-025 |

## Cómo se neutralizó

- Los libros son fuentes de temas. No se copiaron párrafos, ejemplos, código, conjuntos de
  datos ni figuras.
- El taller `datos-c12` está escrito desde cero, en JavaScript sin paquetes externos, con
  datos sintéticos de la reserva natural y semilla fija (decisiones D3 y D4).
- Cada cifra de los contratos sale de ejecutar las pruebas del taller, no de los libros.
- La fase 40 (H24) añadió censura, calibración, prueba contrafactual y explicación local a
  ENG-023 y ENG-026, desde otros libros que declara su propia procedencia.

## Límite de inferencia

Que tres libros traten estos temas no prueba que los contratos sean suficientes para una
decisión real. El de Bruce, Bruce y Gedeck es un escaneo parcial que termina en el capítulo
4, y del libro de Géron solo se usó la estructura de la parte I. Los contratos se sostienen
por su formulación y sus pruebas locales; la validación con datos reales queda pendiente.
