# Objeto canónico (ficha piloto)

> **Piloto del 2 de diciembre de 2026, ya superado.** El formato se aplicó a los 30 patrones en
> `editorial/pattern-teaching/`, con la escena del catálogo (el expediente del árbol) en lugar de
> los colibríes. Se conserva como registro de la decisión. Ver el [análisis](../PATRONES-FRENTE-A-REFACTORING-GURU.md).

## 1. Para qué sirve

Que un dato tenga **una sola copia que manda**, y que todo lo demás se lea de ella.

## 2. El problema

En la reserva, la pantalla de campo registra 3 colibríes y la pantalla de resumen corrige a 4.
Cada una guardó su propia copia. Ahora hay dos respuestas y nadie sabe cuál es la buena.

```js
// ANTES: cada pantalla guarda su propia copia del conteo.
const conteoPantallaCampo = new Map();
const conteoPantallaResumen = new Map();

export function registrarDesdeCampo(id, cantidad) {
  conteoPantallaCampo.set(id, cantidad);          // escribe su copia
}

export function corregirDesdeResumen(id, cantidad) {
  conteoPantallaResumen.set(id, cantidad);        // escribe OTRA copia
}
```

Resultado: `{ campo: 3, resumen: 4 }`. Dos verdades del mismo hecho.

## 3. La solución

Un único registro canónico por `ámbito/id`. Solo `guardar()` escribe; valida antes y exige la
revisión que el usuario vio, para que un cambio viejo no pise uno nuevo.

```js
// DESPUÉS: un único registro canónico; todo lo demás se lee de él.
const canonico = new Map();   // clave: "ambito/id"

export function guardar({ id, ambito, cantidad, revisionEsperada }) {
  if (!id || !ambito) throw new Error('IDENTIDAD_REQUERIDA');
  if (!Number.isInteger(cantidad) || cantidad < 1) throw new Error('CANTIDAD_INVALIDA');
  const clave = `${ambito}/${id}`;
  const actual = canonico.get(clave);
  const revision = actual ? actual.revision : 0;
  if (revisionEsperada !== revision) throw new Error('REVISION_OBSOLETA');
  const nuevo = Object.freeze({ id, ambito, cantidad, revision: revision + 1 });
  canonico.set(clave, nuevo);
  return nuevo;
}

export function leer(ambito, id) {
  return canonico.get(`${ambito}/${id}`);   // pantallas y resúmenes leen aquí
}
```

![Estructura: pantallas → guardar() → registro canónico → resúmenes que solo leen](diagrama.svg)

## 4. Analogía

El original firmado de un documento. Puede haber fotocopias y resúmenes, pero ante una duda se
vuelve al original.

## 5. Cuándo usarlo

- **Sí:** varias pantallas, servicios o índices tocan el mismo dato; hay reglas que proteger.
- **No:** un formulario pequeño con una sola pantalla y sin copias. Ahí es ceremonia.
- **Alternativa más sencilla:** una sola colección sin derivados, validada en un único lugar.

## 6. Cómo aplicarlo, paso a paso

1. Haz una lista de todos los lugares que **escriben** el dato.
2. Elige uno como canónico y define su clave (`ámbito/id`).
3. Pon las reglas (identidad, cantidad válida) dentro de `guardar()`, no en las pantallas.
4. Añade `revision` y pide la revisión esperada en cada cambio.
5. Cambia las demás escrituras para que llamen a `guardar()`.
6. Convierte las otras copias en lecturas que se pueden rehacer desde el canónico.

## 7. Pros y contras

| A favor | En contra |
|---|---|
| Una respuesta clara ante cualquier duda | Hay que migrar las escrituras existentes |
| Las reglas viven en un solo lugar | Un cambio concurrente puede ser rechazado y hay que reintentar |
| Los resúmenes se pueden rehacer si se rompen | Una pieza más que diseñar y probar |

**Qué medir:** escrituras que se saltan `guardar()`, registros sin revisión y derivados sin origen.

## 8. Cómo comprobarlo

```sh
node --test editorial/analisis/piloto-objeto-canonico/objeto-canonico.test.mjs
```

Debe terminar con `pass 5` y `fail 0`. Las pruebas cubren:
- el problema del «antes»;
- la revisión que sube;
- el rechazo de una revisión vieja;
- el rechazo de cantidad cero y de un registro sin identidad;
- que la misma `id` en otra reserva es otro registro.

## 9. Patrones relacionados, y en qué se diferencian

- **Proyección de lectura:** es una de las copias derivadas; *lee* del canónico, nunca lo corrige.
- **Repositorio con ámbito:** es la puerta por la que se llega al canónico; añade quién puede
  leer o escribir cada reserva.
- **Reconstrucción total:** es cómo se rehace una copia derivada a partir del canónico.

## 10. Límites de este ejemplo

Usa memoria y un solo proceso: no demuestra autoridad entre varios servidores ni transacciones
distribuidas. Las 30 fichas probadas siguen en `replication/examples/patterns-r4`.
