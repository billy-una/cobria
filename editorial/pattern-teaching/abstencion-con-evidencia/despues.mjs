// DESPUÉS: responde solo si la evidencia alcanza el mínimo; si no, se abstiene y dice por qué.
export function identificar({ confianza, minimo, candidatos }) {
  if (!(minimo > 0 && minimo <= 1)) throw new Error('THRESHOLD_INVALID');
  if (candidatos.length === 0) return Object.freeze({ estado: 'abstencion', causa: 'SIN_CANDIDATOS' });
  if (confianza < minimo) return Object.freeze({ estado: 'abstencion', causa: 'EVIDENCIA_INSUFICIENTE' });
  return Object.freeze({ estado: 'respuesta', especie: candidatos[0], confianza });
}
