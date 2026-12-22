# Taller de decisiones y asignación

Taller del contrato ENG-036 de la [fase 40](../../../specification/phase-40/REQUISITOS.md).
La reserva decide cuántas reservas aceptar para una visita de 12 cupos, cuántas capas para
la lluvia pedir para la tienda y qué guía va a cada salida. Cada decisión declara lo que
cuesta equivocarse, lo que supone del azar y una comparación con la regla actual antes de
cambiarla.

Guía paso a paso: [Decidir y asignar](../../../manuales/64-decidir-y-asignar.md).

Desde la raíz de COBRIA, con Node.js 22.13 o superior y sin paquetes externos:

```sh
npm test --prefix replication/examples/decisiones-c13
npm start --prefix replication/examples/decisiones-c13
```

No usa red ni escribe archivos. Precios, compensaciones, probabilidades y guías son
ficticios; las cifras son didácticas.

## Mapa de archivos

| Archivo | Responsabilidad | Límite |
|---|---|---|
| `azar.mjs` | Generador con semilla y Poisson | No es criptográfico |
| `politica.mjs` | `declararPolitica` (costos y distribución con fuente), `compararConRegla` con escenarios comunes e intervalo, `adoptar`, sobreventa con valor esperado exacto y reposición con cantidad crítica | Un periodo, demanda alta y llegadas independientes |
| `asignacion.mjs` | `asignar` exacto con poda, `verificar` independiente, `explicarInfactible` con certificados simples y `precioSombra` empírico | Problemas pequeños; para grandes, un solucionador de programación entera |
| `problema.mjs` | Un día de salidas y guías ficticios | |
| `indices.mjs` | `crearColeccion` con planificador e índice compuesto, y `exigirIndices` para las consultas frecuentes | Almacén en memoria; un motor real tiene su propio plan |
| `demo.mjs` | Recorrido con las cifras del manual | |
| `test/` | 11 pruebas: un caso aceptado y uno adverso por regla | Sin red |

## Códigos

| Código | Significa |
|---|---|
| `POLICY_COSTS_REQUIRED`, `POLICY_DISTRIBUTION_REQUIRED`, `POLICY_INCOMPLETE` | Falta el costo de un error, la distribución con su fuente o una parte de la política |
| `SEED_REQUIRED` | La simulación no declara su semilla |
| `POLICY_NOT_BETTER_THAN_CURRENT` | La política nueva no supera a la regla actual en la simulación |
| `ASSIGNMENT_INFEASIBLE` | No hay asignación posible; `motivos` explica por qué |
| `ASSIGNMENT_VERIFIER_DISAGREES` | El verificador independiente rechaza lo que encontró el buscador |
| `QUERY_FULL_SCAN` | Una consulta frecuente recorre la colección entera |
