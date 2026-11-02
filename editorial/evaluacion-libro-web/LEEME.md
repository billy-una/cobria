# Evaluación preparada del libro y la web

Estado: propuesta, sin personas reclutadas ni resultados. Se preparan tareas
para la candidata educativa publicada, no una certificación ni una revisión científica.

- `PROTOCOLO.md`: objetivos, muestra propuesta, tiempos, medidas, análisis y límites.
- `TARJETAS-PARTICIPANTES.md`: tareas sin respuestas esperadas.
- `GUIA-COORDINACION.md`: preparación, rúbrica e integración con EP11.
- `CONSENTIMIENTO-PROPUESTO.md`: información que debe completar y aprobar una persona.
- `REGISTRO-SESION.md`: notas privadas sin datos rellenados.
- `identidad.json`: libro y web exactos que se proponen evaluar.
- `aprobacion-plan-plantilla.json`: campos humanos vacíos, no autorización real.

Antes de reclutar, una persona responsable debe revisar y aprobar tamaño, perfiles,
consentimiento, custodia, retiro y criterios. La propuesta de 12 sesiones principales
y 2 de accesibilidad no indica que existan participantes. Nadie ha sido contactado.

Los ZIP generados separan el material de participantes y el de coordinación.
Incluyen el PDF del libro con su huella, la aplicación neutral completa del commit
fijado y licencias. No contienen resultados, consentimientos ni repositorios originales.
La web se consulta en línea; no se entrega una reproducción offline completa del sitio.

```sh
make verificar-evaluacion-libro-web
python3 editorial/evaluacion-libro-web/preparar.py \
  --book /ruta/al/COBRIA-libro-web.pdf \
  --output /ruta/a/una-carpeta-nueva
```

La generación no consulta GitHub, no ejecuta Actions ni envía invitaciones.
Para verificar un ZIP, contrastar `MANIFIESTO.json` con sus entradas por SHA-256.
El paquete no aprueba un estudio: la coordinación conserva las actas y originales
privados y registra cualquier respuesta real mediante el flujo existente de EP11.
