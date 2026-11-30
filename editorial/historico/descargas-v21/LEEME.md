# Descargas retiradas de la versión pública 21

**Decisión:** D13, tomada por Billy el 30 de noviembre de 2026.
**Estado:** archivo histórico. No se publica ni es normativo.

Estos 24 archivos estaban en `sitio/public/downloads/` y se sirvieron en la versión 21 del
sitio, aunque `sitio/public/downloads/manifest.json` solo declara los seis PDF de
`ecosistema-1.0.0-rc2` y ninguna página del sitio los enlazaba. Se trasladaron aquí con
`git mv`, sin cambiar su contenido, para que la siguiente versión publique solo lo que declara
su manifiesto. Sus URL `/downloads/…` dejarán de responder cuando se publique esa versión.

Situación de cada grupo, comprobada el 30 de noviembre de 2026:

- **16 copias idénticas** de un archivo que sigue en Git, por ejemplo
  `specification/GLOSSARY-1.2.md`, `replication/HYPOTHESES-1.2.md` o
  `review/LITERATURE-MAP-1.2.md`.
- **`COBRIA-Core-1.0.md`**: igual que `specification/COBRIA-CORE-1.0.md` salvo los saltos de
  línea del encabezado. La fuente normativa es la de `specification/`.
- **7 sin fuente idéntica en el árbol**: concurrencia y recursos 1.2, estadística distribuida
  1.2, modelo de amenazas 1.1, modelo formal 1.2, réplica distribuida 1.2, trazabilidad 1.2 y
  `COBRIA-Core-1.1-borrador.md`. Este último está excluido de las descargas públicas por
  `editorial/release-scope.json`. Esta carpeta es su única copia en el árbol de trabajo.
- **`COBRIA-resultados-Core-1.0.*`**: resumen de una corrida de la que no se conservan datos
  crudos; desde PC-1 el maestro cita en su lugar `replication/results/nosql-core-1.0`.

No edite estos archivos: son el registro de lo que se publicó.
