# Fase 27 — expediente dimensional comparativo

Esta fase cruza la rúbrica de 24 dimensiones con los dos repositorios de referencia activos y
conserva la procedencia de los commits y archivos candidatos. El resultado es una cola de
48 decisiones para revisión semántica, no una calificación automática. El tercer
repositorio, de terceros, se retiró por PC-9 el 1 de diciembre de 2026.

## Regla de honestidad

- Una coincidencia estructural propone dónde revisar; no demuestra una dimensión.
- Las 48 decisiones nacen como `pending-semantic-review`.
- No se calculan puntuaciones, rankings ni porcentajes de calidad.
- Los nombres identifican los casos reproducibles; no implican aval de sus equipos.
- La revisión operacional y humana continúa fuera del alcance de esta ejecución local.

## Reproducción

```bash
node replication/scripts/generate-phase27-dossier.mjs
make verificar-fase-27
```

El artefacto canónico es `evidence-dossier.json`. Cada celda conserva el contrato, la
dimensión, la evidencia candidata y la razón por la que todavía requiere interpretación.
