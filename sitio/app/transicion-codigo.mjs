// Qué se ve del código «antes» y «después» según el avance del scroll (0 → 1).
// Función pura: sin DOM ni React; el componente solo dibuja el estado.
export const TRAMOS = Object.freeze({ antes: 0.3, tachado: 0.5, fin: 0.9 });

export function estadoTransicion(avance, totalDespues) {
  if (!Number.isInteger(totalDespues) || totalDespues < 1) throw new Error('TRANSICION_LINEAS_INVALIDAS');
  const p = Number.isFinite(avance) ? Math.min(1, Math.max(0, avance)) : 0;
  if (p < TRAMOS.antes) return { fase: 'antes', tachado: 0, mostradas: 0 };
  if (p < TRAMOS.tachado) return { fase: 'tachando', tachado: (p - TRAMOS.antes) / (TRAMOS.tachado - TRAMOS.antes), mostradas: 0 };
  const resto = (p - TRAMOS.tachado) / (TRAMOS.fin - TRAMOS.tachado);
  return { fase: 'despues', tachado: 1, mostradas: Math.min(totalDespues, Math.ceil(resto * totalDespues)) };
}

// Avance de una sección fijada: 0 cuando su borde superior llega arriba, 1 cuando termina.
export function avanceSeccion(arriba, alto, altoVentana) {
  const recorrido = alto - altoVentana;
  if (!(recorrido > 0)) return 1;
  return Math.min(1, Math.max(0, -arriba / recorrido));
}
