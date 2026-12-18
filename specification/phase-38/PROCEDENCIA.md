# Procedencia de la fase 38

Los hallazgos H1 a H14 de [`PLAN.md`](../../editorial/ampliacion-operacion/PLAN.md) salen
de comparar COBRIA con la documentación técnica y operativa de tres sistemas propios del
autor que siguen en el estudio. Este archivo los designa por su dominio, sin nombres,
enlaces ni datos de negocio.

| Dominio | Documentos revisados | Hallazgos |
|---|---|---|
| Eventos y multimedia | Pagos, corte de inventario, colas de procesamiento de medios, centro de avisos, costo por plan y forma de trabajo con ramas | H2, H3, H6, H11, H12, H13, H14 |
| Operación comercial | Guías de montos, conciliación histórica, incidentes por síntoma y bitácora de errores | H1, H3, H9, H14 |
| Operación hotelera | Montos y reembolsos, pagos, datos maestros, proveedores externos, procesos programados, tiempo del negocio, puertas de salida, acompañamiento y soporte | H1, H2, H4, H5, H6, H7, H8, H10, H14 |

La columna de hallazgos repite lo que el plan registra como fuente de cada uno, junto al
conteo de archivos de COBRIA que mencionaban el concepto. Un mismo hallazgo puede venir de
más de un dominio.

## Cómo se neutralizó

- Cada práctica observada se reformuló como contrato general (ENG-015 a ENG-022) con
  aceptación observable y prueba local. El trabajo en equipo con git quedó como práctica
  sin contrato (decisión D2) y los casos de dominio, como casos del libro sin contrato
  (decisión D7).
- Los ejemplos usan el dominio del proyecto integrador (decisión D5): la tienda y las
  visitas guiadas de una reserva natural. No se copiaron código, cifras, límites, reglas,
  secretos, rutas, proveedores ni nombres de los sistemas revisados.
- Las cifras del taller `negocio-c11` son didácticas y se marcan como tales: el tipo de
  cambio no es una cotización y los precios del modelo de costo son supuestos.
- La facturación electrónica y el cumplimiento fiscal de Costa Rica quedaron fuera por
  decisión de Billy; ningún contrato, manual, módulo ni caso los trata.

## Límite de inferencia

Que tres sistemas necesitaran estas prácticas no prueba que sean universales, suficientes
ni nuevas. Los contratos se sostienen por su formulación, sus pruebas locales y la
evidencia externa que la fase declara pendiente: pagos con un proveedor real, migración
sobre datos reales, aceptación con usuarios reales y costo con tarifas reales.
