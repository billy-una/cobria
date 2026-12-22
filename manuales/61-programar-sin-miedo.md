# Programar sin miedo: lo que sigue después de la primera prueba

El [taller inicial](35-programar-desde-cero.md) termina con una prueba propia. Para
trabajar en una aplicación real faltan cosas que se usan todos los días:

- recorrer listas;
- esperar sin bloquear;
- validar textos con patrones;
- recorrer jerarquías;
- leer un error sin entrar en pánico;
- usar Git sin miedo a romper algo.

Esta guía añade cinco unidades con el mismo método (leer, predecir, ejecutar, cambiar,
provocar un fallo y recuperar) y una puerta local que se ejecuta antes de cada commit.

Responsable: Billy Jak Cordero Porras. Versión local: 0.1.0, propuesta independiente. Sin
contrato (decisión D5 del plan): es material para aprender. Código:
[`ecosistema-app/taller-siguiente/`](../replication/examples/ecosistema-app/README.md),
[`.githooks/pre-commit`](../.githooks/pre-commit) y
[`replication/scripts/puerta-minima.mjs`](../replication/scripts/puerta-minima.mjs).
Continúa el [manual 35](35-programar-desde-cero.md) y el
[manual 48](48-trabajo-en-equipo-con-git.md). Esta guía no amplía Core 1.0.

## Abrir y probar

Desde la copia de `ecosistema-app` del manual 35:

```sh
node taller-siguiente/12-recorrer.mjs
node --test taller-siguiente/siguiente.test.mjs
```

Antes de ejecutar cada archivo, escriba qué espera leer. Para provocar un fallo, cambie
solo lo que indica la unidad y restaure el original al terminar.

## 12 Recorrer una colección

`for...of` visita cada elemento de una lista en orden. Con él se suma un total y se agrupa
por especie en un objeto cuyas llaves son las especies. `filter` elige elementos y `map`
los transforma; ninguno cambia la lista original.

**Fallo provocado.** Cambie `total += o.cantidad` por `total = o.cantidad`. El total pasa a
ser 2: solo queda la última cantidad. Es el error más común al acumular: reemplazar en vez
de sumar.

## 13 Esperar sin bloquear

JavaScript ejecuta una cosa a la vez. Lo que tiene que esperar (un temporizador, una
respuesta de red) vuelve a una cola y se ejecuta cuando lo inmediato terminó. Por eso el
archivo imprime `inmediato → promesa → temporizador`: las promesas resueltas pasan antes
que los temporizadores. `await` pausa la función que lo contiene, no el programa.

**Fallo provocado.** Cambie la última línea por `console.log(contarLuegoDeEsperar());`. Se
imprime `Promise { <pending> }`: una función `async` devuelve una promesa, no el valor.
Para obtener el valor hay que esperarla con `await` o `.then`.

## 14 Patrones anclados

Una expresión regular describe la forma de un texto. `^` ancla al inicio y `$` al final.
`/^obs-\d{3}$/` acepta `obs-001` y rechaza `xobs-001`, `obs-1` y `obs-001; borrar todo`.

**Fallo provocado.** Quite las anclas. Ahora `obs-001; borrar todo` es «válido», porque el
patrón solo pide que el texto contenga la forma. Es así como una validación deja pasar lo
que no debía.

**Patrones que tardan una eternidad.** Un patrón con repeticiones anidadas, como
`/^(a+)+$/`, puede tardar muchísimo con un texto largo casi válido. Si el texto lo escribe
un usuario, eso deja al servidor sin responder (ReDoS). La defensa es usar patrones
simples y comprobar un largo máximo **antes** de probar el patrón, como hace
`especieValida`.

## 15 Recursión sobre una jerarquía

La reserva tiene sectores, los sectores tienen senderos, y no se sabe de antemano cuántos
niveles hay. `contar` suma las observaciones de una zona y se llama a sí misma por cada
parte. El caso base es la zona sin partes, que devuelve solo lo suyo. El total es 10.

**Fallo provocado.** Agregue un ciclo: que la reserva sea parte de uno de sus sectores. Sin
protección, la función se llamaría para siempre hasta agotar la pila. La guarda de
profundidad lo detiene con un mensaje claro: «Jerarquía demasiado profunda o con un ciclo».

## 16 Depurar y capturar con criterio

Hay dos clases de error:

- **Esperado:** una regla del dominio, como una cantidad inválida. Se informa y el
  programa sigue.
- **Inesperado:** un defecto. No se esconde: se deja salir con su traza, que dice el
  archivo y la línea.

El `catch` de la unidad solo trata `CANTIDAD_INVALIDA` y vuelve a lanzar lo demás.

**Fallo provocado.** Escriba mal el nombre de la función (`validarCantida`). Sale
`ReferenceError: validarCantida is not defined` con la línea exacta. Un `catch` que
atrapara todo y mostrara «Rechazada» habría escondido el defecto.

**Leer una traza.** La primera línea dice qué pasó y las siguientes, dónde, empezando por
lo más reciente. Busque la primera línea que sea de su código. Para mirar paso a paso,
ejecute `node --inspect-brk taller-siguiente/16-depurar.mjs`, abra el depurador de su
navegador o editor y avance línea por línea mirando los valores. Una línea `debugger;` en
el código detiene la ejecución ahí cuando hay un depurador abierto.

## 17 Git sin miedo

El [manual 48](48-trabajo-en-equipo-con-git.md) trata ramas y revisión en equipo. Esto es
lo que necesita quien trabaja solo.

**Tres lugares.** El archivo vive en tres lugares a la vez:

| Lugar | Qué es | Cómo se ve |
|---|---|---|
| Directorio de trabajo | Lo que se edita | `git diff` |
| Área de preparación | Lo que entrará en el próximo commit | `git diff --staged` |
| Historial | Los commits | `git log` |

**Deshacer sin perder.**

| Quiero… | Comando |
|---|---|
| Descartar cambios de un archivo sin preparar | `git restore archivo` |
| Sacar un archivo de la preparación sin perder el cambio | `git restore --staged archivo` |
| Rehacer el último commit sin perder los cambios | `git reset --soft HEAD~1` |
| Volver a un commit que «perdí» | `git reflog` y luego `git switch -c rescate <hash>` |

`git reset --hard` borra cambios sin preparar y no tiene vuelta atrás: úselo solo
sabiendo qué se pierde. `reflog` guarda por un tiempo cada posición por la que pasó
`HEAD`, así que un commit «perdido» casi nunca lo está.

**Encontrar qué commit rompió algo.** Con `git bisect start`, `git bisect bad` (ahora
falla) y `git bisect good <hash>` (antes funcionaba), Git va probando la mitad del camino.
Con `git bisect run npm test`, lo hace solo y nombra el primer commit malo. Al terminar,
`git bisect reset`.

**Lo que nunca se versiona.** `.gitignore` excluye archivos que no deben subir. COBRIA
ignora `.env`, `.env.*`, `*.pem` y `*.key`.

**Si se subió un secreto.** Borrarlo en un commit nuevo no sirve: sigue en el historial y
en cada copia. El orden es:

1. Revocar o rotar el secreto en el servicio que lo emitió.
2. Revisar los registros de ese servicio por si alguien lo usó.
3. Recién después, limpiar el historial, si hace falta y coordinando con quien tenga
   copias.

## 18 Una puerta local antes de cada commit

COBRIA no usa CI remota: la comprobación es local. El hook versionado
`.githooks/pre-commit` ejecuta `replication/scripts/puerta-minima.mjs` sobre lo preparado:

- rechaza archivos de secretos (`.env`, `*.pem`, `*.key`, claves SSH);
- rechaza textos con forma de clave privada, clave de nube, token de repositorio o clave
  de pagos en vivo;
- comprueba la sintaxis de cada `.mjs` y `.js`;
- ejecuta las pruebas preparadas.

Git no activa hooks de un repositorio por seguridad: cada copia lo activa una vez, por
decisión propia:

```sh
git config core.hooksPath .githooks
```

La puerta es rápida a propósito y no reemplaza `make verificar`, que sigue siendo el
cierre de cada cambio. `git commit --no-verify` la salta; si se usa, conviene decir por
qué en el mensaje del commit.

## Caso adverso y recuperación

Un commit agrega `.env` con una clave de pagos de prueba y se sube. Primero se revoca la
clave en el panel del proveedor y se emite otra. Después se revisan sus registros. Luego
se agrega `.env` a `.gitignore`, se borra del árbol con `git rm --cached .env` y se activa
el hook. Para cerrar, se escribe en el registro de incidentes qué pasó y qué lo evita ahora
(manual 45).

## Tu ejercicio

1. En la unidad 15, agregue un sendero con 5 observaciones dentro de «sector sur». ¿Qué
   total espera?
2. Prepare un archivo con un error de sintaxis y ejecute `node
   replication/scripts/puerta-minima.mjs`. ¿Qué informa?

## Solución explicada

1. El total pasa a 15: la recursión visita la nueva parte sin cambiar la función, porque
   no depende de cuántos niveles haya.
2. La puerta informa `archivo: error de sintaxis` y termina con código 1. Con el hook
   activado, el commit no se crea hasta corregirlo y volver a prepararlo.

## Límites

Las unidades son cortas y no cubren todo el lenguaje. La puerta reconoce solo formas
conocidas de secretos: no reemplaza una revisión. El hook depende de que cada copia lo
active, y `--no-verify` lo salta. Las comprobaciones locales no se presentan como CI
remota superada.
