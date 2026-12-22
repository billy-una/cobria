// Prueba. ENG-027: la deriva de entradas alerta sin reentrenar; el error real se mide
// cuando llega la verdad; volver a la línea base lo decide una persona.
import test from 'node:test';
import assert from 'node:assert/strict';
import { psi, crearVigilancia } from '../vigilancia.mjs';
import { particionar, logistica, reglaSimple } from '../modelo.mjs';
import { reservasSinteticas } from '../datos.mjs';

const { entrenamiento } = particionar(reservasSinteticas());
const modelo = logistica().ajustar(entrenamiento), base = reglaSimple.ajustar(entrenamiento);
const vigilar = () => crearVigilancia({ modelo, lineaBase: base, referencia: entrenamiento, umbralPerdida: 0.6, reloj: () => 1 });

test('el PSI es cero para la misma distribución y crece con el cambio', () => {
  assert.equal(psi(['a', 'b', 'a', 'b'], ['b', 'a', 'b', 'a'], ['a', 'b']), 0);
  assert.ok(psi(['a', 'a', 'a', 'b'], ['b', 'b', 'b', 'a'], ['a', 'b']) > 0.2);
});

test('un lote parecido al entrenamiento no abre revisión', () => {
  const v = vigilar();
  const r = v.revisarEntradas(reservasSinteticas({ semilla: 77, cantidad: 300, desde: 5000 }));
  assert.deepEqual([r.desplazadas, r.revision], [[], null]);
});

test('caso adverso: la deriva alerta y abre una revisión, pero el modelo no cambia solo', () => {
  const v = vigilar();
  const r = v.revisarEntradas(reservasSinteticas({ semilla: 78, cantidad: 300, desde: 6000, cambio: true }));
  assert.ok(r.desplazadas.includes('anticipacion'), JSON.stringify(r.psi));
  assert.equal(r.revision.accion, 'revision-humana');
  assert.equal(v.activo(), modelo.nombre);
  assert.equal(typeof v.reentrenar, 'undefined');
  assert.ok(v.revisarEntradas([{ id: 'x', canal: 'kiosco', anticipacion: 10, deposito: true }]).categoriasNuevas.includes('kiosco'));
});

test('el error real se mide cuando llega la verdad', () => {
  const v = vigilar();
  const lote = reservasSinteticas({ semilla: 79, cantidad: 200, desde: 7000 });
  lote.forEach(f => v.predecir(f));
  const r = v.registrarVerdad(lote);
  assert.equal(r.n, 200);
  assert.ok(r.perdida > 0.3 && r.perdida < 0.6, `pérdida ${r.perdida}`);
  assert.equal(r.revision, null);
  // Con un umbral más exigente, el mismo error abre una revisión.
  const estricta = crearVigilancia({ modelo, lineaBase: base, referencia: entrenamiento, umbralPerdida: 0.3 });
  lote.forEach(f => estricta.predecir(f));
  assert.equal(estricta.registrarVerdad(lote).revision.motivo, 'error-real-alto');
  assert.throws(() => v.registrarVerdad([{ id: 'sin-prediccion', cancela: true }]), { code: 'MONITOR_NO_PREDICTIONS' });
});

test('volver a la línea base lo decide una persona y queda registrado', () => {
  const v = vigilar();
  assert.throws(() => v.volverALineaBase({ persona: 'operadora' }), { code: 'MONITOR_DECISION_REQUIRED' });
  v.volverALineaBase({ persona: 'operadora', motivo: 'deriva en anticipación tras la campaña de agencias' });
  assert.equal(v.activo(), 'regla-deposito');
  assert.equal(v.cambios()[0].de, modelo.nombre);
  assert.throws(() => crearVigilancia({ modelo, referencia: entrenamiento, umbralPerdida: 0.6 }), { code: 'MONITOR_BASELINE_REQUIRED' });
});
