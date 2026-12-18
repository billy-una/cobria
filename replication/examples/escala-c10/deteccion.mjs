// Detección de abuso desde la bitácora. Registrar eventos no protege si nadie los mira:
// una regla cuenta eventos de un tipo en una ventana, agrupados por actor, ámbito o
// recurso, y emite una señal al alcanzar el umbral. Cada regla tiene dueño, porque una
// señal sin responsable no se atiende. Las señales se convierten en incidente solo con
// criterios declarados de severidad (SEV-1 es la más alta), y la magnitud se estima con
// ámbitos y recursos distintos tocados, sin copiar el contenido de los eventos.
//
// Funciones puras: el instante `ahora` se inyecta; no hay reloj oculto.

const CAMPOS = ['actor', 'ambito', 'recurso'];
const SEV = /^SEV-([1-9])$/;

// r: { id, evento, agruparPor, umbral, ventanaMs, dueno, distintos? }
export function validarRegla(r) {
  const faltan = ['id', 'evento', 'agruparPor', 'umbral', 'ventanaMs', 'dueno'].filter(c => r?.[c] === undefined || r?.[c] === null || r?.[c] === '');
  const problemas = [...faltan.map(c => `falta ${c}`)];
  if (!faltan.includes('agruparPor') && !CAMPOS.includes(r.agruparPor)) problemas.push('agruparPor desconocido');
  if (r?.distintos !== undefined && (!CAMPOS.includes(r.distintos) || r.distintos === r.agruparPor)) problemas.push('distintos inválido');
  if (!faltan.includes('umbral') && (!Number.isSafeInteger(r.umbral) || r.umbral < 1)) problemas.push('umbral no es entero positivo');
  if (!faltan.includes('ventanaMs') && (!Number.isSafeInteger(r.ventanaMs) || r.ventanaMs < 1)) problemas.push('ventanaMs no es entero positivo');
  if (problemas.length)
    throw Object.assign(new Error(`Regla de detección inválida (${r?.id ?? 'sin id'}): ${problemas.join(', ')}`), { code: 'DETECTION_RULE_INVALID', problemas });
  return r;
}

// eventos: [{ tipo, actor, ambito, recurso, en }] con `en` en milisegundos.
// Devuelve [{ regla, clave, conteo, desde, hasta }] ordenadas por regla y clave.
export function evaluar(eventos, reglas, ahora) {
  if (!Number.isFinite(ahora)) throw Object.assign(new Error('Falta el instante de evaluación'), { code: 'DETECTION_NOW_REQUIRED' });
  for (const e of eventos)
    if (!e?.tipo || !Number.isFinite(e?.en))
      throw Object.assign(new Error('Evento sin tipo o sin instante'), { code: 'DETECTION_EVENT_INVALID' });
  const senales = [];
  for (const regla of reglas.map(validarRegla)) {
    const grupos = new Map();
    for (const e of eventos) {
      if (e.tipo !== regla.evento || e.en < ahora - regla.ventanaMs || e.en > ahora) continue;
      const clave = e[regla.agruparPor];
      if (clave === undefined) continue;
      if (!grupos.has(clave)) grupos.set(clave, []);
      grupos.get(clave).push(e);
    }
    for (const [clave, grupo] of grupos) {
      const conteo = regla.distintos ? new Set(grupo.map(e => e[regla.distintos]).filter(v => v !== undefined)).size : grupo.length;
      if (conteo < regla.umbral) continue;
      const instantes = grupo.map(e => e.en);
      senales.push({ regla: regla.id, clave, conteo, desde: Math.min(...instantes), hasta: Math.max(...instantes) });
    }
  }
  return senales.sort((a, b) => a.regla.localeCompare(b.regla) || String(a.clave).localeCompare(String(b.clave)));
}

// criterios: [{ regla, sev: 'SEV-1'..'SEV-9' }]. Devuelve el incidente con la severidad
// más alta entre las señales que tienen criterio, o null si ninguna lo tiene.
export function declarar(senales, criterios) {
  if (!Array.isArray(criterios) || criterios.length === 0)
    throw Object.assign(new Error('Sin criterios de severidad no se declara un incidente'), { code: 'INCIDENT_CRITERIA_MISSING' });
  for (const c of criterios)
    if (!c?.regla || !SEV.test(c?.sev ?? ''))
      throw Object.assign(new Error(`Criterio inválido: ${c?.regla ?? '?'} ${c?.sev ?? '?'}`), { code: 'INCIDENT_CRITERIA_INVALID' });
  const nivel = sev => Number(SEV.exec(sev)[1]);
  let mejor = null;
  const reglas = new Set();
  const relevantes = [];
  for (const s of senales) {
    const c = criterios.filter(x => x.regla === s.regla).sort((a, b) => nivel(a.sev) - nivel(b.sev))[0];
    if (!c) continue;
    relevantes.push(s);
    reglas.add(s.regla);
    if (!mejor || nivel(c.sev) < nivel(mejor)) mejor = c.sev;
  }
  return mejor ? { sev: mejor, reglas: [...reglas].sort(), senales: relevantes } : null;
}

// Alcance de lo que tocó un actor en [desde, hasta]: listas de ámbitos y recursos
// distintos y el número de eventos. No copia detalle, cuerpo ni ningún otro campo.
export function magnitud(eventos, actor, desde, hasta) {
  if (!actor || !Number.isFinite(desde) || !Number.isFinite(hasta) || desde > hasta)
    throw Object.assign(new Error('La magnitud necesita actor y un intervalo válido'), { code: 'DETECTION_RANGE_INVALID' });
  const propios = eventos.filter(e => e.actor === actor && e.en >= desde && e.en <= hasta);
  const distintos = campo => [...new Set(propios.map(e => e[campo]).filter(v => v !== undefined))].sort();
  return { actor, desde, hasta, eventos: propios.length, ambitos: distintos('ambito'), recursos: distintos('recurso') };
}
