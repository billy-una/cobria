# Fase 22 — Evaluación Engineering dirigida por manifiesto

**Estado:** implementada y ejecutada localmente  
**Impacto sobre Core:** ninguno

## Propósito

Eliminar del evaluador el conocimiento de carpetas y nombres del sistema del piloto de la
fase 21, retirado por PC-9. Cada
proyecto declara su repositorio, revisión, alcance, responsables, fuentes y términos en
un manifiesto validable. El motor inspecciona objetos del commit mediante Git, no el árbol
de trabajo, por lo que cambios locales posteriores no contaminan la evidencia.

## Uso

```bash
node replication/scripts/assess-engineering-manifest.mjs \
  --project ../CRMHOTEL_NUEVO \
  --manifest specification/phase-23/adoption-manifest.crmhotel.json \
  --output /tmp/report.crmhotel.json
make verificar-fase-22
```

## Seguridad y límites

- rechaza rutas absolutas, `..`, barras inversas e IDs duplicados;
- exige exactamente `ENG-001..ENG-008`;
- verifica remoto y commit cuando el manifiesto los fija;
- solo lee objetos Git y no ejecuta código del proyecto evaluado;
- presencia textual es evidencia estructural, no prueba semántica ni operacional;
- toda salida conserva `operationallyValidated: 0` mientras no exista otro protocolo.

## Gate

El gate valida esquema, casos negativos y ejecución reproducible del motor sobre el manifiesto
de un sistema propio de la fase 23. El manifiesto y el informe del piloto original se retiraron
por PC-9. La generalización se demuestra cuando el motor no contiene identificadores del sistema
retirado y puede evaluar un fixture Git cuya copia de trabajo está modificada.
