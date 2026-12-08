// Modelo de carga (contrato ENG-009 de la fase 37). Convierte supuestos por unidad
// (por ejemplo, por reserva) en carga simultánea por nivel de crecimiento. Es una
// función pura: no mide nada. Si algún dato es un supuesto, el resultado se marca como
// proyección sintética para que nadie lo confunda con una medición.

const FUENTES = new Set(['supuesto', 'medido']);

// Un dato del modelo lleva su valor y de dónde sale; sin fuente se rechaza.
function dato(entrada, nombre, { fraccion = false } = {}) {
  if (!entrada || typeof entrada !== 'object' || !FUENTES.has(entrada.fuente))
    throw Object.assign(new Error(`${nombre}: falta la fuente (supuesto o medido)`), { code: 'LOAD_SOURCE_REQUIRED' });
  const v = entrada.valor;
  if (!Number.isFinite(v) || v < 0 || (fraccion && v > 1))
    throw Object.assign(new Error(`${nombre}: valor inválido ${v}`), { code: 'LOAD_VALUE_INVALID' });
  return entrada;
}

// Proyecta la carga de cada nivel. Distingue cuentas registradas de usuarios
// simultáneos: el sistema sufre por los simultáneos, no por las cuentas.
export function proyectarCarga(escenario) {
  const { niveles, roles, bytesPorUnidad } = escenario ?? {};
  if (!Array.isArray(niveles) || !niveles.length)
    throw Object.assign(new Error('Faltan niveles de crecimiento'), { code: 'LOAD_LEVELS_REQUIRED' });
  if (!roles || !Object.keys(roles).length)
    throw Object.assign(new Error('Faltan roles'), { code: 'LOAD_ROLES_REQUIRED' });
  // Los niveles deben crecer: un nivel con menos unidades que el anterior suele ser un error de captura.
  niveles.forEach((n, i) => {
    if (!Number.isSafeInteger(n.unidades) || n.unidades < 1 || (i && n.unidades <= niveles[i - 1].unidades))
      throw Object.assign(new Error(`Nivel ${n.id}: las unidades deben ser enteras y crecientes`), { code: 'LOAD_LEVELS_NOT_INCREASING' });
  });
  const usados = [];
  const leer = (entrada, nombre, opciones) => { const d = dato(entrada, nombre, opciones); usados.push(d.fuente); return d.valor; };
  const porRol = Object.entries(roles).map(([rol, r]) => ({
    rol,
    cuentas: leer(r.cuentasPorUnidad, `${rol}.cuentasPorUnidad`),
    simultaneos: leer(r.simultaneosPico, `${rol}.simultaneosPico`, { fraccion: true }),
    opsMin: leer(r.operacionesPorMinuto, `${rol}.operacionesPorMinuto`),
    escritura: leer(r.fraccionEscritura, `${rol}.fraccionEscritura`, { fraccion: true }),
    escuchas: leer(r.escuchasPorSesion, `${rol}.escuchasPorSesion`),
  }));
  const bytes = leer(bytesPorUnidad, 'bytesPorUnidad');
  const sintetica = usados.includes('supuesto');

  const resultado = niveles.map(n => {
    const roles = Object.fromEntries(porRol.map(r => {
      const simultaneos = Math.ceil(n.unidades * r.cuentas * r.simultaneos);
      const operacionesPorSegundo = simultaneos * r.opsMin / 60;
      return [r.rol, {
        cuentas: n.unidades * r.cuentas,
        simultaneos,
        operacionesPorSegundo: redondear(operacionesPorSegundo),
        escriturasPorSegundo: redondear(operacionesPorSegundo * r.escritura),
        escuchas: simultaneos * r.escuchas,
      }];
    }));
    const suma = campo => redondear(Object.values(roles).reduce((t, r) => t + r[campo], 0));
    return {
      id: n.id, nombre: n.nombre, unidades: n.unidades, roles,
      total: {
        simultaneos: suma('simultaneos'),
        // Cada sesión simultánea mantiene una conexión abierta con la base.
        conexiones: suma('simultaneos'),
        operacionesPorSegundo: suma('operacionesPorSegundo'),
        escriturasPorSegundo: suma('escriturasPorSegundo'),
        escuchas: suma('escuchas'),
        bytes: n.unidades * bytes,
      },
    };
  });
  return { marca: sintetica ? 'PROYECCION_SINTETICA' : 'MODELO_MEDIDO', niveles: resultado };
}

const redondear = v => Math.round(v * 100) / 100;
