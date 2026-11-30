# Matriz integral de trazabilidad COBRIA

Generada automáticamente desde replication/traceability/traceability.json. Requisitos normativos: 18 de 18; controles complementarios: 2.

## Requisitos normativos de Core 1.0

| Requisito | Patrón | Implementación | Prueba | Resultado | Amenaza | Documento |
|---|---|---|---|---|---|---|
| AUT-001 | Objeto canónico | RepositorioCobria | frontera de escritura | parcial | escritura paralela externa | Core 1.1 |
| ID-001 | Identidad documental estable | documentoCobria | identidad requerida | parcial | migración entre proveedores | Core 1.1 |
| SCP-001 | Repositorio con ámbito | adaptadores NoSQL | S1 y mutante con fuga | cubierta funcional | ACL y canales laterales | Core 1.1; modelo de amenazas |
| REV-001 | Revisión obsoleta rechazada | RepositorioCobria.guardar | entrega fuera de orden | 30/30 local | escritura distribuida | Core 1.1 |
| WRT-001 | Frontera única de escritura | casos de uso y repositorio; reglas de dependencia de fase 5 | auditoría de dependencias y prueba negativa de acceso directo | pendiente de evaluar | Una excepción operacional puede convertirse en ruta permanente sin controles. | COBRIA-CORE-1.0.md §5 C1 |
| TRN-001 | Transformación versionada | manifiesto de transformación de cobria.mjs | reconstrucción con catálogo y cambio de esquema | pendiente de evaluar | Dependencias ambientales no registradas pueden volver no determinista el resultado. | COBRIA-CORE-1.0.md §2 |
| IDM-001 | Procesamiento idempotente | clave compuesta | entrega duplicada | 30/30 local | entrega de red al menos una vez | Core 1.1 |
| EQV-001 | Reparación verificable | normalización y huella | candidata corrupta | cubierta funcional | oráculo incompleto | Modelo formal 1.2 |
| REC-001 | Reconstrucción total | candidata separada | R1 y eliminación total | cubierta funcional | recuperación física | Core 1.1 |
| PUB-001 | Publicación por versión | PublicadorVersionado | fallo antes del intercambio | cubierta local bajo fallo | atomicidad distribuida | Core 1.1 |
| PRV-001 | Manifiesto de procedencia | manifiesto A1 | integridad de fuentes | parcial | custodia y firma externa | Core 1.1 |
| FRS-001 | Presupuesto de frescura y costo | presupuestos de fase 15 | evaluación de presupuesto con caso conforme y excedido | pendiente de evaluar | Un presupuesto sin medición se convierte en documentación decorativa. | COBRIA-CORE-1.0.md §2 y §3.9 |
| OBS-001 | Auditoría narrativa | métricas del adaptador | presencia de métricas | parcial | alertas operativas reales | Core 1.1 |
| OWN-001 | Propiedad operacional | arquitectura de fase 11 y plantilla de runbook | inspección de manifiesto y runbook | pendiente de evaluar | Un nombre desactualizado puede simular propiedad sin capacidad real de respuesta. | COBRIA-CORE-1.0.md §2 y §3.9 |
| RET-001 | Retiro de proyección | procedimiento de retiro | eliminación y reconstrucción | parcial | retención y borrado legal | Core 1.1 |
| ANA-001 | Conjunto reproducible | materialización A1 | reconstrucción analítica | cubierta funcional | fuente externa mutable | Core 1.1 |
| AI-001 | Abstención con evidencia | regla A1 | ausencia de evidencia | parcial | evaluación humana y daño | Core 1.1 |
| SEC-001 | Recuperación limitada | AutorizadorAmbito | S1 y permisos | cubierta lógica local | autorización del motor | Modelo de amenazas 1.1 |

## Controles complementarios, no normativos

| Requisito | Patrón | Implementación | Prueba | Resultado | Amenaza | Documento |
|---|---|---|---|---|---|---|
| VSN-001 | Catálogo versionado | PublicadorVersionado | publicación y reversión | cubierta local | lectura multiversión real | Core 1.1 |
| CON-001 | Revisión de candidata vigente | reparación incremental | carrera reconstrucción/escritura | 30/30 local | clúster, consenso y red | Modelo formal 1.2 |

## Notas

- AUT-001: Rebajada a parcial por D12 (30-11-2026): el paso de parcial a cubierta en 84d8396 no tiene justificación registrada.
- ID-001: Rebajada a parcial por D12 (30-11-2026): el paso de parcial a cubierta en 84d8396 no tiene justificación registrada.
- WRT-001: Añadida por D12 (30-11-2026) desde specification/requirements-1.0.json; su estado no se ha evaluado.
- TRN-001: Añadida por D12 (30-11-2026) desde specification/requirements-1.0.json; su estado no se ha evaluado.
- PRV-001: Rebajada a parcial por D12 (30-11-2026): el paso de parcial a cubierta en 84d8396 no tiene justificación registrada.
- FRS-001: Añadida por D12 (30-11-2026) desde specification/requirements-1.0.json; su estado no se ha evaluado.
- OWN-001: Añadida por D12 (30-11-2026) desde specification/requirements-1.0.json; su estado no se ha evaluado.
