# EP10: cierre técnico local de la candidata documental

Actualización: 29 de octubre de 2026. COBRIA es una propuesta independiente.
Meta confirmada: candidata educativa y preprint acotado.

## Decisión y alcance

El autor indica que el repositorio Git es correcto y que no se use GitHub Actions.
`politica-local.json` registra esa instrucción. La puerta vigente requiere evidencia
local reproducible. No se consulta ni ejecuta Actions y no se hace push mientras
pueda activar los workflows existentes. Sus archivos permanecen sin modificar.

La candidata verificada es el commit `10a16014bc4972a560f3ff54479fb74d992975ea`,
árbol `9db38cf39a52641bcf736ad37cd1dac86904aa76`. El cambio de política no se presenta
como una nueva compilación de PDF ni como validación de un SHA posterior.

## Evidencia preservada

`evidencia/10a1601/MANIFIESTO.json` fija por tamaño y SHA-256 los recibos, las
comparaciones por página, el SBOM, las auditorías y las pruebas de lectores y HTTP.
Los registros originales de ejecución del 28 de octubre conservan sus resultados;
su antigua etiqueta sobre CI no es una puerta vigente. Las dos salidas HTTP
preservadas omiten únicamente la ruta absoluta `site` y conservan la huella del
original completo, que sigue en `output/review/ep10/main-10a16014`.

- Dos clones inicialmente limpios del mismo SHA, sin referencias vecinas.
- Siete PDF: 782 páginas con contenido, geometría e imágenes equivalentes a 650 px.
- Siete derivados HTML/JSON idénticos entre construcciones.
- Seis lectores: estructura, tres anchos, zoom de texto y teclado comprobados.
- Por clon: trece comprobaciones HTTP y cuarenta cancelaciones de conexión.
- Cuatro auditorías de dependencias repetidas el 29 de octubre, sin vulnerabilidades
  conocidas reportadas. El SBOM cubre los lockfiles Node y requisitos Python directos.

La inspección visual previa y estos controles no acreditan PDF/UA ni reemplazan
pruebas con tecnología de apoyo. Dos clones en el mismo equipo no son réplica externa.

## Paquete y distribución

El ZIP `output/review/ep10/main-10a16014/COBRIA-documentos-EP10-10a1601.zip` conserva
la huella `7a7f93b29b727bca669ad3905cb7beb0e3792da416c36709d25ace5e35138c65`.
Incluye seis PDF públicos, seis lectores HTML con recursos, licencias completas,
procedencia, SBOM y manifiesto. El comprobador verifica cada miembro del ZIP.

Excluye historia Git, respuestas, clave de coordinación, copia ciega y fuentes
completas. `revision-distribucion.json` conserva la revisión técnica de los once
avisos. No se borran originales ni se cambian atestaciones para cerrar una puerta.
La revisión y autorización de un archivo completo de fuentes sigue pendiente.

## Comprobar y regenerar el estado

```sh
# Usar el entorno Python con requirements-build.txt instalado.
make verificar-ep10
make cerrar-ep10-local
make verificar COBRIA_SITE_ISOLATED=1
```

El cierre local requiere el ZIP original; no está versionado por su tamaño. Si se
restaura en otra ruta, se puede usar `python3 editorial/ep10/local_closure.py
--package /ruta/al/ZIP --write-state`. Un archivo ausente o alterado provoca un
rechazo; no se sustituye por una bandera de aprobación. Para reconstruir otra
candidata, `candidate.py` conserva el procedimiento de dos clones y comparaciones;
una candidata nueva requiere su propia evidencia y revisión.

`recibo.json` es el índice vigente; `historico/` conserva los índices y criterios
anteriores. `estado.json` se genera con el comprobador local y no modifica los
recibos originales ni afirma éxito de una CI que no se usa.

## Qué cierra y qué queda pendiente

Se cierra la puerta técnica local para esta candidata documental y estos bytes.
EP11 conserva las revisiones humanas, comprensión, independencia y tecnología de
apoyo pendientes. EP12 conserva la autorización de publicación y despliegue. No se
aprueba una versión estable, una distribución completa de fuentes ni cambios del
árbol de trabajo posteriores a la candidata identificada. Core 1.0 permanece congelado.
