// Árbol de decisión: preguntar «¿esta medida es menor que tal valor?» y separar los casos,
// eligiendo en cada paso la pregunta que más reduce la entropía (el desorden de las
// etiquetas). Se detiene por profundidad o cuando un grupo ya es puro. Sin límite, aprende
// el entrenamiento de memoria.
export function entropia(etiquetas) {
  const n = etiquetas.length, cuentas = new Map();
  for (const e of etiquetas) cuentas.set(e, (cuentas.get(e) ?? 0) + 1);
  return [...cuentas.values()].reduce((s, c) => s - (c / n) * Math.log2(c / n), 0);
}

const mayoria = filas => { const c = new Map(); for (const f of filas) c.set(f.clase, (c.get(f.clase) ?? 0) + 1); return [...c].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])))[0][0]; };

export function construir(filas, { profundidad = 3, minimo = 2 } = {}) {
  const etiquetas = filas.map(f => f.clase);
  if (profundidad === 0 || filas.length < minimo || entropia(etiquetas) === 0) return { hoja: mayoria(filas), n: filas.length };
  let mejor = null;
  for (let j = 0; j < filas[0].x.length; j++)
    for (const corte of [...new Set(filas.map(f => f.x[j]))].sort((a, b) => a - b).slice(1)) {
      const izq = filas.filter(f => f.x[j] < corte), der = filas.filter(f => f.x[j] >= corte);
      const restante = (izq.length * entropia(izq.map(f => f.clase)) + der.length * entropia(der.map(f => f.clase))) / filas.length;
      const ganancia = entropia(etiquetas) - restante;
      if (!mejor || ganancia > mejor.ganancia) mejor = { j, corte, ganancia, izq, der };
    }
  if (!mejor || mejor.ganancia <= 0) return { hoja: mayoria(filas), n: filas.length };
  return { variable: mejor.j, corte: mejor.corte, ganancia: mejor.ganancia,
    menor: construir(mejor.izq, { profundidad: profundidad - 1, minimo }), mayorOIgual: construir(mejor.der, { profundidad: profundidad - 1, minimo }) };
}

export function predecir(arbol, x) {
  return 'hoja' in arbol ? arbol.hoja : predecir(x[arbol.variable] < arbol.corte ? arbol.menor : arbol.mayorOIgual, x);
}
