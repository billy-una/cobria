# Versión 22: entrega preparada desde rc8, no publicada

Preparada el 4 de diciembre de 2026 desde `ecosistema-1.0.0-rc8` (`5be470e`), que simplifica los tipos
de patrón a cuatro y concreta los campos de las 85 lecciones, sobre las fichas y síntomas de rc7. **No se ha guardado ninguna versión en Sites ni se ha
desplegado nada.** Sustituye a la entrega preparada sobre rc7 (`v22-89f66b2`), que no se publicó.

## Qué está comprobado

- EP10 cerrado localmente para `5be470e`: dos clones reales desde un árbol limpio, siete PDF
  equivalentes (libro de 502 páginas) y las cuatro auditorías de dependencias en cero.
- `PLAN-BASE.json` y `HTTP-LOCAL-BASE.json`: plan EP12 del sitio construido y contraste en el
  servidor local aprobado.
- `PLAN22.json`: entrega autónoma con la corrección por Worker de la v21. Tiene 426 archivos
  (también 426 en rc7); los recursos se identifican por SHA-256 y cambian al reconstruir el sitio.
- `HTTP22-LOCAL.json` y `HTTP22-LOCAL-ASSETS-FIRST.json`: 51/51 en Workers local, en los dos modos
  usados para la v21. No son una prueba en el alojamiento real.

## Qué falta, en este orden

1. Leer en Sites, solo lectura, proyecto, rol, audiencia y versión activa (se espera la 21, que
   queda como destino de reversión).
2. Autorización explícita de Billy para esta carga (`payloadDigest` de `PLAN22.json`) como
   candidata educativa y preprint, no estable. Las plantillas están vacías y con
   `authorized: false`; rellenarlas no equivale a autorizar.
3. Empaquetar `output/review/ep12/v22-5be470e/entrega` con la herramienta de Sites (en macOS con
   `COPYFILE_DISABLE=1`), verificar con `native.py verificar`, guardar la versión y desplegarla.
4. Contraste anónimo de la URL pública con `publication.py auditar` contra `PLAN22.json`. Si falla
   una comprobación crítica, revertir a la 21 y conservar el resultado negativo.
