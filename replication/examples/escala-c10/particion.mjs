// Partición y límites del almacén (contrato ENG-010 de la fase 37). Responde tres
// preguntas antes de que el sistema falle: qué límite se alcanza primero, cuántas
// instancias hacen falta y a qué instancia va cada inquilino. Todo ocurre en memoria;
// no mide un motor real.
import { createHash } from 'node:crypto';

const RECURSOS = ['conexiones', 'escriturasPorSegundo', 'bytes'];

function limitesValidos(limites) {
  for (const r of RECURSOS) if (!Number.isFinite(limites?.[r]) || limites[r] <= 0)
    throw Object.assign(new Error(`Límite inválido: ${r}`), { code: 'PARTITION_LIMIT_INVALID' });
}

// Uso de cada recurso (carga / capacidad total) y cuál se agota primero.
export function evaluarLimites(carga, limites, instancias = 1) {
  limitesValidos(limites);
  if (!Number.isSafeInteger(instancias) || instancias < 1)
    throw Object.assign(new Error('Instancias inválidas'), { code: 'PARTITION_INSTANCES_INVALID' });
  const usos = Object.fromEntries(RECURSOS.map(r => [r, Math.round(carga[r] / (limites[r] * instancias) * 1000) / 1000]));
  const primero = RECURSOS.reduce((a, b) => (usos[b] > usos[a] ? b : a));
  return { instancias, usos, primero, excedido: usos[primero] > 1 };
}

// Instancias mínimas para que ningún recurso pase del uso objetivo (por ejemplo, 70 %).
// Supone que la carga se reparte de forma pareja; la clave caliente lo desmiente.
export function instanciasNecesarias(carga, limites, usoObjetivo = 0.7) {
  limitesValidos(limites);
  if (!(usoObjetivo > 0 && usoObjetivo <= 1))
    throw Object.assign(new Error('Uso objetivo inválido'), { code: 'PARTITION_TARGET_INVALID' });
  return Math.max(1, ...RECURSOS.map(r => Math.ceil(carga[r] / (limites[r] * usoObjetivo))));
}

// Un inquilino que por sí solo no cabe en una instancia no se arregla con más instancias:
// hay que repartir sus datos dentro de él (por año, por zona) o moverlos a otro almacén.
export function verificarInquilino(cargaInquilino, limites, usoObjetivo = 0.7) {
  const uso = evaluarLimites(cargaInquilino, limites, 1);
  if (uso.usos[uso.primero] > usoObjetivo)
    throw Object.assign(new Error(`El inquilino supera una instancia por ${uso.primero}`), { code: 'PARTITION_TENANT_TOO_LARGE', recurso: uso.primero });
  return uso;
}

// Enrutador estable: el mismo ámbito va siempre a la misma instancia. Un ámbito pesado
// puede reubicarse a mano. Una operación sin ámbito se rechaza: no existe la consulta
// «de todas las reservas» dentro de una instancia.
export function crearEnrutador({ instancias, reubicados = {} }) {
  if (!Number.isSafeInteger(instancias) || instancias < 1)
    throw Object.assign(new Error('Instancias inválidas'), { code: 'PARTITION_INSTANCES_INVALID' });
  for (const [ambito, i] of Object.entries(reubicados))
    if (!Number.isSafeInteger(i) || i < 0 || i >= instancias)
      throw Object.assign(new Error(`Reubicación fuera de rango: ${ambito}`), { code: 'PARTITION_INSTANCES_INVALID' });
  return {
    instancia(ambito) {
      if (typeof ambito !== 'string' || !ambito.trim())
        throw Object.assign(new Error('La operación necesita un ámbito'), { code: 'PARTITION_SCOPE_REQUIRED' });
      if (Object.hasOwn(reubicados, ambito)) return reubicados[ambito];
      // Los primeros 4 bytes de la huella reparten de forma pareja y no cambian entre procesos.
      return createHash('sha256').update(ambito).digest().readUInt32BE(0) % instancias;
    },
  };
}

// Claves calientes: las que concentran más de `cuota` del total de operaciones.
export function clavesCalientes(conteos, cuota = 0.2) {
  const entradas = Object.entries(conteos);
  const total = entradas.reduce((t, [, v]) => t + v, 0);
  if (!total) return [];
  return entradas.filter(([, v]) => v / total > cuota)
    .sort((a, b) => b[1] - a[1])
    .map(([clave, v]) => ({ clave, cuota: Math.round(v / total * 1000) / 1000 }));
}
