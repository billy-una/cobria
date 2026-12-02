// Recuperación limitada por ámbito: el «antes» muestra el problema y el «después» lo resuelve.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as antes from './antes.mjs';
import * as despues from './despues.mjs';

const parecido = (pregunta, texto) => pregunta.split(' ').filter(p => texto.includes(p)).length;
const corpus = [
  { id: 'doc-1', ambito: 'las-cruces', revision: 2, texto: 'horario del vivero' },
  { id: 'doc-2', ambito: 'otra', revision: 9, texto: 'horario del vivero y claves de acceso' }
];

test('antes: la mejor coincidencia viene de otra estación', () => {
  assert.equal(antes.recuperar('horario vivero claves', corpus, parecido)[0].ambito, 'otra');
});

test('después: solo cita documentos del ámbito, con su revisión', () => {
  assert.deepEqual(despues.recuperar('las-cruces', 'horario vivero claves', corpus, parecido),
    { ambito: 'las-cruces', citas: [{ id: 'doc-1', revision: 2 }] });
});

test('después: sin evidencia en el ámbito, se abstiene', () => {
  assert.throws(() => despues.recuperar('las-cruces', 'horario vivero', [corpus[1]], parecido), /EVIDENCE_INSUFFICIENT/);
});

test('después: sin ámbito no hay búsqueda', () => {
  assert.throws(() => despues.recuperar('', 'horario', corpus, parecido), /SCOPE_REQUIRED/);
});
