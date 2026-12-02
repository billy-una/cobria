// Proyección de cobertura: el «antes» muestra el problema y el «después» lo resuelve.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as antes from './antes.mjs';
import * as despues from './despues.mjs';

const zona = { riesgo: 'alto', ubicacion: 'quebrada-azul', detalle: 'interno' };
const campos = ['riesgo', 'ubicacion'];

test('antes: la tableta se lleva también el detalle interno', () => {
  assert.equal(antes.prepararFichaOffline(zona).detalle, 'interno');
});

test('después: la ficha lleva exactamente los campos pedidos', () => {
  assert.deepEqual(despues.proyectar(zona, campos), { riesgo: 'alto', ubicacion: 'quebrada-azul', autoridadEscritura: false });
});

test('después: falla si la fuente no cubre un campo necesario', () => {
  assert.throws(() => despues.proyectar({ riesgo: 'alto' }, campos), /FIELD_NOT_COVERED/);
});

test('después: la ficha responde igual que la fuente', () => {
  assert.equal(despues.esEquivalente(zona, despues.proyectar(zona, campos), campos), true);
  assert.equal(despues.esEquivalente(zona, { riesgo: 'bajo', ubicacion: 'quebrada-azul' }, campos), false);
});
