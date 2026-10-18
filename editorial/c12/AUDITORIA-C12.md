# Portabilidad y ejecución continua

C12 separa las pruebas neutrales públicas de la construcción editorial completa.
Su estado es parcial: una configuración preparada no acredita una ejecución remota.
Core 1.0 y el ZIP RC2 congelado no cambian.

## Instalación pública

Desde la raíz de un clon limpio, con Node 22 o 24 y npm:

```sh
npm ci --prefix replication --no-audit --no-fund
npm test --prefix replication
node replication/examples/integral-c8/verificar.mjs
```

El workflow `portable.yml` ejecuta esta secuencia en Linux para ambas versiones,
sin secretos ni repositorios privados. No instala navegadores ni construye PDF.
Los revisores de navegador resuelven ahora Playwright desde la dependencia fijada
de `libro-cobria`, no desde la carpeta personal del autor. Para usarlos:

```sh
npm ci --prefix libro-cobria
cd libro-cobria
npx playwright install chromium
```

En Linux pueden requerirse bibliotecas de sistema y `--with-deps`. La matriz
configurada no demuestra todavía compatibilidad observada en esos sistemas.

## Construcción integral y referencias

El workflow histórico `ci.yml` necesita TeX, Python, Java, Go, Chromium y acceso
autorizado de lectura mediante `COBRIA_REFERENCE_TOKEN` a estas referencias:

- https://github.com/billy-una/posguapiles
- https://github.com/billy-una/CRMHOTEL
- https://github.com/billy-una/BSHandball

Ese acceso no se concede con la licencia de COBRIA. El workflow histórico obtiene
las ramas por defecto: falta fijar las revisiones exactas compatibles antes de
afirmar reproducibilidad integral. No se omiten sus validadores para simular éxito.
La construcción doble histórica de R9 no acredita los cambios posteriores de C12.

## Criterios pendientes

1. Registrar URL, SHA, sistema, versiones y resultado de una ejecución remota real
   de la nueva matriz; no se ha enviado ni desplegado este cambio.
2. Construir el estado actual completo desde un clon Git limpio y conservar logs;
   una copia aislada de archivos no basta.
3. Fijar y comprobar las revisiones de las referencias autorizadas.
4. Aislar el error `ERR_STREAM_UNABLE_TO_PIPE` registrado en C10, con regresión
   para desconexión del cliente y prueba del servidor de producción.
5. Eliminar las demás rutas personales de herramientas históricas antes del cierre.

C11 continúa pendiente de reconciliar maestro, especificación y artículo. C12 no
autoriza publicación ni sustituye revisión humana o réplica externa.
