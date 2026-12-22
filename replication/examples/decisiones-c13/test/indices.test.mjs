// Prueba. ENG-036: una consulta frecuente usa su índice; sin él, la revisión falla.
import test from 'node:test';
import assert from 'node:assert/strict';
import { crearColeccion, exigirIndices } from '../indices.mjs';

const reservas = Array.from({ length: 1000 }, (_, i) => ({ id: `r${i}`, ambito: i % 2 ? 'reserva-sur' : 'reserva-norte', fecha: `2026-12-${String((i % 28) + 1).padStart(2, '0')}`, estado: i % 5 ? 'confirmada' : 'cancelada' }));
const frecuentes = [{ nombre: 'reservas del día', filtro: { ambito: 'reserva-sur', fecha: '2026-12-22' } }];

test('caso adverso: sin índice, la consulta frecuente recorre todo y la revisión falla', () => {
  const c = crearColeccion(reservas);
  assert.deepEqual(c.planificar(frecuentes[0].filtro), { tipo: 'recorrido-completo', revisa: 1000 });
  assert.throws(() => exigirIndices(c, frecuentes), { code: 'QUERY_FULL_SCAN' });
});

test('con un índice por ámbito y fecha, revisa solo lo necesario y da lo mismo', () => {
  const sin = crearColeccion(reservas).buscar(frecuentes[0].filtro).filas;
  const c = crearColeccion(reservas);
  c.crearIndice(['ambito', 'fecha']);
  const r = c.buscar(frecuentes[0].filtro);
  assert.equal(r.plan.tipo, 'indice');
  assert.ok(r.plan.revisa < 40, `revisa ${r.plan.revisa}`);
  assert.deepEqual(r.filas.map(f => f.id), sin.map(f => f.id));
  assert.equal(exigirIndices(c, frecuentes), true);
  // Un índice solo por estado no sirve para esta consulta.
  const otra = crearColeccion(reservas); otra.crearIndice(['estado']);
  assert.equal(otra.planificar(frecuentes[0].filtro).tipo, 'recorrido-completo');
});
