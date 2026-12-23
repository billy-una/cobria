# Fase 40 — Lo que enseña la biblioteca de informática

**Estado:** implementada en local el 22 de diciembre de 2026, sin validación operativa; la evidencia externa sigue pendiente  
**Alcance:** ecosistema pedagógico y operativo; no modifica COBRIA Core 1.0
**Plan:** [editorial/ampliacion-bibliografia/PLAN.md](../../editorial/ampliacion-bibliografia/PLAN.md)  
**Procedencia:** [PROCEDENCIA.md](PROCEDENCIA.md), por libro

## Propósito

Amplía los contratos de [COBRIA Engineering](../phase-19/README.md) con lo que los libros
de informática enseñan y COBRIA todavía no practicaba: escrituras simultáneas, identidad y
sesiones, criptografía aplicada, abuso y controles internos, caché HTTP, evaluación con
personas, búsqueda, modelos de lenguaje en el producto y decisiones bajo incertidumbre.

Los libros son fuente de temas, no de texto: no se copian párrafos, código ni figuras
(decisión D8). Quedan fuera la infraestructura de red, las primitivas y la teoría
criptográfica, entrenar redes profundas, el aprendizaje por refuerzo, el habla, el hardware
y la defensa (D7).

## Contratos

| Id | Tema | Estado |
|---|---|---|
| ENG-028 | Escrituras simultáneas: operación condicional, conformidad de adaptadores y reconexión | implementado |
| ENG-029 | Identidad y sesiones: contraseñas, ingreso, restablecimiento, cookie, CSRF y revocación | implementado |
| ENG-030 | Criptografía aplicada: avisos firmados, cifrado de campos, claves y huella con clave | implementado |
| ENG-031 | Abuso y controles internos: casos negativos, doble control, suplantación, auditoría encadenada y guardián de URL salientes | implementado |
| ENG-032 | Caché HTTP, ETag desde la revisión, plazo total y `Retry-After` | implementado |
| ENG-033 | Probar con personas: objetivos medibles, evaluación registrada y puerta de salida | implementado |
| ENG-034 | Búsqueda evaluada con juicios de relevancia | implementado |
| ENG-035 | Modelos de lenguaje en el producto: versión fijada, presupuesto, conformidad y juez validado | implementado |
| ENG-036 | Decidir y asignar bajo incertidumbre | implementado |

[REQUISITOS.md](REQUISITOS.md) desarrolla cada contrato implementado. `requirements.json`
guarda cada contrato con su responsable, aceptación y prueba prevista, y `status.json`
declara el estado de la fase. Un contrato pasa a `implementado` solo cuando su prueba
existe y `make verificar-fase-40` la encuentra.

## Gate

```sh
make verificar-fase-40
```

Comprueba que los nueve contratos estén completos, que su estado coincida con sus pruebas,
que cada contrato implementado tenga su manual y su práctica en el currículo, que la
procedencia declare los libros y que la fase no se declare implementada ni validada antes
de tiempo.

## Pendiente fuera del repositorio

`status.json` lista lo que esta fase no puede demostrar por sí misma: la prueba de
conformidad de cada adaptador contra un motor real, la evaluación con usuarios reales, los
juicios de relevancia de personas, el costo y la latencia de un modelo de lenguaje real y la
revisión humana. Hasta tenerlos, la fase no se declara validada.

Sin contrato ni taller: las secciones del tema K (H25) en los manuales 49, 55, 56, 58, 59,
60 y 62.

## Límites

Esta fase describe prácticas y las demuestra en local con datos sintéticos y almacenes
simulados. No prueba un motor de base de datos real, una evaluación con personas ni un
modelo de lenguaje real; eso queda en `status.json` como evidencia externa pendiente.
