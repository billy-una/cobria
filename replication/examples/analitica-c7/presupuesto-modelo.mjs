// Un modelo de lenguaje dentro del producto (contrato ENG-035). La función declara su
// conjunto de prueba, el modelo y el tokenizador con versión fija, el costo y la latencia
// por solicitud con tope, y una prueba de conformidad que se repite al cambiar de
// proveedor o de versión. Un juez automático se valida antes contra personas.
// El taller NO llama a ningún modelo real: `crearModeloSimulado` es un doble de prueba
// determinista y así se declara. Precios y latencias son supuestos didácticos.
const error = (code, message, extra = {}) => Object.assign(new Error(message), { code, ...extra });

const FIJADA = /^[\w.-]+@[\w.-]+$/;

export function declararFuncion(f) {
  for (const campo of ['modelo', 'tokenizador'])
    if (!FIJADA.test(f?.[campo] ?? '') || /@(latest|ultima|estable)$/i.test(f[campo]))
      throw error('LLM_VERSION_NOT_PINNED', `${campo} debe fijar versión: nombre@versión, nunca «latest»`, { campo });
  if (!Array.isArray(f.conjuntoDePrueba) || f.conjuntoDePrueba.length < 5) throw error('LLM_TEST_SET_REQUIRED', 'La función necesita su propio conjunto de prueba, de al menos 5 casos');
  const p = f.precios;
  if (!p || !(p.entradaPorMillon >= 0) || !(p.salidaPorMillon >= 0) || !p.fuente || !p.fecha || typeof p.supuesto !== 'boolean')
    throw error('LLM_PRICE_UNSOURCED', 'Cada precio dice cuánto, de dónde salió, de qué fecha es y si es un supuesto');
  if (!(f.topeCostoPorSolicitud > 0) || !(f.topeLatenciaP95Ms > 0)) throw error('LLM_BUDGET_REQUIRED', 'Declare tope de costo por solicitud y de latencia p95');
  return Object.freeze(structuredClone(f));
}

/** Costo de una solicitud: entrada + salida; la parte de la entrada que reutiliza un
 *  prefijo en caché se cobra con descuento. */
export function costoSolicitud({ tokensEntrada, tokensSalida, tokensEnCache = 0 }, precios) {
  const enCache = Math.min(tokensEnCache, tokensEntrada);
  const factorCache = precios.factorCache ?? 0.1;
  return ((tokensEntrada - enCache) * precios.entradaPorMillon + enCache * precios.entradaPorMillon * factorCache + tokensSalida * precios.salidaPorMillon) / 1e6;
}

const percentil = (v, q) => { const o = [...v].sort((a, b) => a - b); return o[Math.min(o.length - 1, Math.ceil(q * o.length) - 1)]; };

/** Revisa registros reales de uso contra los topes: costo por solicitud (máximo y p95),
 *  latencia total p95 y tiempo al primer token p95. */
export function revisarPresupuesto(funcion, registros) {
  if (!registros.length) throw error('LLM_NO_USAGE', 'No hay registros de uso para revisar');
  const costos = registros.map(r => costoSolicitud(r, funcion.precios));
  const r = {
    solicitudes: registros.length,
    costoMedio: costos.reduce((s, x) => s + x, 0) / costos.length,
    costoP95: percentil(costos, 0.95),
    latenciaP50: percentil(registros.map(x => x.latenciaMs), 0.5),
    latenciaP95: percentil(registros.map(x => x.latenciaMs), 0.95),
    primerTokenP95: percentil(registros.map(x => x.primerTokenMs), 0.95),
  };
  const alertas = [];
  if (r.costoP95 > funcion.topeCostoPorSolicitud) alertas.push('costo-p95-sobre-tope');
  if (r.latenciaP95 > funcion.topeLatenciaP95Ms) alertas.push('latencia-p95-sobre-tope');
  return { ...r, alertas, dentro: alertas.length === 0 };
}

/** Doble de prueba determinista: responde con JSON {respuesta, citas} a partir de la
 *  evidencia. `defectos` permite reproducir fallos de un proveedor: inventar una cita o
 *  romper el formato con cierta frecuencia. No es un modelo de lenguaje. */
export function crearModeloSimulado({ nombre, inventaCita = 0, rompeFormato = 0, semilla = 1 }) {
  let s = semilla >>> 0;
  const azar = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return {
    nombre,
    async responder({ pregunta, evidencia }) {
      if (azar() < rompeFormato) return { texto: `Respuesta: ${pregunta}` };
      const citas = evidencia.filter(e => pregunta.toLowerCase().split(/\s+/).some(p => p.length > 3 && e.texto.toLowerCase().includes(p))).map(e => e.id);
      if (azar() < inventaCita) citas.push('doc-inexistente');
      return { texto: JSON.stringify(citas.length ? { respuesta: 'Según la evidencia citada.', citas } : { respuesta: null, citas: [], abstencion: true }) };
    },
  };
}

/** Conformidad: comprobaciones deterministas por caso (JSON válido, citas solo de la
 *  evidencia entregada, abstención cuando no hay evidencia), repetidas para ver la
 *  variación entre ejecuciones. Se repite al cambiar de proveedor o de versión. */
export async function pruebaDeConformidad(modelo, casos, { repeticiones = 5, minimo = 1 } = {}) {
  const porCaso = [];
  for (const c of casos) {
    let pasan = 0; const fallos = new Set();
    for (let i = 0; i < repeticiones; i++) {
      const { texto } = await modelo.responder(c);
      let salida;
      try { salida = JSON.parse(texto); } catch { fallos.add('formato'); continue; }
      const permitidas = new Set(c.evidencia.map(e => e.id));
      if (!Array.isArray(salida.citas) || salida.citas.some(id => !permitidas.has(id))) { fallos.add('cita-fuera-de-evidencia'); continue; }
      if (c.debeAbstenerse && !salida.abstencion) { fallos.add('no-se-abstuvo'); continue; }
      if (!c.debeAbstenerse && !salida.citas.length) { fallos.add('sin-citas'); continue; }
      pasan++;
    }
    porCaso.push({ id: c.id, tasa: pasan / repeticiones, fallos: [...fallos] });
  }
  const tasa = porCaso.reduce((s, x) => s + x.tasa, 0) / porCaso.length;
  return { modelo: modelo.nombre, tasa, porCaso, conforme: porCaso.every(x => x.tasa >= minimo) };
}

/** Cambiar de proveedor o de versión exige que el candidato pase la conformidad. */
export async function cambiarModelo(funcion, candidato, { version, ...opciones }) {
  if (!FIJADA.test(version ?? '')) throw error('LLM_VERSION_NOT_PINNED', 'El candidato también fija versión');
  const r = await pruebaDeConformidad(candidato, funcion.conjuntoDePrueba, opciones);
  if (!r.conforme) throw error('LLM_CONFORMANCE_FAILED', `${candidato.nombre} no pasa la conformidad`, { resultado: r });
  return { ...funcion, modelo: version, conformidad: r };
}

/** Juez automático validado contra personas: acuerdo y kappa de Cohen sobre los mismos
 *  casos. Por debajo del mínimo, el juez no se usa. Los juicios humanos declaran su origen;
 *  los de ejercicio sirven para probar el código, no para validar un juez real. */
export function validarJuez(automatico, humanos, { kappaMinimo = 0.6 } = {}) {
  if (!['personas', 'ejercicio'].includes(humanos.origen)) throw error('LLM_HUMAN_ORIGIN_REQUIRED', 'Los juicios humanos declaran su origen: personas o ejercicio');
  const ids = Object.keys(humanos.juicios);
  if (ids.length < 20 || ids.some(id => !(id in automatico))) throw error('LLM_JUDGE_SAMPLE_TOO_SMALL', 'Se necesitan al menos 20 casos juzgados por ambos');
  const etiquetas = [...new Set([...ids.map(id => humanos.juicios[id]), ...ids.map(id => automatico[id])])];
  const acuerdo = ids.filter(id => humanos.juicios[id] === automatico[id]).length / ids.length;
  const azar = etiquetas.reduce((s, e) => s + (ids.filter(id => humanos.juicios[id] === e).length / ids.length) * (ids.filter(id => automatico[id] === e).length / ids.length), 0);
  const kappa = azar === 1 ? 1 : (acuerdo - azar) / (1 - azar);
  return { acuerdo, kappa, usable: kappa >= kappaMinimo, soloEjercicio: humanos.origen === 'ejercicio' };
}

/** Embeddings: coseno, búsqueda exacta y una aproximada (hiperplanos al azar) cuyo
 *  recall frente a la exacta se mide en vez de suponerse. */
export const coseno = (a, b) => { let p = 0, na = 0, nb = 0; for (let i = 0; i < a.length; i++) { p += a[i] * b[i]; na += a[i] ** 2; nb += b[i] ** 2; } return p / Math.sqrt(na * nb); };
export function buscarExacto(vectores, consulta, k) {
  return vectores.map((v, i) => ({ i, s: coseno(v, consulta) })).sort((a, b) => b.s - a.s).slice(0, k).map(x => x.i);
}
export function crearIndiceAproximado(vectores, { planos = 8, semilla = 7 } = {}) {
  let s = semilla >>> 0;
  const azar = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 - 0.5; };
  const hiper = Array.from({ length: planos }, () => vectores[0].map(azar));
  const firma = v => hiper.map(h => (coseno(h, v) >= 0 ? 1 : 0)).join('');
  const cubetas = new Map();
  vectores.forEach((v, i) => { const f = firma(v); if (!cubetas.has(f)) cubetas.set(f, []); cubetas.get(f).push(i); });
  return {
    cubetas: cubetas.size,
    buscar(consulta, k) {
      const candidatos = cubetas.get(firma(consulta)) ?? [];
      return { revisados: candidatos.length, ids: candidatos.map(i => ({ i, s: coseno(vectores[i], consulta) })).sort((a, b) => b.s - a.s).slice(0, k).map(x => x.i) };
    },
  };
}
