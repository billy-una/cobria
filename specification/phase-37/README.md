# Fase 37 — COBRIA Engineering ampliado

**Estado:** propuesta; los seis contratos implementados en local; falta el cierre de la fase y la evidencia externa
**Alcance:** ecosistema pedagógico y operativo; no modifica COBRIA Core 1.0
**Plan:** [editorial/ampliacion-ingenieria/PLAN.md](../../editorial/ampliacion-ingenieria/PLAN.md)  
**Procedencia:** [PROCEDENCIA.md](PROCEDENCIA.md), por dominio

## Propósito

Amplía los contratos de [COBRIA Engineering](../phase-19/README.md) con cinco temas que
la fase 19 no cubre: capacidad y escala, usuarios en todo el mundo, seguridad web
aplicada, rendimiento del cliente y cómo crear el roadmap de un proyecto. ENG-001 a
ENG-008 no cambian.

## Contratos

| Id | Tema | Estado |
|---|---|---|
| ENG-009 | Capacidad: modelo de carga y metas por nivel | implementado |
| ENG-010 | Partición del almacén, límites del motor y límite de tasa compartido | implementado |
| ENG-011 | Alcance mundial: región, latencia, conexión y caché local | implementado |
| ENG-012 | Seguridad web: cabeceras, orígenes, cuentas, subidas, secretos y aislamiento | implementado |
| ENG-013 | Rendimiento del cliente medido por ruta | implementado |
| ENG-014 | Roadmap de un proyecto: diagnóstico, prioridades, olas, puertas y riesgos | implementado |

[REQUISITOS.md](REQUISITOS.md) desarrolla cada contrato. `requirements.json` guarda cada contrato con su responsable, aceptación y prueba prevista.
`status.json` declara el estado de la fase. Un contrato pasa a `implementado` solo cuando
su prueba existe y `make verificar-fase-37` la encuentra.

## Gate

```sh
make verificar-fase-37
```

Comprueba que los seis contratos estén completos, que su estado coincida con sus pruebas
y que la fase no se declare implementada ni validada antes de tiempo.

## Límites

Esta fase describe prácticas y las demuestra en local con datos sintéticos. No demuestra
capacidad en la nube, latencia real por región ni ausencia de vulnerabilidades. La prueba
de intrusión es evidencia externa y no se simula
([ADR-0018](../ADR-0018-EVIDENCIA-EXTERNA-NO-SIMULABLE.md)).
