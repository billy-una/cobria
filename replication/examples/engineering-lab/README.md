# Laboratorio COBRIA Engineering

Componentes pequeños y neutrales que expresan los contratos `ENG-001..ENG-008` de la
[fase 19](../../../specification/phase-19/) y que la
[fase 20](../../../specification/phase-20/README.md) somete a aceptación y rechazo.
No usa paquetes externos, navegador ni servicios reales, y no simula producción.

Desde la raíz de COBRIA, con Node.js 22.13 o superior:

```sh
npm test --prefix replication/examples/engineering-lab
make verificar-fase-20
```

La segunda orden es el gate de la fase: exige las nueve pruebas, la cobertura de los
ocho contratos y la ausencia de dependencias externas.

## Mapa de archivos

| Archivo | Qué hace | Límite |
|---|---|---|
| `src/estado-operativo.mjs` | `EstadoOperativo` pasa por `carga`, `vacio`, `exito` o `error` con código estable; una segunda ejecución mientras hay una en curso recibe la misma promesa | No cancela la acción en curso |
| `src/autoridad-transaccional.mjs` | `AutoridadTransaccional` exige actor, ámbito y capacidad, autoriza, aplica una sola vez por ámbito y clave, rechaza una clave reutilizada con otra entrada (`IDEMPOTENCY_CONFLICT`) y audita sin copiar la entrada | Resultados y auditoría viven en memoria |
| `src/offline-governado.mjs` | `PoliticaOffline` rechaza el lote completo si contiene una operación que exige conexión (`ONLINE_REQUIRED`); `ColaOffline` exige revisión base y clave idempotente por elemento, tiene capacidad, vencimiento e intentos máximos, mueve lo vencido o agotado a `dead` y un `STALE_REVISION` a `conflicts` | No sincroniza con un servidor |
| `src/release-gate.mjs` | `evaluateRelease` devuelve `GO` solo si están commit, digests, pruebas, respaldo verificado, aprobación, plan de humo y artefacto de reversión, y el digest de staging coincide con el del artefacto | Comprueba campos declarados, no su autenticidad |
| `src/telemetria-privada.mjs` | `TelemetriaPrivada` conserva solo `operation`, `durationMs`, `outcome` y `sampledAt`, descarta lo más antiguo al llenarse y, si el transporte falla, devuelve `false` y reencola sin bloquear | No es un recolector remoto |
| `src/legado-verificable.mjs` | `verifyLegacyBudget` informa si el código heredado creció en bytes, en consumidores o en responsabilidades, y si ya puede retirarse (sin consumidores) | Los números los aporta quien llama |
| `test/engineering.test.mjs` | Nueve pruebas que cubren aceptación y rechazo de los seis mecanismos | Locales y deterministas |
| `AGENTS.md` | Reglas para modificar el laboratorio | |

La ejecución local no acredita comportamiento distribuido, reversión real,
accesibilidad humana ni disponibilidad productiva.
