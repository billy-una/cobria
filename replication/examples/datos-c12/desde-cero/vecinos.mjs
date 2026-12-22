// Vecinos más cercanos: para clasificar algo nuevo, mirar los k casos conocidos más
// parecidos y votar. No «aprende» nada: guarda los datos. Por eso las escalas importan:
// si una medida va en gramos y otra en metros, la de gramos decide sola.
const distancia = (p, q) => Math.sqrt(p.reduce((s, x, i) => s + (x - q[i]) ** 2, 0));

/** Clasifica `punto` con los `k` vecinos de `conocidos` ({x: [...], clase}). Empate: gana
 *  la clase del vecino más cercano entre las empatadas. */
export function clasificar(conocidos, punto, k = 3) {
  const cerca = conocidos.map(c => ({ ...c, d: distancia(c.x, punto) })).sort((a, b) => a.d - b.d).slice(0, k);
  const votos = new Map();
  for (const c of cerca) votos.set(c.clase, (votos.get(c.clase) ?? 0) + 1);
  const maximo = Math.max(...votos.values());
  return cerca.find(c => votos.get(c.clase) === maximo).clase;
}

/** Escala cada columna a media 0 y desviación 1 con los datos conocidos. */
export function estandarizar(conocidos) {
  const n = conocidos[0].x.length;
  const medias = Array.from({ length: n }, (_, j) => conocidos.reduce((s, c) => s + c.x[j], 0) / conocidos.length);
  const desv = medias.map((m, j) => Math.sqrt(conocidos.reduce((s, c) => s + (c.x[j] - m) ** 2, 0) / conocidos.length) || 1);
  const aplicar = x => x.map((v, j) => (v - medias[j]) / desv[j]);
  return { conocidos: conocidos.map(c => ({ ...c, x: aplicar(c.x) })), aplicar };
}
