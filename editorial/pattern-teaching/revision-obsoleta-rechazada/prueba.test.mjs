// Revisión obsoleta rechazada: el «antes» muestra el problema y el «después» lo resuelve.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as antes from './antes.mjs';
import * as despues from './despues.mjs';

test('antes: la segunda brigada borra sin saberlo el cierre que hizo la primera', () => {
  const vistoPorB = { ...antes.sendero };                 // B abre el formulario
  antes.editar({ cerrado: true });                        // A cierra el sendero
  antes.editar({ dificultad: 'alta', cerrado: vistoPorB.cerrado });   // B guarda su formulario viejo
  assert.equal(antes.sendero.cerrado, false);             // el cierre se perdió
});

test('después: un cambio sobre la revisión actual avanza la revisión', () => {
  assert.equal(despues.editar({ dificultad: 'alta' }, 12).revision, 13);
});

test('después: un cambio basado en una revisión vieja se rechaza', () => {
  assert.throws(() => despues.editar({ dificultad: 'baja' }, 12), /STALE_REVISION/);
});

test('después: tras recargar, el cambio se puede aplicar sin perder el anterior', () => {
  despues.editar({ cerrado: true }, despues.leer().revision);
  const actual = despues.leer();
  const r = despues.editar({ dificultad: 'baja' }, actual.revision);
  assert.deepEqual([r.cerrado, r.dificultad], [true, 'baja']);
});
