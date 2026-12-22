// Prueba. ENG-024: sin registro previo no hay análisis; la misma unidad cae siempre en el
// mismo grupo; un desbalance de tamaños se detecta; mirar antes se rechaza y se demuestra
// que infla los falsos positivos; Holm corrige varias comparaciones.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registrarExperimento, asignar, analizar, revisarTamanos, holm, tamanoMuestra, simularMirarAntes, cuantilNormal } from '../experimento.mjs';
import { crearAzar } from '../azar.mjs';

const DECL = { id: 'boton-reservar-2026-12', hipotesis: 'Un botón de reservar visible sin desplazarse sube la tasa de reserva',
  metricaPrincipal: 'reservas / visitantes', metricasProteccion: ['cancelaciones', 'tiempo de carga'], unidad: 'visitante',
  tasaBase: 0.10, efectoMinimo: 0.02, duracionDias: 14, reglaParada: 'fija' };

// Visitantes sintéticos asignados con `asignar`; reservan con la tasa de su grupo.
function correr(registro, { n = 9000, tasaTratamiento = 0.10, semilla = 4 } = {}) {
  const azar = crearAzar(semilla), control = [], tratamiento = [];
  for (let i = 1; i <= n; i++) {
    const grupo = asignar(registro, `visitante-${i}`);
    (grupo === 'control' ? control : tratamiento).push(azar.siguiente() < (grupo === 'control' ? 0.10 : tasaTratamiento) ? 1 : 0);
  }
  return { control, tratamiento };
}

test('cuantiles y tamaño de muestra contra valores conocidos', () => {
  assert.ok(Math.abs(cuantilNormal(0.975) - 1.959964) < 1e-6);
  // 10 % → 12 % con alfa 0,05 y potencia 0,8: unas 3840 personas por grupo.
  assert.equal(tamanoMuestra({ tasaBase: 0.1, efectoMinimo: 0.02 }), 3839);
});

test('un experimento sin registro completo no empieza, y uno no registrado no se analiza', () => {
  const { metricasProteccion, ...sinProteccion } = DECL;
  assert.throws(() => registrarExperimento(sinProteccion), e => e.code === 'EXP_REGISTRATION_INCOMPLETE' && e.falta.includes('metricasProteccion'));
  assert.throws(() => registrarExperimento({ ...DECL, duracionDias: 3 }), { code: 'EXP_REGISTRATION_INCOMPLETE' });
  const copia = { ...registrarExperimento(DECL) };
  assert.throws(() => analizar(copia, { control: [1], tratamiento: [1], diaActual: 14 }), { code: 'EXP_NOT_REGISTERED' });
});

test('la misma unidad cae siempre en el mismo grupo y el reparto es parejo', () => {
  const r = registrarExperimento(DECL);
  assert.equal(asignar(r, 'visitante-77'), asignar(registrarExperimento(DECL), 'visitante-77'));
  const conteo = { control: 0, tratamiento: 0 };
  for (let i = 0; i < 10000; i++) conteo[asignar(r, `visitante-${i}`)]++;
  assert.equal(revisarTamanos(r, conteo).desbalance, false);
});

test('caso adverso: un desbalance de tamaños se detecta y el resultado no se lee', () => {
  const r = registrarExperimento(DECL);
  assert.equal(revisarTamanos(r, { control: 5000, tratamiento: 4600 }).desbalance, true);
  const { control, tratamiento } = correr(r);
  // Se perdieron exposiciones del tratamiento (por ejemplo, un error al registrarlas).
  assert.throws(() => analizar(r, { control, tratamiento: tratamiento.slice(0, 3900), diaActual: 14 }, { semilla: 1 }), { code: 'EXP_SAMPLE_RATIO_MISMATCH' });
});

test('mirar antes de la duración registrada se rechaza; la simulación muestra por qué', () => {
  const r = registrarExperimento(DECL);
  const { control, tratamiento } = correr(r);
  assert.throws(() => analizar(r, { control, tratamiento, diaActual: 6 }, { semilla: 1 }), { code: 'EXP_EARLY_LOOK' });
  const s = simularMirarAntes();
  assert.ok(s.alFinal <= 0.07, `mirando al final: ${s.alFinal}`);
  assert.ok(s.mirandoCadaDia > 2.5 * s.alfa, `mirando cada día: ${s.mirandoCadaDia}`);
});

test('un efecto real se detecta y la ausencia de efecto no', () => {
  const r = registrarExperimento(DECL);
  const sinEfecto = analizar(r, { ...correr(r), diaActual: 14 }, { semilla: 2 });
  assert.equal(sinEfecto.significativo, false);
  const conEfecto = analizar(r, { ...correr(r, { tasaTratamiento: 0.13 }), diaActual: 14 }, { semilla: 2 });
  assert.equal(conEfecto.significativo, true);
  assert.ok(conEfecto.diferencia > 0.02);
  assert.throws(() => analizar(r, { control: [0, 1], tratamiento: [1, 1], diaActual: 14 }), { code: 'EXP_SAMPLE_INCOMPLETE' });
});

test('Holm: con varias métricas, un p de 0,04 ya no alcanza', () => {
  assert.deepEqual(holm([0.01, 0.04, 0.03, 0.2]), [true, false, false, false]);
  assert.deepEqual(holm([0.001, 0.012, 0.02]), [true, true, true]);
});
