// Qué se ve del código «antes» y «después» según el avance del scroll (0 → 1).
// Función pura: sin DOM ni React; el componente solo dibuja el estado.
// Puntos de corte del recorrido: hasta 0,3 se ve solo el «antes»; de 0,3 a 0,5 se
// tacha; de 0,5 a 0,9 aparecen las líneas del «después»; desde 0,9 queda completo.
export const TRAMOS = Object.freeze({ antes: 0.3, tachado: 0.5, fin: 0.9 });

// Devuelve { fase, tachado, mostradas } para un avance entre 0 y 1.
// Un avance no numérico cuenta como 0; un total de líneas inválido es un error de datos.
// Lo prueba tests/transicion-codigo.test.mjs.
export function estadoTransicion(avance, totalDespues) {
  if (!Number.isInteger(totalDespues) || totalDespues < 1) throw new Error('TRANSICION_LINEAS_INVALIDAS');
  const p = Number.isFinite(avance) ? Math.min(1, Math.max(0, avance)) : 0;
  if (p < TRAMOS.antes) return { fase: 'antes', tachado: 0, mostradas: 0 };
  if (p < TRAMOS.tachado) return { fase: 'tachando', tachado: (p - TRAMOS.antes) / (TRAMOS.tachado - TRAMOS.antes), mostradas: 0 };
  // Fracción del tramo «después» recorrida; se redondea hacia arriba para mostrar líneas completas.
  const resto = (p - TRAMOS.tachado) / (TRAMOS.fin - TRAMOS.tachado);
  return { fase: 'despues', tachado: 1, mostradas: Math.min(totalDespues, Math.ceil(resto * totalDespues)) };
}

// Avance de una sección fijada: 0 cuando su borde superior llega arriba, 1 cuando termina.
export function avanceSeccion(arriba, alto, altoVentana) {
  const recorrido = alto - altoVentana;
  // Si la sección no es más alta que la ventana no hay recorrido: se muestra completa.
  if (!(recorrido > 0)) return 1;
  return Math.min(1, Math.max(0, -arriba / recorrido));
}
