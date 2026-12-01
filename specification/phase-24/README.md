# Fase 24 — revisión semántica independiente

> **PC-9 (1 de diciembre de 2026):** la muestra M-01 correspondía a un sistema de terceros y se retiró del estudio; sus respuestas y resultados ya no se publican. Las muestras activas son M-02 y M-03.

La fase convierte las coincidencias textuales de la fase 23 en un protocolo refutable de
revisión humana. El paquete contiene dos muestras seudónimas activas, ocho contratos por muestra,
fragmentos acotados, rúbrica, esquema de respuesta y huellas SHA-256.

```bash
node replication/scripts/build-phase24-review-package.mjs
make verificar-fase-24
```

## Estado honesto

Se conservan cuatro respuestas con atestación humana autodeclarada y corrección confirmada
por el coordinador. Sobre las muestras activas, el acuerdo global es 0,875 y kappa de Cohen es
0,778. Los revisores discrepan sobre ENG-007 en las dos muestras, por lo que la fase permanece pendiente de
adjudicación. El registro público no almacena ni verifica identidades personales.
