// ANTES: alguien «mejoró» la fórmula en el mismo lugar; los valores viejos y nuevos se mezclan.
export const historico = [{ parcela: 'p-1', indice: 65 }];   // calculado con la fórmula anterior

export function indiceSequedad(humedad, lluvia7d) {
  return Math.max(0, 100 - humedad - lluvia7d * 2);         // antes era: 100 - humedad - lluvia7d
}
