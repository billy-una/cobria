// Proyección de lectura: el «antes» muestra el problema y el «después» lo resuelve.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as antes from './antes.mjs';
import * as despues from './despues.mjs';

const observaciones = [
  { ambito: 'piedras-blancas', especie: 'tucan', cantidad: 2 },
  { ambito: 'otra', especie: 'tucan', cantidad: 9 }
];

test('antes: el panel mezcla reservas y una corrección a mano lo separa de los datos', () => {
  observaciones.forEach(antes.alRegistrarAvistamiento);
  assert.equal(antes.leerPanel().tucan, 11);   // incluye la otra reserva
  antes.corregirPanel('tucan', 3);
  assert.equal(antes.leerPanel().tucan, 3);    // ya no coincide con ninguna observación
});

test('después: el panel cuenta solo su ámbito y declara que no es autoridad', () => {
  assert.deepEqual(despues.construirPanel('piedras-blancas', observaciones),
    { ambito: 'piedras-blancas', conteos: { tucan: 2 }, fuente: 'observaciones', autoridadEscritura: false });
});

test('después: un panel sin observaciones del ámbito se rechaza', () => {
  assert.throws(() => despues.construirPanel('piedras-blancas', [observaciones[1]]), /PROJECTION_EMPTY/);
});

test('después: el panel no se puede corregir a mano; se reconstruye', () => {
  const panel = despues.construirPanel('piedras-blancas', observaciones);
  assert.throws(() => { panel.conteos.tucan = 3; }, TypeError);
  assert.deepEqual(despues.construirPanel('piedras-blancas', observaciones), panel);
});
