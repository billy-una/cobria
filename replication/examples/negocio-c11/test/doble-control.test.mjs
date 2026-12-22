// Prueba. ENG-031, controles internos: dos personas distintas para el dinero sensible,
// suplantación con motivo, plazo y auditoría, y registro encadenado verificable.
import test from 'node:test';
import assert from 'node:assert/strict';
import { crearDobleControl, crearSuplantacion } from '../doble-control.mjs';
import { crearAuditoria, verificarAuditoria } from '../auditoria.mjs';

const clave = Buffer.alloc(32, 7);
const politicas = {
  reembolso: { solicita: 'soporte', aprueba: 'finanzas', aprobaciones: 1 },
  'cambiar-cuenta-bancaria': { solicita: 'finanzas', aprueba: 'finanzas', aprobaciones: 2 },
};
const roles = { sofia: ['soporte'], fabian: ['finanzas'], fiorella: ['finanzas'], franco: ['finanzas'], dario: ['desarrollo'] };
const armar = (reloj = () => 0) => { const auditoria = crearAuditoria({ clave, reloj: () => 't' }); return { auditoria, dc: crearDobleControl({ politicas, roles, auditoria, reloj }) }; };
const cuenta = { proveedor: 'guias-del-sur', iban: 'CR00-EJEMPLO-0001' };

test('caso adverso: la misma persona no aprueba dos veces ni su propia solicitud', () => {
  const { dc } = armar();
  const { id } = dc.solicitar({ operacion: 'cambiar-cuenta-bancaria', datos: cuenta, solicitante: 'fabian', motivo: 'Cambio solicitado por carta firmada' });
  assert.throws(() => dc.aprobar(id, { aprobador: 'fabian' }), { code: 'DUAL_SAME_PERSON' });
  dc.aprobar(id, { aprobador: 'fiorella' });
  assert.throws(() => dc.aprobar(id, { aprobador: 'fiorella' }), { code: 'DUAL_ALREADY_APPROVED' });
  assert.throws(() => dc.ejecutar(id, { ejecutor: 'fabian', datos: cuenta }, () => 'hecho'), { code: 'DUAL_NOT_APPROVED' });
  assert.throws(() => dc.aprobar(id, { aprobador: 'dario' }), { code: 'DUAL_ROLE_REQUIRED' });
  dc.aprobar(id, { aprobador: 'franco' });
  assert.throws(() => dc.ejecutar(id, { ejecutor: 'fabian', datos: { ...cuenta, iban: 'CR00-OTRA' } }, () => 'hecho'), { code: 'DUAL_DATA_CHANGED' });
  assert.equal(dc.ejecutar(id, { ejecutor: 'fabian', datos: cuenta }, d => d.iban), 'CR00-EJEMPLO-0001');
  assert.throws(() => dc.ejecutar(id, { ejecutor: 'fabian', datos: cuenta }, () => 'otra vez'), { code: 'DUAL_NOT_PENDING' });
});

test('una solicitud sin motivo o vencida no avanza', () => {
  let ahora = 0;
  const { dc } = armar(() => ahora);
  assert.throws(() => dc.solicitar({ operacion: 'reembolso', datos: { monto: 5000 }, solicitante: 'sofia' }), { code: 'DUAL_REASON_REQUIRED' });
  const { id } = dc.solicitar({ operacion: 'reembolso', datos: { monto: 5000 }, solicitante: 'sofia', motivo: 'Visita cancelada por lluvia' });
  ahora = 25 * 3600_000;
  assert.throws(() => dc.aprobar(id, { aprobador: 'fabian' }), { code: 'DUAL_EXPIRED' });
});

test('la suplantación de soporte declara motivo y plazo, no hace lo sensible y avisa', () => {
  let ahora = 0; const avisos = [];
  const auditoria = crearAuditoria({ clave, reloj: () => 't' });
  const sup = crearSuplantacion({ auditoria, avisar: (c, m) => avisos.push([c, m]), reloj: () => ahora });
  assert.throws(() => sup.iniciar({ agente: 'sofia', cuenta: 'cli-9', minutos: 10 }), { code: 'IMPERSONATION_REASON_REQUIRED' });
  assert.throws(() => sup.iniciar({ agente: 'sofia', cuenta: 'cli-9', motivo: 'm', caso: 'C-1', minutos: 240 }), { code: 'IMPERSONATION_TOO_LONG' });
  const s = sup.iniciar({ agente: 'sofia', cuenta: 'cli-9', motivo: 'No ve su reserva', caso: 'C-42', minutos: 15 });
  sup.actuar(s, 'ver-reserva', 'res-7');
  assert.throws(() => sup.actuar(s, 'cambiar-cuenta-bancaria', 'cli-9'), { code: 'IMPERSONATION_ACTION_FORBIDDEN' });
  ahora = 16 * 60_000;
  assert.throws(() => sup.actuar(s, 'ver-reserva', 'res-7'), { code: 'IMPERSONATION_EXPIRED' });
  assert.deepEqual(avisos, [['cli-9', 'Soporte accedió a su cuenta por el caso C-42']]);
  const e = auditoria.entradas();
  assert.deepEqual(e.map(x => [x.actor, x.enNombreDe, x.accion]), [['sofia', 'cli-9', 'suplantar:iniciar'], ['sofia', 'cli-9', 'ver-reserva'], ['sofia', 'cli-9', 'suplantar:negada:cambiar-cuenta-bancaria']]);
});

test('la auditoría encadenada delata un cambio, un borrado, un reordenamiento y un corte', () => {
  const { auditoria, dc } = armar();
  const { id } = dc.solicitar({ operacion: 'reembolso', datos: { monto: 5000 }, solicitante: 'sofia', motivo: 'Visita cancelada' });
  dc.aprobar(id, { aprobador: 'fabian' });
  dc.ejecutar(id, { ejecutor: 'sofia', datos: { monto: 5000 } }, () => null);
  const ancla = auditoria.anclar();
  const e = auditoria.entradas();
  assert.deepEqual(verificarAuditoria(e, clave, ancla), { valida: true, n: 3 });
  const cambiada = e.map((x, i) => (i === 1 ? { ...x, actor: 'sofia' } : x));
  assert.deepEqual(verificarAuditoria(cambiada, clave).primeraRota, 2);
  assert.equal(verificarAuditoria([e[0], e[2]], clave).valida, false);
  assert.equal(verificarAuditoria([e[1], e[0], e[2]], clave).valida, false);
  assert.equal(verificarAuditoria(e.slice(0, 2), clave).valida, true, 'sin ancla, cortar la cola no se nota');
  assert.equal(verificarAuditoria(e.slice(0, 2), clave, ancla).motivo, 'falta-la-cola');
  assert.equal(verificarAuditoria(e, Buffer.alloc(32, 8)).valida, false, 'sin la clave no se recalcula');
  assert.throws(() => crearAuditoria({ clave: Buffer.alloc(8) }), { code: 'AUDIT_KEY_WEAK' });
});
