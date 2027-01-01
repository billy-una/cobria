# Sesiones con lectores sobre rc8 — borrador para decisión

> **Sustituido el 1 de enero de 2027** por [BORRADOR-RC13.md](BORRADOR-RC13.md). Se conserva como antecedente.

**Estado:** borrador del 5 de diciembre de 2026, sin aprobar. No hay participantes, sesiones ni
resultados. Nada de este archivo sustituye el acta privada ni rellena `aprobacion-plan-plantilla.json`.

## Decisión registrada

**D1 (Billy, 5 de diciembre de 2026, en la conversación de trabajo):** las sesiones prueban el
material de `ecosistema-1.0.0-rc8` (`12e66b2`), no el de la v21. Es una preferencia de trabajo;
falta llevarla al acta. ELW21-P2 se conserva como histórico y el paquete nuevo (ELW21-P3) solo
se genera con orden expresa.

## Dos condiciones que trae D1

1. **La web de rc8 no está publicada.** La versión pública sigue siendo la 21. Las sesiones
   necesitan una versión fija y comprobable de la web. Opciones:
   - publicar antes la v22 preparada para rc8 (P2: autorización de Billy y herramienta de Sites);
   - o servir a cada participante una copia local de rc8, identificada por su huella. Esto
     exige preparar el equipo de la sesión y cambia la tarea W2 (descargas desde la web pública).
2. **Las tareas actuales no prueban lo nuevo.** L1, L2, W1, W2 y P1 se escribieron para la v21:
   no pasan por las fichas «antes y después», los síntomas ni las lecciones con término y
   criterio propios. Además, los números de página del libro cambiaron (502 páginas).

## Propuesta de tareas nuevas (para revisar)

Se añaden sin quitar las existentes, para comparar con lo previsto. Cada una dura 5 minutos.

- **W3. Del síntoma al patrón.** «En tu sistema, al reintentar un envío se duplicó un registro.
  Busca en la web qué patrón te ayudaría. Explica con tus palabras qué cambia entre el código
  "antes" y el "después".» Se observa si llega por `/sintomas`, por el buscador o no llega.
- **L3. Leer un diagrama.** «En el libro, busca la página "Antes y después" de Dato fechado.
  Sigue los números del diagrama y explica qué pasa con una lectura que dice haberse conocido
  antes de ocurrir.»
- **P2. Comprobar un solo patrón.** «Ejecuta la prueba de un patrón con el comando de su ficha y
  di cuántas pruebas pasaron.» Requiere Node.js y una copia del repositorio en el equipo.

Antes de usarlas hay que comprobar los títulos y comandos contra el material fijado y ajustar la
duración total, que hoy suma 75 minutos.

## Propuestas para los puntos pendientes

| # | Punto | Propuesta | Quién decide |
|---|---|---|---|
| 1 | Canal privado | No se propone ninguno: debe ser un medio real de Billy, sin publicarlo en Git. | Billy |
| 2 | Revisión de privacidad | Revisar la ley de protección de datos aplicable en Costa Rica y anotar la conclusión en el acta. | Billy o quien corresponda |
| 3 | Revisión institucional o ética | Determinar si aplica y por qué; si no aplica, dejar la razón escrita. | Billy, con la instancia que corresponda |
| 4 | Fecha de eliminación | Regla: fecha de la sesión más 90 días; se anota en el registro privado al cerrar cada sesión. | Billy |
| 5 | Aprobación del protocolo | Acta con fecha, zona horaria y huella del protocolo y de las tarjetas fijadas. | Billy |
| 6 | Ubicación cifrada | Crear el volumen fuera de Git y probar una restauración con fecha. | Billy |
| 7 | Tamaño del piloto | Mantener lo propuesto: 6 sesiones principales (4 sin experiencia, 2 con experiencia inicial; 3 por cada orden) y 2 de accesibilidad. | Billy |
| 8 | Texto del consentimiento | Ver la redacción propuesta abajo. | Billy |

### Punto 8: redacción propuesta

El borrador actual dice a la vez «no es una revisión independiente» y «Carácter: evaluación
independiente». Se propone sustituir la línea de carácter por:

> - Carácter: estudio que organiza el autor por su cuenta, sin aval de una institución ni de un
>   comité de ética. Requisitos revisados: ______

y mantener la frase «La sesión la coordina y modera Billy Cordero, autor de COBRIA: no es una
revisión independiente». Así queda claro que «independiente» no se refiere a la revisión.

## Qué falta, en orden

1. Que Billy decida la condición 1 (publicar la v22 o usar una copia local).
2. Que Billy revise las tareas W3, L3 y P2 y decida cuáles entran.
3. Que Billy resuelva los puntos 1–8 y los lleve al acta privada.
4. Con orden expresa, preparar ELW21-P3 según `PENDIENTES-Y-SIGUIENTE-PAQUETE.md`.
