# Rendimiento del cliente: medir lo que el navegador descarga de verdad

Un presupuesto escrito sobre el código fuente no dice cuánto baja el teléfono de quien
visita. Esta guía mide, ruta por ruta, los bytes comprimidos que pide el HTML servido,
separa lo que se carga después, comprueba que el contenido se ve sin JavaScript y lo
aplica al sitio de COBRIA.

Responsable: Billy Jak Cordero Porras. Versión local: 0.1.0, propuesta independiente.
Contrato: [ENG-013](../specification/phase-37/REQUISITOS.md). Taller:
[`escala-c10`](../replication/examples/escala-c10/README.md). Esta guía no amplía Core 1.0.

## Abrir y probar

Desde la raíz de COBRIA, con Node.js 22.13 o superior:

```sh
npm test --prefix replication/examples/escala-c10
npm run build --prefix sitio
node replication/examples/escala-c10/medir-sitio.mjs
```

La última orden escribe `replication/examples/escala-c10/mediciones/sitio-cliente.json`.
Dos ejecuciones sobre la misma construcción producen el mismo archivo. No se edita a
mano: si cambia el sitio, se construye y se mide otra vez.

## 1. Qué se cuenta

`medirRuta` parte del HTML que entrega el servidor y sigue lo que el navegador pediría:

| Tipo | Qué entra |
|---|---|
| HTML | La página, con los datos del servidor que trae dentro |
| JavaScript | Cada `<script src>` y `modulepreload`, más sus importaciones estáticas, una vez cada uno |
| CSS | Hojas de estilo y precargas de estilo |
| Fuentes | Archivos de las familias que esos estilos usan, también por variables CSS |

Las importaciones dinámicas (`import("…")`) no se suman: son carga diferida y se cuentan
aparte. Todo se mide comprimido con brotli de calidad 11; el HTML dinámico suele viajar con
menos compresión, así que su cifra es un mínimo.

Las fuentes son una cota superior: el navegador baja solo los pesos que la página usa,
pero cada uno es un archivo completo.

## 2. El presupuesto

`presupuesto-cliente.json` declara los límites por ruta y marca cada uno como supuesto:
60 KiB de HTML, 170 KiB de JavaScript, 50 KiB de CSS, 100 KiB de fuentes y 200 caracteres
de contenido principal visibles sin JavaScript. Un límite se cambia con una medición en
equipos reales, nunca para que la medición pase.

## 3. El caso del sitio de COBRIA

La primera medición, sobre las 144 rutas del mapa del sitio, encontró dos excesos:

- **Fuentes:** 882 913 bytes por ruta en todas, porque el sitio servía TTF completos (cada
  peso de Inter, unos 130 KB; la variable de Bricolage Grotesque, unos 208 KB).
- **JavaScript:** 88 rutas por encima de 170 KiB (las 85 de `/aprender`, `/comenzar`,
  `/explorar` y `/laboratorio`). Tres componentes de cliente importaban
  `editorial/curriculum.json` completo, unos 51 KB comprimidos en cada una.

La corrección:

- `editorial/build-web-fonts.py` genera WOFF2 con subconjunto latino y solo los pesos
  usados: Manrope, Bricolage Grotesque (ancho y tamaño óptico fijos) y la mono. Inter
  dejó de pedirse en el sitio; sus TTF siguen para el libro y las lecturas.
- El servidor arma la lista de lecciones, el índice del buscador y los laboratorios y los
  pasa como propiedades: el navegador recibe solo esos datos, no el currículo.

Medición registrada después de la corrección:

| Tipo | Mínimo | Mediana | Máximo | Límite |
|---|---:|---:|---:|---:|
| HTML | 4 512 | 9 506 | 32 952 | 61 440 |
| JavaScript | 127 698 | 129 452 | 132 007 | 174 080 |
| CSS | 11 003 | 11 003 | 11 003 | 51 200 |
| Fuentes (cota superior) | 95 908 | 95 908 | 95 908 | 102 400 |

Cifras en bytes comprimidos; no quedan hallazgos. El costo se ve en el HTML: `/explorar`
trae ahora su índice dentro de la página (33 KB, antes 21 KB), a cambio de unos 97 KB
menos de JavaScript. Las cifras cambian un poco con cada construcción; la fuente es el
archivo registrado, no esta tabla.

## 4. Contenido sin JavaScript

`evaluarPresupuesto` marca `CONTENT_REQUIRES_JS` cuando el HTML no trae un `<h1>` o el
contenido principal tiene menos caracteres que el mínimo. Una página que se arma solo en el
navegador queda en blanco si el script tarda o falla; la carga diferida se aplica a lo que
se agrega después, no al contenido.

## Caso adverso y recuperación

Borre `sitio/dist` y ejecute `medir-sitio.mjs`: responde `SITE_BUILD_MISSING` con la orden
para construir y termina con código 2, sin tocar la medición registrada. Se recupera
construyendo el sitio y midiendo otra vez.

## Alternativa y costo

Un sitio pequeño puede revisar a mano el panel de red del navegador. Medir cada ruta
cuesta una construcción y unos veinte segundos, pero detectó que 85 rutas de `/aprender`
compartían el mismo exceso, algo que una revisión manual de la portada no ve.

## Tu ejercicio

Elija tres rutas de un sistema suyo. Diga cuántos bytes comprimidos de JavaScript pide cada
una, cuántos se podrían diferir y si el contenido principal se ve sin JavaScript.

## Solución explicada

Una respuesta completa parte del HTML servido y no del código fuente, cuenta cada módulo
una vez, separa lo diferido, declara las fuentes como cota superior, marca sus límites
como supuestos y dice con qué comando se repite la medición.

## Límites

La medición no reproduce un navegador, la red, la caché ni las métricas de experiencia
(Core Web Vitals), que requieren equipos reales y quedan pendientes en la fase 37.
