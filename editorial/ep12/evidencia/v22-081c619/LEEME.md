# Versión 22: entrega preparada desde rc5, no publicada

Preparada el 1 de diciembre de 2026 desde `ecosistema-1.0.0-rc5` (`081c619`), que incluye PC-9
y las dependencias del sitio corregidas. **No se ha guardado ninguna versión en Sites ni se ha
desplegado nada.** Sustituye a la entrega preparada sobre rc4 (`v22-9f6ad32`), que no se publicó.

## Qué está comprobado

- EP10 cerrado localmente para `081c619`: dos clones reales, siete PDF equivalentes y las cuatro
  auditorías de dependencias en cero.
- `PLAN-BASE.json` y `HTTP-LOCAL-BASE.json`: plan EP12 del sitio construido y 51/51 en el
  servidor local.
- `PLAN22.json`: entrega autónoma con la corrección por Worker de la v21 (documentos servidos por
  el Worker y `Cache-Control: no-cache, no-transform` en los lectores).
- `HTTP22-LOCAL.json` y `HTTP22-LOCAL-ASSETS-FIRST.json`: 51/51 en Workers local, en los dos
  modos usados para la v21. Confirman también que miniflare funciona con ws 8.23.1 forzado.
  No son una prueba en el alojamiento real.

## Qué falta, en este orden

1. Leer en Sites, solo lectura, proyecto, rol, audiencia y versión activa (se espera la 21, que
   queda como destino de reversión).
2. Autorización explícita de Billy para esta carga (`payloadDigest` de `PLAN22.json`) como
   candidata educativa y preprint, no estable. Las plantillas están vacías y con
   `authorized: false`; rellenarlas no equivale a autorizar.
3. Empaquetar `output/review/ep12/v22-081c619/entrega` con la herramienta de Sites (en macOS con
   `COPYFILE_DISABLE=1`), verificar con `native.py verificar`, guardar la versión y desplegarla.
4. Contraste anónimo de la URL pública con `publication.py auditar` contra `PLAN22.json`. Si falla
   una comprobación crítica, revertir a la 21 y conservar el resultado negativo.
