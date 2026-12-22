# Taller local de analítica y recuperación con procedencia

Con Node.js 22.13 o superior, desde la raíz de COBRIA:

```sh
npm test --prefix replication/examples/analitica-c7
npm start --prefix replication/examples/analitica-c7
npm run evaluar --prefix replication/examples/analitica-c7
```

Sin paquetes externos ni proveedor. Necesita la carpeta hermana `ecosistema-app`.
Veintinueve pruebas y diez consultas sintéticas. Conserva un falso positivo y un falso negativo, y el buscador los mide antes y después sin borrarlos.
No ejecuta un LLM ni entrena un modelo; no es certificación de seguridad o calidad de IA.

| Archivo | Responsabilidad |
|---|---|
| `taller.mjs` | Cortes, exclusiones, fuga, manifiesto, recuperación acotada y herramienta de lectura |
| `fixtures.json` | Datos y etiquetas didácticos, sin personas ni anotación externa |
| `protocolo.json` | Cortes, umbral y versión anteriores a la evaluación |
| `evaluar.mjs` | Métricas con denominadores explícitos y huellas de fuentes |
| `demo.mjs` | Recorrido local sin escrituras autoritativas |
| `multiples.mjs` | Comparar muchos segmentos sin fabricar descubrimientos: familia registrada antes de los datos, Benjamini–Hochberg, Bonferroni y Holm lado a lado, y simulación con semilla |
| `buscador.mjs` | Normalización declarada, índice invertido, BM25, tolerancia a errores de tecleo, modo evidencia con abstención, precisión y nDCG en k, comparación pareada y conteo de citas |
| `corpus-busqueda.json` | Doce guías ficticias y ocho consultas con juicios fijados antes de ejecutar |
| `presupuesto-modelo.mjs` | Función con modelo de lenguaje: versión fijada, precios con fuente, costo con caché de prefijo, p95 y primer token, conformidad repetida, cambio de proveedor, juez validado con kappa y búsqueda aproximada con recall medido. Usa un doble de prueba, no un modelo real |
| `test/buscador.test.mjs` | Métricas a mano, comparación pareada y falsos positivo y negativo antes y después |
| `test/presupuesto-modelo.test.mjs` | Versión, presupuesto, conformidad, juez y recall aproximado |
| `test/taller.test.mjs` | Casos conformes, rechazo y límites observables |
| `test/multiples.test.mjs` | Falsos descubrimientos con y sin corrección; familia incompleta o registrada tarde |

La fuente editorial compartida es `editorial/c7/workshop.json`. Guías:
`manuales/32-analitica-e-ia-con-procedencia.md`, `manuales/62-buscador-y-evaluacion.md` y
`manuales/63-presupuesto-de-un-modelo.md`.
