// Controles contra el personal propio (contrato ENG-031). Un reembolso o un cambio de la
// cuenta bancaria donde se deposita el dinero lo pide una persona y lo aprueba otra
// distinta, sobre exactamente los mismos datos, antes de que venza. La suplantación de
// soporte («ver como la persona») declara motivo, caso y plazo, no permite acciones
// sensibles y queda en la auditoría con el agente y la cuenta.
import { createHash } from 'node:crypto';
import { formaCanonica } from './claves.mjs';

const error = (code, message, extra = {}) => Object.assign(new Error(message), { code, ...extra });
const resumen = datos => createHash('sha256').update(formaCanonica(datos)).digest('hex');

export function crearDobleControl({ politicas, roles, auditoria, reloj = Date.now, vigenciaMs = 24 * 3600_000 }) {
  const solicitudes = new Map();
  let siguiente = 1;
  const exigirRol = (persona, rol) => { if (!(roles[persona] ?? []).includes(rol)) throw error('DUAL_ROLE_REQUIRED', `${persona} no tiene el rol ${rol}`); };

  return {
    solicitar({ operacion, datos, solicitante, motivo }) {
      const politica = politicas[operacion];
      if (!politica) throw error('DUAL_OPERATION_UNKNOWN', `La operación ${operacion} no tiene política`);
      if (!motivo) throw error('DUAL_REASON_REQUIRED', 'Toda solicitud sensible lleva motivo');
      exigirRol(solicitante, politica.solicita);
      const s = { id: `sol-${siguiente++}`, operacion, datos: structuredClone(datos), resumen: resumen(datos), solicitante, motivo, aprobadores: [], creadaEn: reloj(), estado: 'pendiente' };
      solicitudes.set(s.id, s);
      auditoria.registrar({ actor: solicitante, accion: `solicitar:${operacion}`, objeto: s.id, detalle: { motivo, resumen: s.resumen } });
      return { id: s.id, faltan: politica.aprobaciones };
    },
    aprobar(id, { aprobador }) {
      const s = solicitudes.get(id), politica = politicas[s.operacion];
      if (s.estado !== 'pendiente') throw error('DUAL_NOT_PENDING', `La solicitud ${id} está ${s.estado}`);
      if (reloj() - s.creadaEn > vigenciaMs) { s.estado = 'vencida'; throw error('DUAL_EXPIRED', 'La solicitud venció: se pide otra vez'); }
      if (aprobador === s.solicitante) throw error('DUAL_SAME_PERSON', 'Quien solicita no aprueba su propia solicitud');
      if (s.aprobadores.includes(aprobador)) throw error('DUAL_ALREADY_APPROVED', 'La misma persona no aprueba dos veces');
      exigirRol(aprobador, politica.aprueba);
      s.aprobadores.push(aprobador);
      auditoria.registrar({ actor: aprobador, accion: `aprobar:${s.operacion}`, objeto: id, detalle: { resumen: s.resumen } });
      return { id, faltan: politica.aprobaciones - s.aprobadores.length };
    },
    /** Ejecuta con los datos que llegan ahora: si no son los aprobados, no se ejecuta. */
    ejecutar(id, { ejecutor, datos }, accion) {
      const s = solicitudes.get(id), politica = politicas[s.operacion];
      if (s.estado !== 'pendiente') throw error('DUAL_NOT_PENDING', `La solicitud ${id} está ${s.estado}`);
      if (s.aprobadores.length < politica.aprobaciones) throw error('DUAL_NOT_APPROVED', `Faltan ${politica.aprobaciones - s.aprobadores.length} aprobaciones`);
      if (resumen(datos) !== s.resumen) throw error('DUAL_DATA_CHANGED', 'Los datos no son los que se aprobaron');
      s.estado = 'ejecutada';
      auditoria.registrar({ actor: ejecutor, accion: `ejecutar:${s.operacion}`, objeto: id, detalle: { resumen: s.resumen, aprobadores: s.aprobadores } });
      return accion(structuredClone(s.datos));
    },
  };
}

const PROHIBIDAS_AL_SUPLANTAR = new Set(['cambiar-cuenta-bancaria', 'cambiar-correo', 'cambiar-contrasena', 'ver-secretos', 'reembolsar']);

/** Suplantación de soporte: motivo, caso, plazo máximo y cada acción auditada con el
 *  agente y la cuenta. La persona recibe un aviso. */
export function crearSuplantacion({ auditoria, avisar, reloj = Date.now, maximoMin = 30 }) {
  return {
    iniciar({ agente, cuenta, motivo, caso, minutos }) {
      if (!motivo || !caso) throw error('IMPERSONATION_REASON_REQUIRED', 'Suplantar exige motivo y número de caso');
      if (!(minutos > 0 && minutos <= maximoMin)) throw error('IMPERSONATION_TOO_LONG', `El plazo va de 1 a ${maximoMin} minutos`);
      const sesion = Object.freeze({ agente, cuenta, motivo, caso, vence: reloj() + minutos * 60_000 });
      auditoria.registrar({ actor: agente, enNombreDe: cuenta, accion: 'suplantar:iniciar', objeto: cuenta, detalle: { motivo, caso, minutos } });
      avisar(cuenta, `Soporte accedió a su cuenta por el caso ${caso}`);
      return sesion;
    },
    actuar(sesion, accion, objeto) {
      if (reloj() > sesion.vence) throw error('IMPERSONATION_EXPIRED', 'La suplantación venció');
      if (PROHIBIDAS_AL_SUPLANTAR.has(accion)) {
        auditoria.registrar({ actor: sesion.agente, enNombreDe: sesion.cuenta, accion: `suplantar:negada:${accion}`, objeto, detalle: { caso: sesion.caso } });
        throw error('IMPERSONATION_ACTION_FORBIDDEN', `${accion} no se hace suplantando: lo hace la persona o pasa por doble control`);
      }
      return auditoria.registrar({ actor: sesion.agente, enNombreDe: sesion.cuenta, accion, objeto, detalle: { caso: sesion.caso } });
    },
  };
}
