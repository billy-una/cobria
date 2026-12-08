// Arnés de prueba de carga local. Elige escenarios según su peso con una semilla fija,
// respeta un máximo de peticiones en vuelo y publica p50, p95 y p99 por escenario.
// Mide lo que corre en esta máquina: no predice capacidad, red ni latencia en la nube.

// Generador determinista: la misma semilla produce la misma secuencia de escenarios.
export function generador(semilla) {
  let s = semilla >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
}

// Percentil por rango más cercano, el mismo criterio que usa operacion-c6.
export function percentil(valores, p) {
  if (!valores.length) return null;
  const orden = [...valores].sort((a, b) => a - b);
  return orden[Math.max(0, Math.ceil(p * orden.length) - 1)];
}

export async function ejecutarPruebaCarga({ escenarios, solicitudes, concurrencia, semilla, reloj = () => performance.now() }) {
  if (!Array.isArray(escenarios) || !escenarios.length || escenarios.some(e => !e.nombre || !(e.peso > 0) || typeof e.operacion !== 'function'))
    throw Object.assign(new Error('Cada escenario necesita nombre, peso positivo y operación'), { code: 'LOADTEST_SCENARIO_INVALID' });
  if (!Number.isSafeInteger(solicitudes) || solicitudes < 1 || !Number.isSafeInteger(concurrencia) || concurrencia < 1 || !Number.isSafeInteger(semilla))
    throw Object.assign(new Error('Solicitudes, concurrencia y semilla deben ser enteros'), { code: 'LOADTEST_CONFIG_INVALID' });
  const azar = generador(semilla), pesoTotal = escenarios.reduce((t, e) => t + e.peso, 0);
  // Se decide de antemano qué escenario ejecuta cada solicitud, para que el orden no dependa del tiempo.
  const plan = Array.from({ length: solicitudes }, () => {
    let x = azar() * pesoTotal;
    return escenarios.find(e => (x -= e.peso) < 0) ?? escenarios.at(-1);
  });
  const datos = Object.fromEntries(escenarios.map(e => [e.nombre, { latencias: [], errores: 0 }]));
  let siguiente = 0, enVuelo = 0, maxEnVuelo = 0;
  const trabajador = async () => {
    while (siguiente < plan.length) {
      const e = plan[siguiente++];
      enVuelo++; maxEnVuelo = Math.max(maxEnVuelo, enVuelo);
      const inicio = reloj();
      try { await e.operacion(); datos[e.nombre].latencias.push(reloj() - inicio); }
      catch { datos[e.nombre].errores++; }
      finally { enVuelo--; }
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrencia, solicitudes) }, trabajador));
  const r = v => (v === null ? null : Math.round(v * 1000) / 1000);
  return {
    semilla, solicitudes, concurrencia, maxEnVuelo,
    escenarios: Object.fromEntries(Object.entries(datos).map(([n, d]) => [n, {
      solicitudes: d.latencias.length + d.errores, errores: d.errores,
      p50: r(percentil(d.latencias, 0.5)), p95: r(percentil(d.latencias, 0.95)), p99: r(percentil(d.latencias, 0.99)),
    }])),
    limite: 'Medición local: no predice capacidad, red ni latencia en la nube.',
  };
}
