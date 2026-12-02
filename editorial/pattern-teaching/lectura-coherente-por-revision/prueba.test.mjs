// Lectura coherente por revisión: el «antes» muestra el problema y el «después» lo resuelve.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as antes from './antes.mjs';
import * as despues from './despues.mjs';

test('antes: el informe mezcla un mapa y unas cifras de revisiones distintas', () => {
  const r = antes.armarInforme(() => ({ revision: 884 }), () => ({ revision: 885 }));
  assert.notEqual(r.mapa.revision, r.estadisticas.revision);
});

test('después: acepta partes de la misma revisión', () => {
  assert.deepEqual(despues.armarInforme([{ nombre: 'mapa', revision: 884 }, { nombre: 'estadisticas', revision: 884 }]),
    { revision: 884, partes: ['mapa', 'estadisticas'] });
});

test('después: rechaza partes de revisiones mezcladas', () => {
  assert.throws(() => despues.armarInforme([{ nombre: 'mapa', revision: 884 }, { nombre: 'estadisticas', revision: 885 }]), /MIXED_REVISIONS/);
});

test('después: pedir todo en una revisión fija da un informe coherente', () => {
  const fuente = nombre => ({ nombre, leerEn: rev => `${nombre}@${rev}` });
  const partes = despues.pedirEnRevision(884, [fuente('mapa'), fuente('estadisticas')]);
  assert.equal(despues.armarInforme(partes).revision, 884);
  assert.deepEqual(partes.map(p => p.datos), ['mapa@884', 'estadisticas@884']);
});
