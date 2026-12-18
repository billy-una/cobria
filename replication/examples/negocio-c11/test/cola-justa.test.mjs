// Prueba. Equidad entre inquilinos con round-robin por déficit: un inquilino grande no
// tapa a uno pequeño, los pesos reparten en proporción, el ámbito es obligatorio, el atraso
// tiene tope, el déficit no se ahorra y los trabajos caros no pasan hambre.
import test from 'node:test';
import assert from 'node:assert/strict';
import { crearColaJusta } from '../cola-justa.mjs';

const codigo = code => e => e.code === code;
const llenar = (cola, inquilino, n, costo = 1) => {
  for (let i = 1; i <= n; i++) cola.encolar({ inquilino, id: `foto-${i}`, costo });
};
const despachar = (cola, n) => Array.from({ length: n }, () => cola.siguiente());

test('mil trabajos de reserva-sur no tapan los tres de reserva-norte', () => {
  const cola = crearColaJusta({ cuanto: 1 });
  llenar(cola, 'reserva-sur', 1000);
  llenar(cola, 'reserva-norte', 3);
  const primeros = despachar(cola, 6);
  assert.equal(primeros.filter(t => t.inquilino === 'reserva-norte').length, 3);
  assert.deepEqual(cola.atraso(), { 'reserva-sur': 997 });
});

test('con peso 2, reserva-sur recibe dos tercios de 300 despachos', () => {
  const cola = crearColaJusta({ cuanto: 1, pesos: { 'reserva-sur': 2 } });
  llenar(cola, 'reserva-sur', 500);
  llenar(cola, 'reserva-norte', 500);
  const sur = despachar(cola, 300).filter(t => t.inquilino === 'reserva-sur').length;
  assert.ok(Math.abs(sur - 200) <= 1, `reserva-sur recibió ${sur}`);
});

test('un id repetido dentro del inquilino no duplica; en otro inquilino sí es otro trabajo', () => {
  const cola = crearColaJusta({ cuanto: 1 });
  assert.equal(cola.encolar({ inquilino: 'reserva-sur', id: 'foto-1' }).repetido, false);
  assert.equal(cola.encolar({ inquilino: 'reserva-sur', id: 'foto-1' }).repetido, true);
  assert.equal(cola.encolar({ inquilino: 'reserva-norte', id: 'foto-1' }).repetido, false);
  assert.deepEqual(cola.atraso(), { 'reserva-sur': 1, 'reserva-norte': 1 });
  assert.deepEqual(despachar(cola, 3).map(t => t?.inquilino ?? null), ['reserva-sur', 'reserva-norte', null]);
  assert.equal(cola.encolar({ inquilino: 'reserva-sur', id: 'foto-1' }).repetido, true);
});

test('caso adverso: un trabajo sin inquilino se rechaza', () => {
  const cola = crearColaJusta();
  assert.throws(() => cola.encolar({ id: 'foto-1' }), codigo('QUEUE_SCOPE_REQUIRED'));
  assert.throws(() => cola.encolar({ inquilino: '', id: 'foto-1' }), codigo('QUEUE_SCOPE_REQUIRED'));
  assert.equal(cola.siguiente(), null);
});

test('caso adverso: costos no enteros positivos y configuración inválida se rechazan', () => {
  const cola = crearColaJusta();
  for (const costo of [0, -2, 1.5, '3', NaN])
    assert.throws(() => cola.encolar({ inquilino: 'reserva-sur', id: 'foto-1', costo }), codigo('QUEUE_COST_INVALID'));
  assert.throws(() => crearColaJusta({ cuanto: 0 }), codigo('QUEUE_QUANTUM_INVALID'));
  assert.throws(() => crearColaJusta({ pesos: { 'reserva-sur': 0.5 } }), codigo('QUEUE_WEIGHT_INVALID'));
  assert.throws(() => crearColaJusta({ maxAtrasoPorInquilino: 0 }), codigo('QUEUE_BACKLOG_LIMIT_INVALID'));
});

test('caso adverso: el trabajo 51 con tope 50 se rechaza solo para ese inquilino', () => {
  const cola = crearColaJusta({ maxAtrasoPorInquilino: 50 });
  llenar(cola, 'reserva-sur', 50);
  assert.throws(() => cola.encolar({ inquilino: 'reserva-sur', id: 'foto-51' }), codigo('QUEUE_TENANT_BACKLOG_EXCEEDED'));
  assert.equal(cola.encolar({ inquilino: 'reserva-sur', id: 'foto-50' }).repetido, true);
  assert.equal(cola.encolar({ inquilino: 'reserva-norte', id: 'foto-1' }).repetido, false);
  cola.siguiente();
  assert.equal(cola.encolar({ inquilino: 'reserva-sur', id: 'foto-51' }).repetido, false);
});

test('un inquilino que se vacía y vuelve no conserva su déficit', () => {
  const cola = crearColaJusta({ cuanto: 10 });
  cola.encolar({ inquilino: 'reserva-sur', id: 'foto-1', costo: 1 });
  cola.encolar({ inquilino: 'reserva-norte', id: 'foto-1', costo: 10 });
  assert.equal(cola.siguiente().inquilino, 'reserva-sur');
  assert.equal(Object.hasOwn(cola.deficits(), 'reserva-sur'), false);
  cola.encolar({ inquilino: 'reserva-sur', id: 'foto-2', costo: 15 });
  assert.equal(cola.deficits()['reserva-sur'], 0);
  assert.equal(cola.siguiente().inquilino, 'reserva-norte');
  const t = cola.siguiente();
  assert.deepEqual(t, { inquilino: 'reserva-sur', id: 'foto-2', costo: 15 });
  assert.equal(cola.siguiente(), null);
});

test('un trabajo más caro que el cuanto acaba saliendo: no hay hambruna', () => {
  const cola = crearColaJusta({ cuanto: 1 });
  cola.encolar({ inquilino: 'reserva-norte', id: 'video-1', costo: 5 });
  llenar(cola, 'reserva-sur', 100);
  const orden = despachar(cola, 10).map(t => t.id);
  const pos = orden.indexOf('video-1');
  assert.ok(pos >= 0 && pos <= 5, `video-1 salió en la posición ${pos}`);
  // Solo, también sale: las visitas acumulan déficit hasta cubrir el costo.
  const sola = crearColaJusta({ cuanto: 2 });
  sola.encolar({ inquilino: 'reserva-sur', id: 'video-2', costo: 7 });
  assert.equal(sola.siguiente().id, 'video-2');
});
