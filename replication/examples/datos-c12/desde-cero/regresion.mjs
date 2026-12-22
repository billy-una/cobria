// Regresión lineal simple, escrita dos veces: con la fórmula cerrada y con descenso de
// gradiente. Las dos llegan al mismo lugar; la segunda es la idea que usan casi todos los
// modelos que no tienen fórmula. Didáctico, sin optimizar.
const media = v => v.reduce((s, x) => s + x, 0) / v.length;

/** y ≈ a + b·x por mínimos cuadrados: b = cov(x, y) / var(x). */
export function ajustarRecta(xs, ys) {
  const mx = media(xs), my = media(ys);
  const cov = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0);
  const varx = xs.reduce((s, x) => s + (x - mx) ** 2, 0);
  if (varx === 0) throw Object.assign(new Error('Todas las x son iguales: no hay pendiente que estimar'), { code: 'SCRATCH_NO_VARIANCE' });
  const b = cov / varx;
  return { a: my - b * mx, b };
}

/** Proporción de la variación de y que explica la recta (R²). */
export function r2(xs, ys, { a, b }) {
  const my = media(ys);
  const residuos = ys.reduce((s, y, i) => s + (y - (a + b * xs[i])) ** 2, 0);
  const total = ys.reduce((s, y) => s + (y - my) ** 2, 0);
  return 1 - residuos / total;
}

/** Lo mismo con descenso de gradiente: mover a y b un paso en contra de la pendiente del error. */
export function descensoDeGradiente(xs, ys, { paso = 0.01, iteraciones = 5000 } = {}) {
  let a = 0, b = 0;
  const historia = [];
  for (let it = 0; it < iteraciones; it++) {
    let ga = 0, gb = 0, ecm = 0;
    xs.forEach((x, i) => { const e = a + b * x - ys[i]; ga += e; gb += e * x; ecm += e * e; });
    if (it % 1000 === 0) historia.push(ecm / xs.length);
    a -= paso * 2 * ga / xs.length;
    b -= paso * 2 * gb / xs.length;
  }
  return { a, b, historia };
}
