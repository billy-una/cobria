// k-medias: agrupar puntos sin etiquetas. Se eligen k centros, cada punto va al más cercano,
// cada centro se mueve al promedio de sus puntos, y se repite hasta que nada cambia. El
// resultado depende de dónde se empieza: por eso la semilla es explícita.
import { crearAzar } from '../azar.mjs';

const d2 = (p, q) => p.reduce((s, x, i) => s + (x - q[i]) ** 2, 0);
const masCercano = (p, centros) => centros.reduce((m, c, i) => (d2(p, c) < d2(p, centros[m]) ? i : m), 0);

export function kmedias(puntos, k, { semilla, maxIteraciones = 100 } = {}) {
  const azar = crearAzar(semilla);
  // Inicio: k puntos distintos al azar.
  const indices = new Set();
  while (indices.size < k) indices.add(Math.floor(azar.siguiente() * puntos.length));
  let centros = [...indices].map(i => [...puntos[i]]);
  let asignacion = [], inercias = [];
  for (let it = 0; it < maxIteraciones; it++) {
    const nueva = puntos.map(p => masCercano(p, centros));
    inercias.push(puntos.reduce((s, p, i) => s + d2(p, centros[nueva[i]]), 0));
    if (nueva.every((g, i) => g === asignacion[i])) return { centros, asignacion, inercias, iteraciones: it };
    asignacion = nueva;
    centros = centros.map((c, g) => {
      const miembros = puntos.filter((_, i) => asignacion[i] === g);
      // Un grupo vacío conserva su centro en lugar de dividir por cero.
      return miembros.length ? c.map((_, j) => miembros.reduce((s, m) => s + m[j], 0) / miembros.length) : c;
    });
  }
  return { centros, asignacion, inercias, iteraciones: maxIteraciones };
}
