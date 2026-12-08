# Historial reescrito el 7 de diciembre de 2026

Por decisión de Billy, el historial de Git se reescribió para quitar de los mensajes de commit
las líneas de coautoría añadidas por herramientas. **Ningún archivo cambió:** cada commit reescrito conserva
exactamente el mismo árbol (`tree`) que el original, comprobado commit por commit. Las referencias
a otros commits dentro de los mensajes se tradujeron a los SHA nuevos.

Cambiaron 57 commits, desde el primero que llevaba coautoría en adelante. Conservan su SHA las
etiquetas rc1 y rc2 (la versión publicada), las ramas `respaldo/*` y `hardening-phase-0-1`.

La evidencia histórica (`editorial/ep10/evidencia/<sha>/`, `editorial/ep12/evidencia/`, registros
y recibos firmados) se dejó tal como se produjo y cita los SHA originales. Para comprobarla, use la
tabla siguiente o el árbol registrado (`candidateTree`), que no cambió. El historial original
completo se conserva fuera del repositorio en el bundle
`cobria-20261207-34ca548-antes-de-reescribir.bundle` de la carpeta de respaldos.

| Etiqueta | Commit original | Commit actual | Árbol (sin cambios) |
|---|---|---|---|
| `ecosistema-1.0.0-rc3` | `931ce76` | `aff889a` | `32c40a8` |
| `ecosistema-1.0.0-rc4` | `9f6ad32` | `1913532` | `0af10db` |
| `ecosistema-1.0.0-rc5` | `081c619` | `088d32e` | `d2d6dcf` |
| `ecosistema-1.0.0-rc6` | `18037eb` | `a9922f4` | `293fa41` |
| `ecosistema-1.0.0-rc7` | `89f66b2` | `580fe1d` | `ce39ad9` |
| `ecosistema-1.0.0-rc8` | `5be470e` | `12e66b2` | `c384e66` |
| `ecosistema-1.0.0-rc9` | `b22d7d3` | `dee9b3a` | `4b3625e` |
| `ecosistema-1.0.0-rc10` | `cf1abda` | `f688f4f` | `ac6e681` |
| `ecosistema-1.0.0-rc11` | `9c92e15` | `c6154cd` | `f51453f` |
