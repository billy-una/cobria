# Evaluación formativa del libro y la web

Estado: **propuesta ELW21-P2, sin aprobación humana ni participantes**. Complementa
EP11; no sustituye sus puertas ni cambia la publicación educativa de EP12.

## Qué queremos averiguar

1. ¿Una persona principiante encuentra por dónde empezar y entiende el vocabulario?
2. ¿Puede predecir, modificar y ejecutar un ejemplo sin que el autor le dicte pasos?
3. ¿Relaciona el libro con las lecciones, prácticas y recursos de la web?
4. ¿Distingue un dato autoritativo de una copia y reconoce cuándo necesita autorización?
5. ¿Qué barreras de navegación o lectura aparecen con su dispositivo y tecnología habitual?

No se evalúa la inteligencia de la persona. Se evalúan el material y la interfaz.
No se pretende medir superioridad frente a otro manual ni validar todo COBRIA.

## Material fijado

La identidad exacta está en `identidad.json`: base documental, SHA-256 del PDF del
libro, paquete documental, versión 21 de Sites, commit del alojamiento y carga.
El libro de la sesión es la copia web publicada, no un PDF recién recompilado.
El código procede del commit documental congelado e incluye la aplicación neutral
completa: copiar solo `taller-inicial` rompe sus importaciones posteriores.

La web es un servicio mutable. Antes y después de cada sesión, la coordinación
registra fecha, URL, versión, SHA del manifiesto y del libro. Si cambia la versión
21 o el contenido fijado, se detiene la ronda y se prepara otra identidad: no se
mezclan resultados de versiones distintas. El código y libro del ZIP permanecen
congelados; un arreglo durante una tarea se registra como incidencia y otra ronda.

## Muestra propuesta y alcance

Ronda piloto de conveniencia, propuesta: **6 personas adultas**, todavía no reclutadas:
4 que no hayan construido un programa por sí solas y 2 con experiencia inicial.
Registrar experiencia y familiaridad previa con COBRIA, sin convertirlas en notas.
No se atribuye representatividad ni potencia estadística a ese tamaño.

Proponer además 2 sesiones de accesibilidad con personas que utilicen habitualmente
la tecnología evaluada. Se registran separadamente y no se cuentan dos veces si
una persona participa en ambos recorridos. Una sesión con teclado no acredita
uso de lector de pantalla ni conformidad PDF/UA. Estas dos sesiones no cubren
por sí solas todas las discapacidades, dispositivos o tecnologías de apoyo.

El número, perfiles y criterios deben aprobarse antes de reclutar. No participan
menores en este protocolo. Nadie está obligado a terminar ni a justificar su retiro.
Billy Cordero fue designado para coordinar y custodiar. No enviar invitaciones hasta que
exista su acta de aprobación del plan.

## Diseño y duración

Sesión principal: hasta 75 minutos. Consentimiento y contexto (10), dos bloques de
lectura/navegación (15 cada uno), modificación de código (15), explicación final
(10) y entrevista (10). Ofrecer pausas y detenerse si hay cansancio o incomodidad.
La preparación del equipo se realiza antes y su tiempo se registra aparte.

Asignar tres sesiones al orden libro→web y tres a web→libro antes de comenzar,
balanceando perfiles lo posible. Las tareas de ambos medios no son idénticas;
se describe el efecto de aprendizaje y no se infiere que un medio sea superior.
No repetir al final la misma pregunta enseñada por el moderador como si fuera
aprendizaje independiente. Registrar qué páginas y soluciones vio la persona.

En accesibilidad: hasta 60 minutos, ritmo acordado, dispositivo y configuración
habituales. El moderador no sustituye la tecnología de apoyo por una simulación.

## Procedimiento

1. Aprobar el plan humano y resolver custodia, retiro y consentimiento.
2. Comprobar material y equipo; entregar solo el paquete de participantes.
3. Explicar que puede hablar mientras trabaja y que el moderador no la evalúa.
4. Leer cada tarjeta sin explicar cómo resolverla; iniciar el cronómetro por tarea.
5. Registrar intentos, términos desconocidos, errores, ayuda, pausas y resultados.
6. Al llegar al límite, registrar tarea no terminada; ofrecer continuar fuera de medición.
7. Guardar originales privados y revisar hechos con la persona, sin corregir su relato.
8. Cerrar con entrevista; transcribir después sin cambiar tiempos o resultados.

No se usan cuentas reales, producción, claves ni datos personales en los ejercicios.
No hace falta nube, Firebase ni una base de datos para esta sesión. El equipo debe
tener Node.js 22.13 o posterior y un editor preparados; no se ejecuta `npm install`.
Si falta preparación, se registra una sesión de preparación, no un fallo de aprendizaje.

## Medidas y ayuda

Por tarea: asignada/intento/no intento, inicio y fin, pausas, resultado, pasos,
errores de interpretación, consultas al autor, evidencia y confianza declarada 1–5.
La confianza es autoinforme; no demuestra comprensión ni exactitud.

Ayuda: H0 ninguna; H1 repetir el enunciado; H2 pista general; H3 instrucciones o
solución. Registrar cada intervención y el instante. Solo H0 se cuenta como éxito
sin ayuda. Una ejecución con IA o asistencia se etiqueta y analiza aparte, no se
convierte retrospectivamente en trabajo independiente. No se prohíbe pedir ayuda.

Resultados: terminado sin ayuda, terminado con ayuda, no terminado, abandonado,
o no evaluable por incidente del equipo. Un abandono no se convierte en éxito ni
se borra por conveniencia. Registrar numerador y denominador de cada medida.
No excluir silenciosamente a quien tenga más dificultad.

## Criterios propuestos antes de la ronda

- Cero problemas críticos sin resolver: pérdida de datos de la persona, acceso
  indebido, instrucciones peligrosas o bloqueo completo del recorrido asignado.
- Una dificultad mayor repetida por dos personas exige corrección o justificación
  documentada y retest; no basta corregir un título y declarar comprensión.
- Revisar editorialmente cada tarea con menos de 80 % de finalización H0 entre
  quienes la intentaron. Informar también asignadas, no intentadas y retiradas,
  por perfil y orden; el umbral es una decisión formativa, no una validación científica.
- Examinar errores conceptuales aunque la persona termine la tarea por imitación.
- Retestar las tareas afectadas después de corregir y vincular la nueva versión.

Una ronda puede revelar problemas sin cumplir estos umbrales. No garantiza
usabilidad universal. La aceptación editorial necesita decisión humana razonada;
ninguna suma automática completa EP11.

## Análisis y entrega

Presentar conteos n/N, tiempos por tarea (mediana y rango), ayuda y abandonos;
no mezclar tiempos de instalación con lectura ni perfiles con experiencias distintas.
Conservar observaciones negativas y diferencias entre PDF, lector HTML y web.
Clasificar hallazgos por ubicación, evidencia, severidad, frecuencia, causa propuesta,
corrección, responsable y retest. La causa propuesta se confirma antes de corregir.
No se atribuye causalidad ni se aplican pruebas de significación a esta muestra como
si fuera un experimento controlado. Celdas pequeñas requieren evitar reidentificación.

El informe final debe decir qué capítulos y tareas se revisaron: esta sesión no
es una lectura completa del libro ni una revisión científica del artículo.
La réplica externa, transferencia C2, doble cribado y revisión técnica permanecen
como tareas distintas de EP11. No se cuentan estas sesiones para cerrarlas.
