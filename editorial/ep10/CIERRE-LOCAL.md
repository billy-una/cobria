# Cierre técnico local de EP10

Informe: 30 de octubre de 2026. Política vigente: 29 de octubre de 2026.
COBRIA continúa como propuesta independiente y candidata educativa con preprint acotado.

## Resultado y candidata

La puerta técnica local está superada para el commit
`10a16014bc4972a560f3ff54479fb74d992975ea`, árbol
`9db38cf39a52641bcf736ad37cd1dac86904aa76`.

La instrucción del autor de no utilizar GitHub Actions se registra en
[la política local](politica-local.json). La CI remota deja de ser requisito de
EP10. No se declara que una ejecución antigua haya pasado: los recibos originales
se conservan y sus antiguos estados sobre CI permanecen como evidencia histórica.

Los cambios de política y comprobador son posteriores a la candidata. No se
presentan como una nueva construcción de PDF ni como certificación del árbol de
trabajo actual. El estado vigente se genera en [estado.json](estado.json).

## Verificación realizada

- Dos construcciones inicialmente limpias del SHA fijado, sin referencias vecinas,
  conservadas desde el 28 de octubre. No se afirma réplica externa.
- Siete PDF, 782 páginas: contenido, geometría y comparación visual a 650 px
  coincidentes entre construcciones y con la edición EP9 revisada.
- Siete derivados editoriales HTML/JSON idénticos entre construcciones.
- Seis lectores comprobados por estructura, tres anchos, zoom y teclado.
- Por clon, trece comprobaciones HTTP y cuarenta cancelaciones de conexión.
- Cuatro auditorías de dependencias repetidas el 29 de octubre, con cero
  vulnerabilidades conocidas reportadas. No se extiende esta afirmación a toda
  herramienta o dependencia del equipo ni a fechas posteriores.
- Veintiuna pruebas de EP10 superadas: seis del preparador y quince del cierre
  local, con casos de aceptación y rechazo de evidencia incompleta o alterada.
- `make verificar COBRIA_SITE_ISOLATED=1` terminó con código 0 el 30 de octubre.
  Se restauró previamente el entorno desde los requisitos fijados porque el
  entorno temporal del día anterior ya no estaba disponible. El primer intento
  fallido se conserva por separado, sin ocultarlo.
- Core 1.0 conserva la huella
  `9db3b0fffdee83ddf6c7ec8ede7e8f5d675d1e152e0614cadecba884eae1c179`.

El manifiesto de evidencia está en
[evidencia/10a1601/MANIFIESTO.json](evidencia/10a1601/MANIFIESTO.json).
Los dos resúmenes HTTP omiten la ruta absoluta del equipo y conservan la huella
de sus originales. No se modificaron cifras experimentales ni atestaciones humanas.

## Paquete comprobado

[ZIP documental de la candidata](../../output/review/ep10/main-10a16014/COBRIA-documentos-EP10-10a1601.zip).

SHA-256: `7a7f93b29b727bca669ad3905cb7beb0e3792da416c36709d25ace5e35138c65`.

Contiene 56 archivos de contenido y su manifiesto: seis PDF públicos, seis lectores
HTML con recursos, licencias completas, procedencia y SBOM. Cada miembro fue
comprobado por tamaño y SHA-256; el texto de licencia de código coincide con la
fuente del commit. El ZIP no se regeneró al cambiar la política de verificación:
sus avisos del 28 de octubre se conservan como historia de esa candidata.

Excluye la copia ciega, respuestas de revisión, clave de coordinación, historia
Git y fuentes completas. No es una distribución ejecutable de todo el repositorio.

## Reproducir la comprobación

```sh
# Activar un entorno con requirements-build.txt instalado.
make verificar-ep10
make cerrar-ep10-local
make verificar COBRIA_SITE_ISOLATED=1
```

El ZIP original debe estar disponible. Un archivo ausente, una huella distinta,
un clon incompleto o una comparación fallida impiden generar un cierre nuevo.
No basta cambiar una bandera JSON. El registro completo de esta comprobación
está en `output/review/ep10/verificacion-politica-local-20261030.log`.

## Pendientes que no se declaran cumplidos

1. EP11: revisión humana, independencia, comprensión y tecnología de apoyo según
   los protocolos correspondientes. No se inventan revisores ni consentimiento.
2. Revisión de privacidad y derechos antes de distribuir un archivo completo de
   fuentes e históricos; el cierre presente solo cubre el ZIP documental señalado.
3. EP12: autorización de publicación y comprobación de sitio y descargas públicos.
   No se autoriza una versión estable ni se declara un despliegue realizado.

El paso siguiente es EP11. Los workflows existentes no se modificaron, no se
consultó ni ejecutó Actions y no se hizo push para evitar su activación automática.
Los cambios de este cierre permanecen locales para revisión y versionado posterior.
