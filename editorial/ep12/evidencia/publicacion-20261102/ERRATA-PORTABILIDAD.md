# Corrección de referencia de titularidad

En la consolidación del 2 de noviembre se detectó una referencia a
`ALOJAMIENTO.json` que colisionaba con `alojamiento.json` en macOS. El contenido
preservado en `ALOJAMIENTO21.json` es procedencia del archivo, no una consulta
de titularidad. No debe interpretarse como prueba de propietario.

Se conserva ese recibo histórico. Se consultó otra vez Sites en modo de lectura
y se guardó `autorizacion-21/titularidad-reconsulta.json`, con nombre inequívoco.
La referencia vigente y su SHA-256 están en `autorizacion-21/alojamiento.json`.
Esto corrige una ruta de evidencia, no los PDF, el despliegue ni una aprobación.
El historial Git conserva el registro anterior; no se inventa la consulta antigua.
