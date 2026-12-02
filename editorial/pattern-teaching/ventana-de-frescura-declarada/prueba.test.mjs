// Ventana de frescura declarada: el «antes» muestra el problema y el «después» lo resuelve.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as antes from './antes.mjs';
import * as despues from './despues.mjs';

const tablero = { focos: 3, generadoEn: '2026-08-24T10:00:00Z', frescuraMaxMin: 10 };

test('antes: el tablero no dice si sus datos son de hace minutos o de hace horas', () => {
  assert.deepEqual(antes.mostrarTablero(tablero), { focos: 3 });
});

test('después: dentro de la ventana, informa la edad', () => {
  assert.deepEqual(despues.evaluarFrescura({ ...tablero, consultadoEn: '2026-08-24T10:05:00Z' }), { edadMin: 5, vigente: true });
});

test('después: fuera de la ventana, lo declara', () => {
  assert.throws(() => despues.evaluarFrescura({ ...tablero, consultadoEn: '2026-08-24T12:00:00Z' }), /FRESHNESS_EXCEEDED/);
});

test('después: el lector muestra un aviso en lugar de datos vencidos sin marcar', () => {
  assert.equal(despues.mostrarTablero(tablero, '2026-08-24T12:00:00Z').aviso, 'Datos vencidos: confirme por radio');
  assert.equal(despues.mostrarTablero(tablero, '2026-08-24T10:05:00Z').aviso, null);
});
