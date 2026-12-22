// ¿La consulta usa su índice? (contrato ENG-036). Una consulta frecuente que recorre la
// colección entera funciona con 100 reservas y se arrastra con un millón. El planificador
// de este almacén didáctico dice qué hará; la regla exige índice para lo frecuente.
const error = (code, message, extra = {}) => Object.assign(new Error(message), { code, ...extra });

export function crearColeccion(filas) {
  const indices = new Map();
  return {
    crearIndice(campos) {
      const clave = campos.join(',');
      const mapa = new Map();
      for (const f of filas) { const k = campos.map(c => f[c]).join('|'); if (!mapa.has(k)) mapa.set(k, []); mapa.get(k).push(f); }
      indices.set(clave, { campos, mapa });
    },
    /** Plan: un índice sirve si sus campos son un prefijo de los campos con igualdad. */
    planificar(filtro) {
      const campos = Object.keys(filtro);
      const usable = [...indices.values()].filter(ix => ix.campos.every((c, i) => campos[i] === c || campos.includes(c)) && ix.campos.every(c => c in filtro))
        .sort((a, b) => b.campos.length - a.campos.length)[0];
      return usable ? { tipo: 'indice', indice: usable.campos.join(','), revisa: usable.mapa.get(usable.campos.map(c => filtro[c]).join('|'))?.length ?? 0 } : { tipo: 'recorrido-completo', revisa: filas.length };
    },
    buscar(filtro) {
      const plan = this.planificar(filtro);
      const candidatas = plan.tipo === 'indice' ? indices.get(plan.indice).mapa.get(plan.indice.split(',').map(c => filtro[c]).join('|')) ?? [] : filas;
      return { plan, filas: candidatas.filter(f => Object.entries(filtro).every(([k, v]) => f[k] === v)) };
    },
  };
}

/** Revisión antes de salir: cada consulta frecuente declarada debe usar un índice. */
export function exigirIndices(coleccion, consultasFrecuentes) {
  const sinIndice = consultasFrecuentes.filter(c => coleccion.planificar(c.filtro).tipo !== 'indice').map(c => c.nombre);
  if (sinIndice.length) throw error('QUERY_FULL_SCAN', `Consultas frecuentes sin índice: ${sinIndice.join(', ')}`, { sinIndice });
  return true;
}
