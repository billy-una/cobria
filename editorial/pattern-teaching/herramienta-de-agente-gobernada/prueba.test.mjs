// Herramienta de agente gobernada: el «antes» muestra el problema y el «después» lo resuelve.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as antes from './antes.mjs';
import * as despues from './despues.mjs';

const base = { accion: 'cerrar', capacidades: ['proponer:cerrar'], evidencia: { lluviaMm: 120 } };

test('antes: el asistente cierra el sendero sin evidencia ni aprobación', () => {
  antes.herramientaCerrar('los-monos');
  assert.equal(antes.senderos['los-monos'], 'cerrado');
});

test('después: con capacidad, evidencia y aprobación, deja una propuesta validada', () => {
  const r = despues.proponerAccion({ ...base, aprobacionHumana: true });
  assert.deepEqual([r.estado, r.aprobacionDeclarada, r.ejecutadaPorModelo], ['propuesta-validada', true, false]);
});

test('después: sin aprobación humana no avanza', () => {
  assert.throws(() => despues.proponerAccion({ ...base, aprobacionHumana: false }), /HUMAN_APPROVAL_REQUIRED/);
});

test('después: sin la capacidad declarada no avanza', () => {
  assert.throws(() => despues.proponerAccion({ ...base, accion: 'borrar', aprobacionHumana: true }), /CAPABILITY_DENIED/);
});
