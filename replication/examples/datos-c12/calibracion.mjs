// Lo que el modelo de cancelaciones también debe mostrar (enmiendas a ENG-026): si sus
// probabilidades significan lo que dicen (calibración), qué hacer si cambia la proporción
// de cancelaciones (prevalencia), si su decisión cambia al cambiar solo un atributo de
// grupo (prueba contrafactual) y por qué decidió lo que decidió en un caso (explicación local).
const media = v => v.reduce((s, x) => s + x, 0) / v.length;

/** Curva de calibración: en cada tramo de probabilidad predicha, la tasa observada. */
export function curvaDeCalibracion(probs, etiquetas, tramos = 5) {
  const filas = Array.from({ length: tramos }, (_, i) => ({ desde: i / tramos, hasta: (i + 1) / tramos, p: [], y: [] }));
  probs.forEach((p, i) => { const t = filas[Math.min(tramos - 1, Math.floor(p * tramos))]; t.p.push(p); t.y.push(etiquetas[i] ? 1 : 0); });
  return filas.filter(t => t.p.length).map(t => ({ desde: t.desde, hasta: t.hasta, n: t.p.length, predicha: media(t.p), observada: media(t.y) }));
}

/** Error esperado de calibración: diferencia media entre predicho y observado, pesada por n. */
export function errorDeCalibracion(curva) {
  const n = curva.reduce((s, t) => s + t.n, 0);
  return curva.reduce((s, t) => s + (t.n / n) * Math.abs(t.predicha - t.observada), 0);
}

/** Puntuación de Brier: error cuadrático medio de la probabilidad. Menor es mejor. */
export const brier = (probs, etiquetas) => media(probs.map((p, i) => (p - (etiquetas[i] ? 1 : 0)) ** 2));

/** Si la proporción de cancelaciones cambia (de π a π') y la relación con las variables no,
 *  las chances se corrigen multiplicando por (π'/(1−π')) / (π/(1−π)). */
export function ajustarPrevalencia(p, prevalenciaEntrenamiento, prevalenciaNueva) {
  const chances = x => x / (1 - x);
  const o = chances(p) * chances(prevalenciaNueva) / chances(prevalenciaEntrenamiento);
  return o / (1 + o);
}

/** Prueba contrafactual: cambiar SOLO el atributo de grupo de cada fila y contar cuántas
 *  decisiones cambian. Cero significa que el atributo no decide por sí solo; no significa
 *  que no haya sesgo por otras vías (variables que lo representan). */
export function pruebaContrafactual(modelo, filas, { atributo, valores, umbral }) {
  let cambian = 0, total = 0;
  for (const f of filas) for (const v of valores) {
    if (v === f[atributo]) continue;
    total++;
    if ((modelo.probabilidad(f) >= umbral) !== (modelo.probabilidad({ ...f, [atributo]: v }) >= umbral)) cambian++;
  }
  return { cambian, total, tasa: total ? cambian / total : 0 };
}

/** Explicación local de una regresión logística: cuánto suma cada variable a las chances
 *  logarítmicas de esta fila respecto de la fila promedio del entrenamiento. Las
 *  contribuciones suman exactamente la diferencia entre ambas. */
export function explicar(modelo, fila, entrenamiento) {
  const prep = modelo.preparacion;
  const X = entrenamiento.map(prep.transformar);
  const promedio = X[0].map((_, j) => media(X.map(x => x[j])));
  const x = prep.transformar(fila);
  const pesos = prep.nombres.map(n => modelo.pesos[n]);
  const contribuciones = prep.nombres.map((n, j) => ({ variable: n, aporte: pesos[j] * (x[j] - promedio[j]) }))
    .filter(c => Math.abs(c.aporte) > 1e-9).sort((a, b) => Math.abs(b.aporte) - Math.abs(a.aporte));
  const logit = v => modelo.sesgo + v.reduce((s, xi, j) => s + xi * pesos[j], 0);
  return { contribuciones, logitFila: logit(x), logitPromedio: logit(promedio) };
}
