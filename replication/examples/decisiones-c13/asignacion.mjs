// Asignar guías a salidas (contrato ENG-036). Cada salida necesita cierta cantidad de guías
// con un idioma; un guía no está en dos salidas a la misma hora y tiene un máximo por día.
// El objetivo: minimizar el costo (horas extra de guías de fuera). El buscador es exacto y
// pequeño; un verificador INDEPENDIENTE comprueba la factibilidad, y cuando no hay
// solución se explica por qué. El precio sombra dice cuánto valdría relajar una restricción.
const error = (code, message, extra = {}) => Object.assign(new Error(message), { code, ...extra });

const puede = (g, s) => g.idiomas.includes(s.idioma);
const guias = n => `${n} ${n === 1 ? 'guía' : 'guías'}`;

/** Verificador independiente: no comparte código con el buscador. Devuelve violaciones. */
export function verificar(problema, asignacion) {
  const violaciones = [];
  const porGuia = new Map(problema.guias.map(g => [g.id, []]));
  for (const s of problema.salidas) {
    const asignados = asignacion[s.id] ?? [];
    if (asignados.length !== s.necesita) violaciones.push(`${s.id}: necesita ${s.necesita} y tiene ${asignados.length}`);
    if (new Set(asignados).size !== asignados.length) violaciones.push(`${s.id}: un guía repetido`);
    for (const id of asignados) {
      const g = problema.guias.find(x => x.id === id);
      if (!g) { violaciones.push(`${s.id}: guía desconocido ${id}`); continue; }
      if (!puede(g, s)) violaciones.push(`${s.id}: ${id} no habla ${s.idioma}`);
      porGuia.get(id).push(s);
    }
  }
  for (const g of problema.guias) {
    const salidas = porGuia.get(g.id);
    if (salidas.length > g.maximo) violaciones.push(`${g.id}: ${salidas.length} salidas y su máximo es ${g.maximo}`);
    const horas = salidas.map(s => s.hora);
    if (new Set(horas).size !== horas.length) violaciones.push(`${g.id}: dos salidas a la misma hora`);
  }
  return violaciones;
}

export const costoDe = (problema, asignacion) => Object.values(asignacion).flat().reduce((s, id) => s + problema.guias.find(g => g.id === id).costo, 0);

/** Explica la ausencia de solución con certificados simples que se pueden comprobar a mano. */
export function explicarInfactible(problema) {
  const motivos = [];
  for (const s of problema.salidas) {
    const aptos = problema.guias.filter(g => puede(g, s));
    if (aptos.length < s.necesita) motivos.push(`${s.id} necesita ${guias(s.necesita)} con ${s.idioma} y solo hay ${aptos.length}`);
  }
  for (const hora of [...new Set(problema.salidas.map(s => s.hora))]) {
    for (const idioma of [...new Set(problema.salidas.map(s => s.idioma))]) {
      const necesitan = problema.salidas.filter(s => s.hora === hora && s.idioma === idioma).reduce((n, s) => n + s.necesita, 0);
      const hay = problema.guias.filter(g => g.idiomas.includes(idioma)).length;
      if (necesitan > hay) motivos.push(`a las ${hora} se necesitan ${guias(necesitan)} con ${idioma} a la vez y solo hay ${hay}`);
    }
  }
  const necesitanTotal = problema.salidas.reduce((n, s) => n + s.necesita, 0), capacidad = problema.guias.reduce((n, g) => n + g.maximo, 0);
  if (necesitanTotal > capacidad) motivos.push(`el día necesita ${necesitanTotal} turnos de guía y la capacidad total es ${capacidad}`);
  return motivos.length ? motivos : ['ninguna condición simple explica la falta de solución: la combinación de restricciones la impide'];
}

/** Búsqueda exacta con poda por costo. Didáctica: para problemas grandes se usa un
 *  solucionador de programación entera. */
export function asignar(problema) {
  const slots = problema.salidas.flatMap(s => Array.from({ length: s.necesita }, () => s));
  const carga = new Map(problema.guias.map(g => [g.id, { n: 0, horas: new Set() }]));
  const actual = Object.fromEntries(problema.salidas.map(s => [s.id, []]));
  let mejor = null, mejorCosto = Infinity, nodos = 0;
  const ordenados = [...problema.guias].sort((a, b) => a.costo - b.costo || a.id.localeCompare(b.id));
  (function paso(i, costo) {
    nodos++;
    if (costo >= mejorCosto) return;
    if (i === slots.length) { mejor = structuredClone(actual); mejorCosto = costo; return; }
    const s = slots[i];
    for (const g of ordenados) {
      const c = carga.get(g.id);
      if (!puede(g, s) || c.n >= g.maximo || c.horas.has(s.hora) || actual[s.id].includes(g.id)) continue;
      // Simetría: dentro de una salida, los guías van en orden para no repetir combinaciones.
      if (actual[s.id].length && actual[s.id].at(-1).localeCompare(g.id) > 0) continue;
      c.n++; c.horas.add(s.hora); actual[s.id].push(g.id);
      paso(i + 1, costo + g.costo);
      c.n--; c.horas.delete(s.hora); actual[s.id].pop();
    }
  })(0, 0);
  if (!mejor) throw error('ASSIGNMENT_INFEASIBLE', 'No hay asignación que cumpla todas las restricciones', { motivos: explicarInfactible(problema) });
  const violaciones = verificar(problema, mejor);
  if (violaciones.length) throw error('ASSIGNMENT_VERIFIER_DISAGREES', 'El verificador independiente rechaza la solución', { violaciones });
  return { asignacion: mejor, costo: mejorCosto, nodos };
}

/** Precio sombra empírico: cuánto baja el costo óptimo si un guía tuviera una salida más
 *  en su máximo. Cero significa que esa restricción no está limitando. */
export function precioSombra(problema, guiaId) {
  const base = asignar(problema).costo;
  const relajado = { ...problema, guias: problema.guias.map(g => (g.id === guiaId ? { ...g, maximo: g.maximo + 1 } : g)) };
  return base - asignar(relajado).costo;
}
