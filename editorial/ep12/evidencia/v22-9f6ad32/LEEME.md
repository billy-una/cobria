# Versión 22: entrega preparada, no publicada

Preparada el 30 de noviembre de 2026 desde la candidata `ecosistema-1.0.0-rc4` (`9f6ad32`).
**No se ha guardado ninguna versión en Sites ni se ha desplegado nada.**

## Qué está comprobado

- `PLAN22.json`: carga de entrega autónoma con la corrección por Worker de la versión 21
  (documentos servidos por el Worker y `Cache-Control: no-cache, no-transform` en los lectores).
- `HTTP22-LOCAL.json` y `HTTP22-LOCAL-ASSETS-FIRST.json`: 51/51 comprobaciones en Workers local,
  en los dos modos usados para la versión 21. No son una prueba en el alojamiento real.

## Qué falta, en este orden

1. Leer en Sites, solo lectura, proyecto, rol, audiencia y versión activa. Se espera la 21
   (`…appgver_2c1d63f2…`), que queda como destino de reversión.
2. Autorización explícita de Billy para esta carga (`payloadDigest` de `PLAN22.json`) como
   candidata educativa y preprint, no estable. Las plantillas de esta carpeta están vacías y con
   `authorized: false`; rellenarlas no equivale a autorizar.
3. Empaquetar `output/review/ep12/v22/entrega` con la herramienta de Sites (en macOS con
   `COPYFILE_DISABLE=1`), verificar el archivo con `native.py verificar`, guardar la versión y
   desplegarla.
4. Contraste anónimo de la URL pública con `publication.py auditar` contra `PLAN22.json`. Si
   falla una comprobación crítica, revertir a la 21 y conservar el resultado negativo.
