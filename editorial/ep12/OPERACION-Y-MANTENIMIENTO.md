# Publicación, contraste y recuperación

Guía operativa. El despliegue comprobado y el estado actual están en [CIERRE-PUBLICO.md](CIERRE-PUBLICO.md).

## Antes de publicar

- Confirmar que el autor aprueba el alcance concreto y las advertencias públicas.
  Una candidata preliminar y una versión estable tienen condiciones diferentes.
- Verificar otra vez proyecto, rol, audiencia y URL mediante el servicio de Sites.
  Preservar la audiencia existente salvo cambio autorizado expresamente.
- Identificar la versión realmente activa antes de cambiarla. Guardar su ID opaco,
  origen del archivo y huella. Una versión guardada puede no estar desplegada.
- Conservar un recibo verificable de recuperación y el procedimiento del proveedor.
  Si falta ese vínculo, la reversión sigue pendiente, aunque haya versiones antiguas.
- Comprobar Core, documentos, recursos y carga exactos. Mantener separados datos
  privados de revisores, credenciales y cualquier paquete de fuentes aún no autorizado.

## Publicar únicamente bajo autorización

Usar el flujo nativo de Sites y el mismo proyecto, siguiendo su habilidad de publicación.
La fuente se sincroniza antes de guardar una versión, con archivo correspondiente
a ese estado. No usar un archivo de otro commit ni recompilar silenciosamente los PDF.
Si cambian los bytes, revisar el alcance del retest y renovar el plan y su autorización.

Conservar el resultado real de la herramienta: proyecto, commit de alojamiento,
archivo, huella, versión guardada, despliegue y URL. Los IDs no se inventan ni se
reconstruyen a partir de números. Los tokens y credenciales no se escriben en logs.
No usar GitHub Actions ni activar workflows mediante push al repositorio canónico.

## Después de un despliegue autorizado

1. Comprobar acceso anónimo desde la URL devuelta por el proveedor y guardar un
   recibo HTTP nuevo. Una sesión de propietario no prueba acceso anónimo.
2. Verificar todas las rutas, títulos, descargas, lectores, tipos, cabeceras,
   redirecciones y rechazos incluidos en el plan.
3. Conservar también fallos. Un estado de despliegue exitoso no demuestra que los
   documentos o rutas coincidan con los artefactos aprobados.
4. Si falla una comprobación crítica, retener la promoción y usar la recuperación
   acordada si está justificada. Comprobar de nuevo los bytes de la versión restaurada.
5. Registrar fecha real de publicación, versión de alojamiento, commit y artefactos.
   No reutilizar la fecha editorial antigua como fecha de la operación nueva.

## Mantenimiento

La autoría es de Billy Jak Cordero Porras. El responsable efectivo de la operación,
el canal de incidencias y la capacidad de respuesta se confirman antes de publicar;
no se atribuye disponibilidad garantizada al autor ni a participantes de revisión.

`MAINTENANCE.md` conserva las líneas mantenidas, versionado, migraciones y metas
comunitarias. `SECURITY.md` conserva el contacto privado `cbilly137@gmail.com` para
reportes sin secretos. Esos canales no constituyen un SLA ni un servicio profesional.

Después de cada cambio autorizado se comprueban recursos y límites afectados,
se actualizan incidencias y notas de versión y se conserva el estado anterior.
Las revisiones periódicas de enlaces, descargas y dependencias son actividades
manuales propuestas: no se crea un cron, automatización o recordatorio sin solicitud.

## Candidata nativa disponible

La versión 19 está guardada sin despliegue y corresponde al PLAN-NATIVO, no al
inventario inicial anterior a normalizar los metadatos. Reutilizar su ID exacto
y su archivo verificado; no crear otra versión por rutina. La versión 18 fue
la última publicación exitosa observada: la 19 guardada no prueba estar activa.
Si se autoriza publicar, confirmar antes audiencia, titularidad y recuperación,
y contrastar después la web con PLAN-NATIVO.json.

Para futuras candidatas, compilar y verificar desde el repositorio canónico,
exportar una carpeta nueva con native.py, ensamblar con build.mjs y empaquetar
con la herramienta de Sites. En macOS usar COPYFILE_DISABLE=1 al empaquetar.
Nunca cargar el primer archivo rechazado ni parchear el tar después de fijarlo.

## Estado vigente tras publicar

La versión activa observada es la 21 y su contrato vigente está en
`evidencia/publicacion-20261102/PLAN21.json`. La 18 es el destino de recuperación
cuya reactivación se ejerció. No volver a desplegar las versiones rechazadas 19 o
20 por su número ni reutilizar sus planes. Conservar no-transform en los lectores,
las URL documentales gobernadas por el Worker y la comprobación SHA-256 estricta.
Las fechas y huellas de los intentos anteriores son históricas, no el estado actual.
