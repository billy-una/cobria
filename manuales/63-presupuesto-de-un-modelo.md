# Presupuesto de un modelo de lenguaje: costo, latencia y conformidad

La reserva quiere responder las preguntas de los visitantes con un modelo de lenguaje que
cite las guías. Conectarlo es un día de trabajo. Mantenerlo es otra cosa:

- el proveedor actualiza «el último modelo» y las respuestas cambian;
- la factura llega más alta de lo previsto;
- un proveedor más barato inventa citas;
- un juez automático aprueba respuestas que una persona rechazaría.

Esta guía pone cada uno de esos riesgos bajo una prueba.

Responsable: Billy Jak Cordero Porras. Versión local: 0.1.0, propuesta independiente.
Contrato: [ENG-035](../specification/phase-40/REQUISITOS.md). Taller:
[`analitica-c7`](../replication/examples/analitica-c7/README.md), módulo
`presupuesto-modelo.mjs`. Continúa los manuales [32](32-analitica-e-ia-con-procedencia.md),
[47](47-costo-por-cliente.md) y [62](62-buscador-y-evaluacion.md). Esta guía no amplía
Core 1.0.

**El taller no llama a ningún modelo real.** `crearModeloSimulado` es un doble de prueba
determinista y así se declara. Los precios y las latencias son supuestos didácticos.

## Abrir y probar

```sh
node --test replication/examples/analitica-c7/test/presupuesto-modelo.test.mjs
make verificar-fase-40
```

## 1. Fijar la versión

`declararFuncion` exige el modelo y el tokenizador como `nombre@versión`. Rechaza
`@latest` porque, con él, el comportamiento puede cambiar sin un cambio en su código ni en
sus pruebas. El tokenizador también se fija: de él depende cuántos tokens se cobran por el
mismo texto.

La función además declara:

- su propio **conjunto de prueba**, de al menos cinco casos con las preguntas del negocio;
- sus **precios**, con fuente, fecha y si son un supuesto (como en el manual 47);
- **topes** de costo por solicitud y de latencia p95.

## 2. Cuánto cuesta una pregunta

`costoSolicitud` suma los tokens de entrada y de salida, cada uno a su precio. Si el
comienzo de la entrada se repite entre solicitudes (las instrucciones y las guías), muchos
proveedores lo guardan en **caché de prefijo** y lo cobran con descuento:

| Solicitud | Costo con los precios supuestos |
|---|---|
| 2000 tokens de entrada, 300 de salida | 0,0105 |
| Igual, con 1500 de la entrada en caché | 0,00645 |

Ordenar la entrada para que lo fijo vaya primero es una decisión de costo.

## 3. Revisar contra los topes

`revisarPresupuesto` lee los registros de uso y calcula:

- el costo medio y el p95 por solicitud;
- la latencia p50 y p95;
- el **tiempo al primer token** p95, que es lo que la persona siente como espera cuando
  la respuesta llega por partes.

Con veinte solicitudes con caché, todo queda dentro. Si se pierde la caché y la latencia se
duplica, salen dos alertas: `costo-p95-sobre-tope` y `latencia-p95-sobre-tope`. Se mira el
p95 y no el promedio, porque el promedio esconde a quien más espera.

## 4. Conformidad: lo que no puede fallar

Una prueba de conformidad no mide si la respuesta es «buena». Comprueba lo que nunca debe
fallar, con reglas deterministas:

- la salida es JSON válido;
- toda cita pertenece a la evidencia entregada;
- sin evidencia, la función se abstiene.

Los modelos varían entre ejecuciones, así que cada caso se repite cinco veces y se
informa la tasa. Un proveedor simulado que a veces inventa una cita obtiene 0,84: cuatro
de los cinco casos fallan alguna vez.

## 5. Cambiar de proveedor o de versión

`cambiarModelo` vuelve a pasar la conformidad completa con el candidato antes de
aceptarlo. El proveedor que inventa citas se rechaza con `LLM_CONFORMANCE_FAILED` y el
resultado dice qué caso falló y por qué. Un candidato conforme se acepta con su versión
fijada. Esto vale también para una versión nueva del mismo proveedor.

## 6. Un juez automático se valida primero

Para medir calidad a gran escala se usa a veces otro modelo como juez. Antes de creerle,
`validarJuez` lo compara con juicios de personas sobre los mismos casos, al menos veinte, y
calcula el acuerdo y la **kappa de Cohen**, que descuenta el acuerdo por azar:

| Juez | Acuerdo | Kappa | ¿Se usa? |
|---|---|---|---|
| Coincide en 19 de 20 | 0,95 | 0,90 | Sí |
| Siempre dice «buena» | 0,50 | 0 | No |

El segundo acierta la mitad sin mirar nada. Los juicios humanos declaran su origen. Los de
la prueba son de **ejercicio** y el resultado lo marca: validar un juez real exige
personas reales.

## 7. Embeddings: coseno y búsqueda aproximada

Un embedding representa un texto como un vector; dos textos parecidos tienen vectores con
un **coseno** cercano a 1. Comparar la consulta con todos los vectores (búsqueda exacta)
es caro con millones de documentos. Una búsqueda aproximada revisa solo una parte: aquí,
hiperplanos al azar agrupan los vectores en cubetas. Con 400 vectores, revisa unos 15 por
consulta. A cambio pierde vecinos: su **recall** frente a la exacta se mide (0,69 en el
taller), no se supone. Un reordenamiento posterior, más caro, puede ordenar mejor esos
pocos candidatos.

## Caso adverso y recuperación

El equipo cambia a un proveedor un 40 % más barato. En la primera semana, varios
visitantes reciben respuestas con citas a guías que no existen. Primero se vuelve a la
versión fijada anterior. Después se pasa la conformidad al proveedor nuevo: falla en
«cita fuera de evidencia». Para cerrar, el cambio queda bloqueado hasta que pase, y la
diferencia de precio se compara con el costo de esos errores.

## Tu ejercicio

Una función usa `modelo-x@latest`, no tiene conjunto de prueba, mide la latencia promedio
y usa un juez automático que «parece razonable». ¿Qué cambiaría?

## Solución explicada

Hay cuatro cambios:

- **Fijar la versión** del modelo y del tokenizador.
- **Escribir un conjunto de prueba propio** con las preguntas del negocio, incluidos casos
  en que la función debe abstenerse.
- **Medir p95** de costo, latencia y tiempo al primer token contra topes declarados.
- **Validar el juez** contra al menos veinte juicios de personas, con kappa.

La conformidad se repite en cada cambio de proveedor o versión.

## Límites

No hay un modelo de lenguaje real: el doble de prueba reproduce fallos conocidos, no
todos los posibles. La conformidad comprueba lo que no puede fallar, no la calidad de la
respuesta. Los precios y las latencias son supuestos, y los juicios humanos de la prueba
son de ejercicio.
