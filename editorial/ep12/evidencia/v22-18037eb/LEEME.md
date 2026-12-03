# Versión 22: entrega preparada desde rc6, no publicada

Preparada el 3 de diciembre de 2026 desde `ecosistema-1.0.0-rc6` (`18037eb`), que añade las fichas
didácticas antes/después de los 30 patrones. **No se ha guardado ninguna versión en Sites ni se ha
desplegado nada.** Sustituye a la entrega preparada sobre rc5 (`v22-081c619`), que no se publicó.

## Qué está comprobado

- EP10 cerrado localmente para `18037eb`: dos clones reales desde un árbol limpio, siete PDF
  equivalentes (libro de 501 páginas) y las cuatro auditorías de dependencias en cero.
- `PLAN-BASE.json` y `HTTP-LOCAL-BASE.json`: plan EP12 del sitio construido y contraste en el
  servidor local aprobado.
- `PLAN22.json`: entrega autónoma con la corrección por Worker de la v21. Tiene 422 archivos: los
  392 de rc5 más los 30 diagramas de las fichas.
- `HTTP22-LOCAL.json` y `HTTP22-LOCAL-ASSETS-FIRST.json`: 51/51 en Workers local, en los dos modos
  usados para la v21. No son una prueba en el alojamiento real.

## Qué falta, en este orden

1. Leer en Sites, solo lectura, proyecto, rol, audiencia y versión activa (se espera la 21, que
   queda como destino de reversión).
2. Autorización explícita de Billy para esta carga (`payloadDigest` de `PLAN22.json`) como
   candidata educativa y preprint, no estable. Las plantillas están vacías y con
   `authorized: false`; rellenarlas no equivale a autorizar.
3. Empaquetar `output/review/ep12/v22-18037eb/entrega` con la herramienta de Sites (en macOS con
   `COPYFILE_DISABLE=1`), verificar con `native.py verificar`, guardar la versión y desplegarla.
4. Contraste anónimo de la URL pública con `publication.py auditar` contra `PLAN22.json`. Si falla
   una comprobación crítica, revertir a la 21 y conservar el resultado negativo.
