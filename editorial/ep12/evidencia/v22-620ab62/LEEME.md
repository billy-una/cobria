# Versión 22: entrega preparada desde rc13, no publicada

Preparada el 27 de diciembre de 2026 desde `1.0.0-rc13` (`620ab62`), que añade las fases 37 a 40 y
actualiza dependencias vulnerables. **No se ha guardado ninguna versión en Sites ni se ha
desplegado nada.** Sustituye a `v22-05ac414`, preparada sobre rc12, que no se publicó.

## Qué está comprobado

- EP10 cerrado localmente para `620ab62`: dos clones reales desde un árbol limpio, siete PDF
  equivalentes (libro de 547 páginas) y las cuatro auditorías de dependencias en cero el 27 de
  diciembre de 2026. Dos intentos anteriores no se cerraron: `6f4e481` falló porque un índice del
  libro ocupaba más de una página y `4ffbb50` tenía dependencias con vulnerabilidades nuevas.
- `PLAN-BASE.json` y `HTTP-LOCAL-BASE.json`: plan EP12 del sitio construido y contraste en el
  servidor local aprobado (51/51).
- `PLAN22.json`: entrega autónoma con la corrección por Worker de la v21. Tiene 434 archivos.
- `HTTP22-LOCAL.json` y `HTTP22-LOCAL-ASSETS-FIRST.json`: 51/51 en Workers local, en los dos modos
  usados para la v21. No son una prueba en el alojamiento real.

## Qué falta, en este orden

1. Leer en Sites, solo lectura, proyecto, rol, audiencia y versión activa (se espera la 21, que
   queda como destino de reversión).
2. Autorización explícita de Billy para esta carga (`payloadDigest` de `PLAN22.json`) como
   candidata educativa y preprint, no estable. Las plantillas están vacías y con
   `authorized: false`; rellenarlas no equivale a autorizar.
3. Empaquetar `output/review/ep12/v22-620ab62/entrega` con la herramienta de Sites (en macOS con
   `COPYFILE_DISABLE=1`), verificar con `native.py verificar`, guardar la versión y desplegarla.
4. Contraste anónimo de la URL pública con `publication.py auditar` contra `PLAN22.json`. Si falla
   una comprobación crítica, revertir a la 21 y conservar el resultado negativo.
