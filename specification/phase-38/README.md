# Fase 38 — Operación de negocio

**Estado:** implementada en local el 18 de diciembre de 2026, sin validación operativa; la evidencia externa sigue pendiente  
**Alcance:** ecosistema pedagógico y operativo; no modifica COBRIA Core 1.0
**Plan:** [editorial/ampliacion-operacion/PLAN.md](../../editorial/ampliacion-operacion/PLAN.md)  
**Procedencia:** [PROCEDENCIA.md](PROCEDENCIA.md), por dominio

## Propósito

Amplía los contratos de [COBRIA Engineering](../phase-19/README.md) con lo que un sistema
necesita para operar un negocio real: dinero y pagos, migración de datos en producción,
proveedores externos, trabajo en segundo plano, salida a producción, notificaciones y
costo por cliente. Los contratos ENG-001 a ENG-014 de las fases 19 y 37 no cambian.

Por decisión de Billy, la fase no trata la facturación electrónica ni el cumplimiento
fiscal de Costa Rica.

## Contratos

| Id | Tema | Estado |
|---|---|---|
| ENG-015 | Dinero: unidad mínima, redondeo único y libro que solo se anexa | implementado |
| ENG-016 | Pagos: máquina de estados, reembolsos acotados y conciliación | implementado |
| ENG-017 | Migración de datos en producción y datos maestros | implementado |
| ENG-018 | Proveedores externos: ambiente, secreto por referencia y cortacircuito | implementado |
| ENG-019 | Trabajo en segundo plano: leases, reservas que vencen y tiempo del negocio | implementado |
| ENG-020 | Salida a producción: puertas, aceptación, decisión y acompañamiento | implementado |
| ENG-021 | Notificaciones con preferencias y entrega auditada | implementado |
| ENG-022 | Costo de infraestructura por cliente y plan | implementado |

[REQUISITOS.md](REQUISITOS.md) desarrolla cada contrato implementado y el taller
[`negocio-c11`](../../replication/examples/negocio-c11/README.md) lo demuestra.
`requirements.json` guarda cada contrato con su responsable, aceptación y prueba prevista.
`status.json` declara el estado de la fase. Un contrato pasa a `implementado` solo cuando
su prueba existe y `make verificar-fase-38` la encuentra.

## Gate

```sh
make verificar-fase-38
```

Comprueba que los ocho contratos estén completos, que su estado coincida con sus pruebas
y que la fase no se declare implementada ni validada antes de tiempo. También comprueba
que cada contrato implementado tenga manual, práctica OP en el currículo y módulo en el
taller; que el trabajo con git tenga su manual y su práctica sin contrato; que los tres
casos de dominio (decisión D7) estén en el libro, y que la procedencia nombre dominios.

## Pendiente fuera del repositorio

`status.json` lista lo que esta fase no puede demostrar por sí misma: pagos con un proveedor
real en sandbox y su certificación, una migración sobre datos reales con respaldo, la
aceptación con usuarios reales, el costo con tarifas reales del proveedor de nube y la
revisión humana. Hasta tenerlas, la fase no se declara validada.

Contrato orientativo, sin ejecución en el taller: en los casos de dominio del libro, la caja
e impresión local, la lectura por rangos, no agrandar el video y la sincronización de
reservas con canales externos.

## Límites

Esta fase describe prácticas y las demuestra en local con datos sintéticos. No conecta
proveedores de pago ni de otro tipo, no migra datos reales y no reemplaza la aceptación
con usuarios reales. Esas evidencias son externas y no se simulan
([ADR-0018](../ADR-0018-EVIDENCIA-EXTERNA-NO-SIMULABLE.md)).
