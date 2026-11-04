# Guía para la coordinación

Preparación solamente. No hay sesiones, consentimientos ni decisiones aceptadas.
Billy Cordero fue designado para coordinar y custodiar; debe aprobar el plan por acta antes
de reclutar. Como preferencia registrada, modera el propio autor: se declara en el
consentimiento y en el informe, y no se llama revisión independiente. Una persona externa
reduciría ese sesgo.

## Antes de cualquier sesión

- Completar `aprobacion-plan-plantilla.json` y conservar el acta original privada.
  La plantilla no es el plan aprobado de EP11 ni un consentimiento firmado.
- Propuesta de conservación: originales seudonimizados hasta 90 días desde la sesión, en
  un volumen cifrado local con copia cifrada aparte; contacto y consentimiento en un
  contenedor separado. Billy confirma o modifica esos plazos antes de informar al participante.
- Propuesta de retiro: solicitarlo por el canal privado comunicado con el código
  de sesión hasta 30 días después de la sesión y antes de anonimización irreversible.
  Explicar qué puede borrarse, las excepciones aplicables y cuándo ya no será posible
  vincular datos a la persona. No prometer borrar copias públicas imposibles de recuperar.
- Resolver requisitos institucionales o éticos aplicables con el responsable humano;
  no presuponer aval de una universidad ni afirmar aprobación de un comité inexistente.
- Usar solo adultos voluntarios, sin consecuencias académicas o laborales por negarse.
- Sin grabación: no se usa audio, video ni capturas con identidad en esta ronda. Si se
  cambiara, cualquier audio, video, captura con identidad o cita
  atribuida necesita permiso separado y manejo privado. La publicación de resultados
  o citas también se autoriza aparte de participar.

- Sin compensación: la participación es voluntaria y así consta en el consentimiento.

El participante recibe el paquete de participantes; la coordinación conserva esta
guía, la rúbrica y `REGISTRO-SESION.md`, que es privado y ya no va en ese paquete. No enviar respuestas esperadas antes de las tareas. El material
público puede consultarse: anotar si se vio una solución y cuándo.

## Sesión reproducible y preparación técnica

1. Verificar el manifiesto del ZIP y las identidades de `identidad.json`.
2. Antes y después de la sesión, contrastar el manifiesto web y el libro con sus
   huellas `web.downloadManifestSha256` y `book.sha256`:

   ```sh
   curl -s https://cobria-atlas.sectagpt.chatgpt.site/downloads/manifest.json | shasum -a 256
   curl -s https://cobria-atlas.sectagpt.chatgpt.site/downloads/COBRIA-libro-web.pdf | shasum -a 256
   ```

   Coincidir demuestra esos dos archivos, no toda la web. Consultar la versión de alojamiento con una herramienta autorizada si
   está disponible. Si no se puede demostrar que la web mantiene la carga fijada,
   no atribuir esa sesión a la versión 21. Guardar fecha, URL y evidencia privada.
3. Abrir una copia de la aplicación `ejemplo/`, que es `ecosistema-app` con otro nombre:
   el libro la llama así, y la persona puede necesitar esa aclaración. Comprobar `node --version` y ejecutar
   `node taller-inicial/05-funcion.mjs` desde esa carpeta. La salida inicial es
   `Colibríes observados: 3`. No instalar paquetes ni conectar cuentas o servicios.
4. Eliminar modificaciones de preparación restaurando otra copia del ZIP; nunca
   restablecer el trabajo de la persona ni tocar otro repositorio por error.
5. Registrar orden asignado, dispositivo, lector PDF, navegador, zoom y tecnología
   de apoyo habitual. No solicitar diagnósticos médicos ni datos demográficos innecesarios.
6. Leer las tarjetas sin dirigir la búsqueda. Usar `REGISTRO-SESION.md` y registrar
   intervención H0–H3 por tarea, no una única etiqueta general de la sesión.

La evaluación principal exige un equipo preparado. Si se quiere evaluar también
instalación, diseñar otra tarea con su presupuesto; no mezclar ambos tiempos.

## Rúbrica de observación

| Tarea | Evidencia observable | No aceptar como prueba |
| --- | --- | --- |
| L1 | Localiza el inicio y explica herramientas y primer resultado | Solo encuentra la portada |
| L2 | Predice la salida con 5 y distingue parámetro, argumento y texto | Copia una salida sin explicar su procedencia |
| W1 | Accede al inicio y encuentra contenido relevante mediante navegación o búsqueda | El moderador abre la URL por ella |
| W2 | Encuentra recursos, abre lector, copia código y comprueba lo pegado | Solo pulsa copiar sin revisar o deja un enlace roto |
| P1 | Conserva la función, cambia entrada y etiqueta; obtiene una salida coherente y explica el cambio | El moderador o una IA escribe la modificación y se cuenta como trabajo H0 |

En P1 sí se edita la etiqueta dentro de la función; la regla de la unidad 05 de no tocar
el cuerpo se refiere a cambiar cantidades. Para L2 y P1: el número pasado es 5; la salida conserva 5. La función devuelve un
texto y `console.log` lo muestra. Cambiar especie requiere cambiar la etiqueta del
texto, no convertir el número en una especie. Valorar explicación y resultado,
no exigir estas palabras exactas. Registrar errores sin avergonzar a la persona.

La pregunta final sobre resúmenes y registros originales es **exploratoria**.
Si ese concepto no se estudió en la sesión, no se puntúa como aprendizaje adquirido.
Puede revelar una necesidad de enseñanza o conocimiento previo. No se convierte
la falta de exposición en un defecto del participante ni en un fracaso del libro.

Hallazgos: crítico (daño, pérdida, privacidad o bloqueo completo), mayor (impide una
tarea central o enseña una idea incorrecta), menor (fricción recuperable) y sugerencia.
Separar observación, interpretación y causa confirmada. Dos personas con la misma
dificultad justifican investigar; no demuestran por sí solas una causa universal.

## Accesibilidad: recorrido separado

Usar `TARJETAS-ACCESIBILIDAD.md` (A1–A7). Registrar por tarea tecnología y versión,
resultado y ayuda H0–H3. No pedir diagnósticos. Un recorrido solo con teclado se
identifica como tal y no acredita lector de pantalla. No se cuenta dos veces a quien
participe también en la sesión principal.
Conservar las tecnologías y preferencias habituales. Registrar foco, nombre accesible,
orden de lectura, aumento de texto, contraste percibido y posibles barreras en figuras.
No exigir visión para describir una imagen; pedir si su alternativa transmite lo necesario.
Comparar barreras entre PDF y HTML sin afirmar que un formato siempre sea superior.
Una revisión automatizada no sustituye esta observación; dos sesiones no certifican WCAG.

## Integración con EP11

Mantener la ronda documental `EP11-10a1601-20261102` y el suplemento
`ELW21-P2` como identidad de las tareas preparadas. Cada sesión declara además
el SHA del libro y la versión web: el digest del ZIP documental por sí solo no
identifica una web mutable. Si cambia el material o el plan, abrir otro suplemento
antes de recoger más respuestas y documentar qué se retesta.

Transcribir únicamente después de conservar el original en un directorio privado.
Usar `editorial/ep11/respuesta-plantilla.json`, tarea `revision-editorial` o
`accesibilidad` según corresponda, y `recordPreparation` con ruta y SHA-256 del
original cuando la coordinación transcriba. Declarar asistencia, conflictos y
consentimiento reales. En `taskEvidence` guardar `studySupplementId`, huella del
libro, versión web, orden, tareas, tiempos y barreras. Accesibilidad incluye también
`assistiveTechnology`. `origin` e `independentWork` describen hechos, no lo deseado.

Antes de pretender aceptar una puerta, aprobar el verdadero `plan.json` de EP11
con muestra y criterios acordados. Esta guía no llena sus campos humanos ni acepta
puertas automáticamente. Las cuatro tareas restantes de EP11 siguen separadas.
No reemplazar el estado público de cero participantes con formularios vacíos.

## Informe y correcciones

El informe contiene identidad del material, muestra real, órdenes, asistencia,
incidentes, conteos n/N, tiempos, tareas no intentadas, abandonos, límites y lista
de hallazgos con evidencia. No publicar originales, nombres, firmas, contactos,
identificadores vinculables ni celdas pequeñas que permitan reconocer a alguien.

Después: priorizar, corregir en las fuentes, generar otra candidata, retestar
las tareas afectadas y documentar hallazgos abiertos. Publicar cualquier actualización
requiere el alcance autorizado correspondiente; evaluar no autoriza desplegar.
