# Hoja de decisión para Billy

Reúne en un solo lugar lo que solo una persona puede decidir antes de invitar a alguien. Es una
plantilla: aquí no hay aprobaciones. **Copie esta hoja fuera de Git, complétela y fírmela allí.**
No escriba en el repositorio canales de contacto, nombres de participantes ni ubicaciones.

## Parte A. Antes de invitar a cualquier persona

| # | Decisión | Propuesta | Su decisión |
|---|---|---|---|
| 1 | Canal privado para dudas y retiro | Un medio que usted ya use y revise a diario | |
| 2 | Privacidad | Revisar qué exige la ley costarricense de protección de datos y anotar la conclusión | |
| 3 | Revisión ética o institucional | Preguntar a la instancia que corresponda si aplica; guardar la respuesta o la razón | |
| 4 | Eliminación de notas | 90 días después de cada sesión | |
| 5 | Lugar cifrado fuera de Git | Crear el volumen y probar que puede recuperar un archivo | |
| 6 | Texto del consentimiento | Usar la redacción de [BORRADOR-RC13.md](../evaluacion-libro-web/BORRADOR-RC13.md#consentimiento) | |
| 7 | Compensación | Ninguna; si decide ofrecerla, debe decirse en el consentimiento | |

Los puntos 2 y 3 no los puede resolver este repositorio ni un asistente de IA.

## Parte B. Cuántas personas y con qué criterio

Son propuestas para copiar a `plan.json`. Puede aprobar solo algunas tareas: las demás siguen pendientes.

| Tarea | Personas | Criterio de aceptación propuesto | ¿Aprueba? |
|---|---|---|---|
| revision-editorial | 6 sesiones (4 sin experiencia, 2 iniciando) y 1 lectura completa | Ningún hallazgo crítico abierto; cada dificultad repetida por dos personas, corregida o justificada | |
| accesibilidad | 2 | Ninguna barrera impide leer una lección o copiar código, o queda corregida y vuelta a probar | |
| revision-tecnica | 2 | Cada hallazgo crítico o mayor tiene respuesta escrita y evidencia | |
| replica-externa | 1 | Nivel 1 completo en otra computadora; las diferencias quedan explicadas | |
| doble-cribado | 2 | Las 72 referencias decididas por ambas y los desacuerdos resueltos por escrito | |
| transferencia-c2 | 6 en 3 equipos | Cada equipo entrega su conteo de pruebas y sus dudas; los defectos de la especificación quedan respondidos | |

En `plan.json`, `revision-editorial` lleva un único número: 7 si aprueba las dos modalidades.

## Parte C. Orden sugerido

1. **Una sola sesión** con una persona principiante, con [su guion](SESION-PRINCIPIANTE.md).
   Sirve para probar el método. Decida antes si contará en la muestra.
2. Corregir lo que aparezca. Si cambia el material, se prepara una ronda nueva.
3. Invitar a la vez a revisión técnica, réplica y cribado: no dependen de las sesiones.
4. Completar las sesiones restantes y accesibilidad.
5. Dejar transferencia para el final: es la más larga y necesita seis personas.

## Parte D. Aprobación

- Ronda: `EP11-620ab62-20270101`
- Tareas aprobadas:
- Fecha, hora y zona horaria:
- Código de quien coordina:
- SHA-256 de esta hoja ya completada, guardada en privado:

Con la hoja lista, complete `plan-plantilla.json` como `plan.json` en la carpeta privada, según la
[guía de coordinación](GUIA-COORDINACION.md). Aprobar el plan no autoriza publicar la versión estable.
