// Salida a producción y operación (contrato ENG-020). Salir a producción no es «subir el
// código»: es una decisión de personas, apoyada en puertas con evidencia y en la aceptación
// de quienes usarán el sistema. Después de salir hay acompañamiento con puntos de control, y
// cuando algo falla, una guía por síntoma para incidentes y otra para soporte.
// Este módulo revisa la estructura y la evidencia; no reemplaza a las personas que deciden.

const error = (code, message, extra = {}) => Object.assign(new Error(message), { code, ...extra });

// ------------------------------------------------------------------------------ Puertas

// Cada puerta avanza en orden y cada paso exige su propia evidencia.
export const ESTADOS_PUERTA = ['pendiente', 'documentada', 'probada-staging', 'en-produccion'];
const EVIDENCIA_PUERTA = {
  documentada: { tipo: 'documento' },
  'probada-staging': { tipo: 'prueba', ambiente: 'staging' },
  'en-produccion': { tipo: 'verificacion', ambiente: 'produccion' },
};

/** Lista de puertas: id único, responsable y si es crítica para salir. */
export function crearPuertas(puertas) {
  const ids = new Set();
  return puertas.map(p => {
    if (!p.id || !p.nombre || !p.responsable) throw error('GATE_FIELDS_REQUIRED', 'Cada puerta necesita id, nombre y responsable');
    if (ids.has(p.id)) throw error('GATE_DUPLICATED', `Puerta repetida: ${p.id}`);
    ids.add(p.id);
    return { critica: true, estado: 'pendiente', evidencias: [], ...structuredClone(p) };
  });
}

/** Avanza una puerta un paso. Una evidencia sintética nunca marca una puerta en producción. */
export function avanzarPuerta(puerta, nuevo, evidencia) {
  const de = ESTADOS_PUERTA.indexOf(puerta.estado), a = ESTADOS_PUERTA.indexOf(nuevo);
  if (a !== de + 1) throw error('GATE_STATE_SKIP', `${puerta.id}: de ${puerta.estado} solo se pasa a ${ESTADOS_PUERTA[de + 1] ?? 'ninguno'}`);
  const pide = EVIDENCIA_PUERTA[nuevo];
  if (!evidencia?.referencia || !evidencia?.fecha || evidencia.tipo !== pide.tipo || (pide.ambiente && evidencia.ambiente !== pide.ambiente))
    throw error('GATE_EVIDENCE_REQUIRED', `${puerta.id}: pasar a ${nuevo} exige evidencia «${pide.tipo}»${pide.ambiente ? ` en ${pide.ambiente}` : ''} con referencia y fecha`);
  if (nuevo === 'en-produccion' && evidencia.sintetica)
    throw error('GATE_SYNTHETIC_EVIDENCE', `${puerta.id}: una prueba sintética no demuestra que algo funciona en producción`);
  return { ...structuredClone(puerta), estado: nuevo, evidencias: [...puerta.evidencias, structuredClone(evidencia)] };
}

// ---------------------------------------------------------------------------- Aceptación

export const RESULTADOS_ACEPTACION = ['aprobado', 'con-observaciones', 'rechazado'];

/** Una aceptación por persona y escenario. La persona se identifica con un seudónimo y su rol. */
export function registrarAceptacion(escenarios, registro) {
  const { persona, rol, escenario, resultado, fecha } = registro;
  if (!persona || !rol || !fecha) throw error('ACCEPTANCE_FIELDS_REQUIRED', 'La aceptación necesita persona, rol y fecha');
  const e = escenarios.find(x => x.id === escenario);
  if (!e) throw error('ACCEPTANCE_SCENARIO_UNKNOWN', `Escenario no declarado: ${escenario}`);
  if (!RESULTADOS_ACEPTACION.includes(resultado)) throw error('ACCEPTANCE_RESULT_INVALID', `Resultado desconocido: ${resultado}`);
  if (resultado !== 'aprobado' && !registro.observaciones) throw error('ACCEPTANCE_NOTES_REQUIRED', 'Un resultado distinto de aprobado explica qué falló');
  if (!e.roles.includes(rol)) throw error('ACCEPTANCE_ROLE_UNEXPECTED', `El escenario ${escenario} lo aceptan ${e.roles.join(', ')}`);
  return structuredClone(registro);
}

/** Estado de cada escenario: cubierto si cada rol requerido lo aprobó y nadie lo rechazó. */
export function resumenAceptacion(escenarios, registros) {
  return escenarios.map(e => {
    const propios = registros.filter(r => r.escenario === e.id);
    const rechazado = propios.some(r => r.resultado === 'rechazado');
    const faltan = e.roles.filter(rol => !propios.some(r => r.rol === rol && r.resultado !== 'rechazado'));
    const observaciones = propios.filter(r => r.resultado === 'con-observaciones').map(r => r.observaciones);
    const estado = rechazado ? 'rechazado' : faltan.length ? 'pendiente' : observaciones.length ? 'con-observaciones' : 'aprobado';
    return { escenario: e.id, critico: e.critico !== false, estado, faltan, observaciones };
  });
}

// ------------------------------------------------------------------------------ Decisión

// Estados declarados de la decisión. Los tres primeros no salen.
export const DECISIONES = ['no-salir', 'bloqueado-interno', 'bloqueado-externo', 'salir-con-restricciones', 'listo'];
const NIVEL = { 'no-salir': 0, 'bloqueado-interno': 0, 'bloqueado-externo': 0, 'salir-con-restricciones': 1, listo: 2 };

/** Calcula la decisión más alta que permite la evidencia y revisa la propuesta de las personas.
 *  Salir no exige puertas «en producción» (eso se verifica después), sí probadas en staging. */
export function decidirSalida({ puertas, aceptacion, bloqueos = [], restricciones = [], propuesta, decide, fecha }) {
  if (!DECISIONES.includes(propuesta)) throw error('DECISION_STATE_UNKNOWN', `Decisión no declarada: ${propuesta}`);
  if (!decide || !fecha) throw error('DECISION_FIELDS_REQUIRED', 'La decisión la firma una persona con fecha');
  const motivos = [];
  const probada = p => ESTADOS_PUERTA.indexOf(p.estado) >= ESTADOS_PUERTA.indexOf('probada-staging');
  for (const p of puertas.filter(p => !probada(p))) motivos.push(`${p.critica ? 'Puerta crítica' : 'Puerta'} ${p.id} en ${p.estado}`);
  for (const a of aceptacion.filter(a => a.estado !== 'aprobado')) motivos.push(`Escenario ${a.escenario} ${a.estado}`);
  for (const b of bloqueos) motivos.push(`Bloqueo ${b.tipo}: ${b.descripcion}`);

  let permitida;
  if (bloqueos.some(b => b.tipo === 'externo')) permitida = 'bloqueado-externo';
  else if (bloqueos.some(b => b.tipo === 'interno')) permitida = 'bloqueado-interno';
  else if (puertas.some(p => p.critica && !probada(p)) || aceptacion.some(a => a.critico && ['pendiente', 'rechazado'].includes(a.estado)))
    permitida = 'no-salir';
  else if (motivos.length) permitida = 'salir-con-restricciones';
  else permitida = 'listo';

  if (NIVEL[propuesta] > NIVEL[permitida])
    throw error('DECISION_EXCEEDS_EVIDENCE', `Se propuso «${propuesta}» y la evidencia permite «${permitida}»`, { permitida, motivos });
  if (propuesta === 'salir-con-restricciones' && !restricciones.length)
    throw error('DECISION_RESTRICTIONS_REQUIRED', 'Salir con restricciones exige escribirlas: qué no se usa y quién lo sabe');
  return { decision: propuesta, permitida, motivos, restricciones: structuredClone(restricciones), decide, fecha };
}

// ------------------------------------------------------------------------- Acompañamiento

const HORA = 3_600_000;
export const PUNTOS_POR_OMISION = [{ id: '1h', despuesMs: HORA }, { id: '24h', despuesMs: 24 * HORA },
  { id: '72h', despuesMs: 72 * HORA }, { id: '7d', despuesMs: 168 * HORA }];

/** Puntos de control después de salir. `revisar` registra quién miró qué; `pendientes`
 *  muestra los vencidos sin registro. El reloj se inyecta. */
export function crearAcompanamiento({ salidaEn, puntos = PUNTOS_POR_OMISION, reloj = Date.now }) {
  const registros = new Map();
  return {
    revisar(id, { quien, hallazgos = [] }) {
      const punto = puntos.find(p => p.id === id);
      if (!punto) throw error('CHECKPOINT_UNKNOWN', `Punto desconocido: ${id}`);
      if (reloj() < salidaEn + punto.despuesMs) throw error('CHECKPOINT_TOO_EARLY', `El punto ${id} todavía no llega`);
      if (!quien) throw error('CHECKPOINT_REVIEWER_REQUIRED', 'Cada punto lo revisa una persona');
      registros.set(id, { id, quien, hallazgos: [...hallazgos], en: reloj() });
    },
    pendientes: () => puntos.filter(p => reloj() >= salidaEn + p.despuesMs && !registros.has(p.id)).map(p => p.id),
    registros: () => [...registros.values()].map(r => structuredClone(r)),
  };
}

// ----------------------------------------------------------------------------- Incidentes

/** Prioridad por impacto, no por quién se queja más fuerte. */
export function clasificarIncidente({ dineroODatosIncorrectos = false, todosSinServicio = false, funcionPrincipalCaida = false, hayAlternativa = false }) {
  if (dineroODatosIncorrectos || todosSinServicio) return 'P0';
  if (funcionPrincipalCaida && !hayAlternativa) return 'P1';
  if (funcionPrincipalCaida) return 'P2';
  return 'P3';
}

/** Guía por síntoma: lo que ve la persona, no el nombre interno del módulo. */
export const GUIA_POR_SINTOMA = Object.freeze([
  { sintoma: 'venta cobrada sin confirmación', impacto: { dineroODatosIncorrectos: true },
    primeraAccion: 'Conciliar pagos contra el corte del proveedor y abrir un caso por cada diferencia',
    reunir: ['referencia del pago', 'hora aproximada', 'monto y moneda'] },
  { sintoma: 'no se pueden reservar visitas', impacto: { funcionPrincipalCaida: true },
    primeraAccion: 'Revisar el atraso de la cola y las retenciones vencidas sin liberar',
    reunir: ['salida afectada', 'mensaje que aparece', 'traceId si se muestra'] },
  { sintoma: 'el informe diario muestra el día anterior', impacto: {},
    primeraAccion: 'Comprobar la zona horaria declarada del negocio en la pasada',
    reunir: ['fecha del informe', 'zona horaria del negocio'] },
]);

/** Bitácora de un incidente. Se abre con lo observable; se cierra solo con causa, decisión y prueba. */
export function crearBitacora({ reloj = Date.now } = {}) {
  const incidentes = new Map();
  let siguiente = 1;
  return {
    abrir({ sintoma, errorObservable, impacto }) {
      if (!sintoma || !errorObservable) throw error('INCIDENT_FIELDS_REQUIRED', 'Un incidente se abre con síntoma y error observable');
      const id = `INC-${String(siguiente++).padStart(3, '0')}`;
      incidentes.set(id, { id, sintoma, errorObservable, impacto: { ...impacto }, prioridad: clasificarIncidente(impacto ?? {}), abiertoEn: reloj(), estado: 'abierto' });
      return id;
    },
    cerrar(id, { causa, decision, prueba }) {
      const i = incidentes.get(id);
      if (!i) throw error('INCIDENT_UNKNOWN', `No existe ${id}`);
      const faltan = Object.entries({ causa, decision, prueba }).filter(([, v]) => !v).map(([k]) => k);
      if (faltan.length) throw error('INCIDENT_CLOSE_INCOMPLETE', `${id} no se cierra sin ${faltan.join(', ')}`, { faltan });
      Object.assign(i, { causa, decision, prueba, estado: 'cerrado', cerradoEn: reloj() });
    },
    ver: id => structuredClone(incidentes.get(id)),
  };
}

// -------------------------------------------------------------------------------- Soporte

const DATOS_MINIMOS = ['rol', 'queEsperaba', 'quePaso', 'cuando', 'donde'];
// Soporte nunca pide estos datos. Si alguien los ofrece, no se guardan.
const PROHIBIDOS = /^(contrasena|password|clave|token|codigo(Verificacion|Mfa)?|pin|tarjeta|cvv)$/i;

/** Un caso de soporte con los datos mínimos y sin secretos. */
export function abrirCaso(datos) {
  const prohibidos = Object.keys(datos).filter(k => PROHIBIDOS.test(k));
  if (prohibidos.length) throw error('SUPPORT_SECRET_REQUESTED', `Soporte nunca pide ni guarda: ${prohibidos.join(', ')}`);
  const faltan = DATOS_MINIMOS.filter(k => !datos[k]);
  if (faltan.length) throw error('SUPPORT_FIELDS_REQUIRED', `Faltan datos del caso: ${faltan.join(', ')}`, { faltan });
  return structuredClone(datos);
}
