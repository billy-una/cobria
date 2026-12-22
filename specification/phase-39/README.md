# Fase 39 — Medir, experimentar y predecir con datos del negocio

**Estado:** propuesta; los cinco contratos implementados en local, en libro y sitio; falta el cierre
**Alcance:** ecosistema pedagógico y operativo; no modifica COBRIA Core 1.0 ni `specification/analytics-ai/`
**Plan:** [editorial/ampliacion-datos/PLAN.md](../../editorial/ampliacion-datos/PLAN.md)  
**Procedencia:** [PROCEDENCIA.md](PROCEDENCIA.md), por libro

## Propósito

COBRIA gobierna qué datos puede tocar un modelo, pero no enseña a medir el negocio,
comparar dos versiones de un producto ni decidir si un modelo sirve. Esta fase amplía los
contratos de [COBRIA Engineering](../phase-19/README.md) con métricas honestas,
experimentos, pronóstico, un modelo predictivo de punta a punta y su vigilancia en
operación. Los ejemplos usan datos sintéticos de la reserva natural (D4) en el taller
`datos-c12`, en JavaScript sin paquetes (D3).

Los libros de ciencia de datos son fuente de temas, no de texto, código, datos ni figuras
(D8). Quedan fuera las redes profundas, la visión, los modelos generativos y el aprendizaje
por refuerzo (D7). Los algoritmos escritos desde cero son material de aprendizaje sin
contrato (D5).

## Contratos

| Id | Tema | Estado |
|---|---|---|
| ENG-023 | Métricas del negocio con faltantes, atípicos e intervalo | implementado |
| ENG-024 | Experimentos de producto registrados antes de empezar | implementado |
| ENG-025 | Pronóstico contra una línea base y sin extrapolar | implementado |
| ENG-026 | Modelo predictivo de punta a punta | implementado |
| ENG-027 | Vigilancia de un modelo en operación | implementado |

[REQUISITOS.md](REQUISITOS.md) desarrolla cada contrato implementado.
`requirements.json` guarda cada contrato con su responsable, aceptación y prueba prevista,
y `status.json` declara el estado de la fase. Un contrato pasa a `implementado` solo cuando
su prueba existe y `make verificar-fase-39` la encuentra. La fase 40 enmendó ENG-023
(censura) y ENG-026 (calibración, contrafactual y explicación local) dentro de esta fase
(hallazgo H24 de su plan).

## Gate

```sh
make verificar-fase-39
```

Comprueba que los cinco contratos estén completos, que su estado coincida con sus pruebas,
que cada contrato implementado tenga su manual y su práctica en el currículo, que la
procedencia declare los libros y que la fase no se declare implementada ni validada antes
de tiempo.

## Límites

Lo implementado se demuestra con datos sintéticos:
experimentos con usuarios reales, pronósticos con datos reales, modelos en producción y la
revisión de un estadístico externo quedan en `status.json` como evidencia pendiente.
