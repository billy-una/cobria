# Abuso y controles internos: probar el camino que nadie debería recorrer

La reserva vende visitas guiadas en línea. Las pruebas confirman que cotizar, pagar y
confirmar funciona. Quien quiere abusar del sistema no sigue ese camino: confirma sin
pagar, paga dos veces, canjea el mismo cupón en diez pestañas a la vez o cambia el precio
antes de enviarlo. Y no todo el riesgo viene de fuera: una persona del equipo puede
reembolsarse a sí misma o cambiar la cuenta bancaria donde se deposita el dinero de los
guías. Esta guía enseña a probar esos caminos, a repartir las decisiones sensibles entre
dos personas y a dejar un rastro que no se pueda borrar sin que se note.

Responsable: Billy Jak Cordero Porras. Versión local: 0.1.0, propuesta independiente.
Contrato: [ENG-031](../specification/phase-40/REQUISITOS.md). Taller:
[`negocio-c11`](../replication/examples/negocio-c11/README.md), módulos `flujos`,
`doble-control`, `auditoria`, `url-saliente` y `riesgos`. Continúa los manuales
[38](38-seguridad-web-aplicada.md), [41](41-dinero-y-pagos.md) y
[55](55-escrituras-simultaneas.md). Esta guía no amplía Core 1.0.

## Abrir y probar

```sh
node --test replication/examples/negocio-c11/test/flujos.test.mjs replication/examples/negocio-c11/test/doble-control.test.mjs replication/examples/negocio-c11/test/url-saliente.test.mjs
make verificar-fase-40
```

## 1. Tres preguntas por cada paso

Por cada transición del flujo (cotizar → pagar → confirmar) hay tres casos negativos:

| Caso | Pregunta | Qué responde el taller |
|---|---|---|
| Saltar | ¿Puedo confirmar sin haber pagado? | `FLOW_STEP_SKIPPED` |
| Repetir | ¿Qué pasa si pago dos veces? | Con la misma clave, el mismo resultado sin cobrar otra vez; con otra, `FLOW_STEP_REPEATED` |
| Concurrencia | ¿Y si llegan dos confirmaciones a la vez? | Una gana; la otra recibe `STALE_REVISION` |

`revisarCobertura` recibe los casos registrados por transición y señala los que faltan.
Es la lista que se revisa en cada cambio del flujo: una transición nueva sin sus tres
casos negativos no está terminada.

## 2. El cliente no pone el precio

Todo lo que llega del navegador se puede cambiar. `cotizar` calcula el total con el
catálogo del servidor; si la petición trae `precio`, `total` o `descuento`, se ignoran y se
informan, porque alguien lo intentó. Una cantidad negativa, decimal o sobre el máximo se
rechaza.

## 3. El cupón de diez pestañas

Un cupón de un uso por persona falla de la forma clásica: el código lee «no usado»,
espera, y marca «usado». Diez peticiones simultáneas leen «no usado» antes de que la
primera escriba. `crearCupones` comprueba y descuenta en el mismo paso, sin espera en
medio. Es la misma idea que la retención de cupos del [manual 55](55-escrituras-simultaneas.md).
Diez canjes a la vez: uno pasa.

## 4. Dos personas para el dinero sensible

Un reembolso o un cambio de cuenta bancaria se divide en tres pasos con personas
distintas:

1. Alguien con el rol declarado **solicita**, con motivo. Se guarda un resumen de los datos.
2. Otra persona **aprueba**. Quien solicita no puede aprobar (`DUAL_SAME_PERSON`) y nadie
   aprueba dos veces (`DUAL_ALREADY_APPROVED`). El cambio de cuenta bancaria pide dos
   aprobaciones.
3. Se **ejecuta** con los datos que llegan en ese momento: si no son exactamente los
   aprobados, no se ejecuta (`DUAL_DATA_CHANGED`). Si pasaron 24 horas, la solicitud vence.

El último punto cierra el truco más común: conseguir la aprobación de una cuenta y
ejecutar con otra.

## 5. Soporte que entra a una cuenta

«Ver como la persona» ayuda a resolver casos y es también la puerta más cómoda para
husmear. `crearSuplantacion` exige motivo y número de caso, un plazo de hasta 30 minutos y
avisa a la persona. Mientras suplanta, el agente no cambia la cuenta bancaria, el correo
ni la contraseña, no ve secretos y no reembolsa: eso lo hace la persona o pasa por doble
control. Cada acción queda auditada con el agente y la cuenta, también la que se negó.

## 6. Una auditoría que delata

Un registro de auditoría guardado como una tabla más lo puede editar quien tiene acceso a
la base, que suele ser justo a quien se quiere vigilar. `crearAuditoria` encadena las
entradas: cada una lleva un HMAC de su contenido y de la huella anterior, con una clave
que no tiene quien opera la base. `verificarAuditoria` delata:

- un cambio en una entrada (dice cuál es la primera rota);
- un borrado en medio o un reordenamiento;
- con un **ancla** publicada (número y huella de la última entrada), un corte de la cola.

Sin ancla, borrar las últimas entradas no se nota. Por eso el ancla se copia cada cierto
tiempo fuera del sistema.

## 7. Peticiones que el servidor hace por el cliente

Si el cliente configura la URL a la que se le envían avisos, un atacante escribe
`https://169.254.169.254/` (la dirección de metadatos de muchas nubes) o el nombre de una
máquina interna. `crearGuardian`:

- exige https, un puerto permitido y ninguna credencial en la URL;
- resuelve el nombre y rechaza cualquier dirección interna, también escrita como número
  (`2130706433` es 127.0.0.1) o como IPv4 dentro de IPv6;
- devuelve la IP con la que conectar, para que el nombre no apunte a otro lugar entre
  comprobar y usar;
- valida otra vez cada redirección.

Tres defectos vecinos:

- **Redirección abierta.** `destinoDeRegreso` acepta `/reservas`, pero no `//malo.example`,
  `/\malo.example`, `javascript:` ni un salto de línea.
- **Cabecera Host.** El enlace de restablecer contraseña usa el origen configurado, nunca el
  Host que mandó el cliente.
- **Escapar según el contexto.** Texto, atributo, parámetro de URL y dato dentro de un
  script se escapan distinto. Un `href` con `javascript:` no se arregla escapando: se
  valida el esquema.

## 8. Gobierno del riesgo

`revisarGobierno` revisa la estructura del registro de riesgos:

- cada riesgo tiene dueño, apetito (bajo, medio o alto), tratamiento y fecha de revisión;
- un riesgo aceptado por encima del apetito lo firma una persona;
- un riesgo sin revisar en 180 días se señala;
- cada proveedor crítico tiene plan de salida ([manual 43](43-proveedores-externos.md));
- existe un canal de divulgación de vulnerabilidades: en COBRIA, `SECURITY.md`.

Además ordena las brechas entre el perfil actual y el objetivo, para saber qué mejorar
primero.

## 9. Un límite de tasa que admite ráfagas

El limitador de `escala-c10` cuenta por ventanas fijas. Al borde entre dos ventanas deja
pasar casi el doble del máximo en poco tiempo. El **cubo de fichas** lo evita: cada actor
tiene un cubo con capacidad C que se rellena a r fichas por segundo, y cada petición gasta
una. Admite ráfagas de hasta C y un promedio de r. Igual que la ventana fija, la cuenta es
por actor y ámbito, en un almacén compartido con operación atómica, nunca por instancia.

Esta sección viene de la fase 40 (H25): no tiene contrato ni taller.

## Caso adverso y recuperación

Un viernes, el depósito de los guías llega a una cuenta desconocida. La auditoría
encadenada verifica sin roturas hasta el ancla del jueves y muestra la solicitud, las dos
aprobaciones y la ejecución, con los nombres. El paso siguiente depende de quiénes fueron:

- **Si las dos aprobaciones son de personas distintas,** el control funcionó y el engaño
  vino de fuera (una carta falsa). Se refuerza la verificación del pedido.
- **Si una persona aprobó con dos cuentas,** se revisan roles y altas de usuarios.

En ambos casos el cambio se revierte con otra solicitud de doble control y se notifica a
los guías.

## Tu ejercicio

Un sistema permite reembolsos a cualquier persona de soporte, registra la auditoría en
una tabla normal, deja que el cliente configure la URL de sus avisos sin restricciones y
solo prueba el camino feliz del pago. ¿Qué cambiarías primero?

## Solución explicada

Hay cuatro problemas:

- **El reembolso** pasa a doble control: solicita soporte y aprueba finanzas, sobre los
  mismos datos.
- **La auditoría** se encadena con una clave custodiada aparte y se ancla fuera del
  sistema.
- **La URL de avisos** pasa por el guardián, con cada redirección revalidada.
- **El pago** suma sus tres casos negativos: saltar, repetir y concurrencia.

El orden depende del registro de riesgos: primero lo que más se aleja del apetito.

## Límites

Los almacenes y el resolutor de nombres son simulados, y el guardián no reemplaza un
cortafuegos que limite la salida del servidor. El doble control no impide que dos personas
se pongan de acuerdo; lo hace más difícil y deja rastro. El registro de riesgos se revisa
en estructura, no en contenido. No hay auditoría de seguridad externa.
