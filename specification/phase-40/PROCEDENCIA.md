# Procedencia de la fase 40

Los hallazgos H1 a H41 de [`PLAN.md`](../../editorial/ampliacion-bibliografia/PLAN.md)
salen de comparar COBRIA con 28 libros de informática, agrupados en siete áreas. Los
libros se citan como lectura complementaria (decisión D8), no como norma.

| Área | Libros | Contratos y manuales |
|---|---|---|
| Seguridad | Anderson, *Security Engineering*; NIST, *Cybersecurity Framework 2.0*; OWASP, *Web Security Testing Guide* | ENG-029, ENG-031, manuales 56 y 58 |
| Criptografía | Boneh y Shoup, *A Graduate Course in Applied Cryptography*; Van Houtven, *Crypto 101*; Lucena, *Criptografía y Seguridad en Computadores* | ENG-030, manual 57 |
| Redes | Bonaventure, *Computer Networking: Principles, Protocols and Practice*; Dordal, *An Introduction to Computer Networks* | ENG-032, manual 59 |
| Programación y herramientas | Abelson y Sussman, *Structure and Interpretation of Computer Programs*; Haverbeke, *Eloquent JavaScript*; González Duque, *Python para todos*; Chacon y Straub, *Pro Git* | Manual 61, sin contrato |
| Experiencia de usuario | Lorés y otros, *La interacción persona-ordenador*; Keith, *Resilient Web Design*; Chimero, *The Shape of Design* | ENG-033, manual 60 |
| Bases de datos, optimización y decisión | Seguin, *The Little Redis Book* y *The Little MongoDB Book*; Kochenderfer y Wheeler, *Algorithms for Optimization*; Kochenderfer, Wheeler y Wray, *Algorithms for Decision Making*; Boyd y Vandenberghe, *Convex Optimization* | ENG-028, ENG-036, manuales 55 y 64 |
| Aprendizaje automático y lenguaje | James y otros, *An Introduction to Statistical Learning with Applications in Python*; Deisenroth, Faisal y Ong, *Mathematics for Machine Learning*; Prince, *Understanding Deep Learning*; Zhang y otros, *Dive into Deep Learning*; Jurafsky y Martin, *Speech and Language Processing* | ENG-034, ENG-035, enmiendas H24 a ENG-023 y ENG-026, manuales 62 y 63 |

Los libros están en `referencias.bib` como lectura complementaria, salvo el de Lucena y
*Python para todos*: la consulta de enlaces del 22 de diciembre de 2026 no encontró una
página del autor que respondiera, y no se citan sin una fuente verificable.

El tema K (H25) dejó secciones sin contrato ni taller en los manuales 49, 55, 56, 58, 59,
60 y 62.

## Cómo se neutralizó

- Los libros son fuentes de temas. No se copiaron párrafos, ejemplos, código, ejercicios,
  conjuntos de datos ni figuras.
- Los módulos de taller se escribieron desde cero en JavaScript, sin paquetes externos ni
  red; la criptografía usa solo `node:crypto`. Los datos son sintéticos y del
  dominio de la reserva natural.
- Cada cifra de los contratos sale de ejecutar las pruebas del taller. Los precios de
  modelos de lenguaje y los costos de las políticas son supuestos didácticos, marcados como
  tales.
- Los defectos de código que la lectura llevó a revisar se confirmaron leyendo el archivo
  de COBRIA antes de corregirlos.

## Límite de inferencia

Ningún libro de más de 600 páginas se leyó palabra por palabra; el plan declara qué se leyó
a fondo y qué solo por encabezados. El libro de Lucena es una versión preliminar con
tamaños de clave obsoletos, *Python para todos* usa Python 2 y al texto extraído de *La
interacción persona-ordenador* le faltan los capítulos 10 y 12. Que estos libros traten un
tema no prueba que el contrato de COBRIA sea suficiente. Quedan pendientes las sesiones con
personas reales, las pruebas sobre motores y proveedores reales y la revisión de seguridad
externa.
