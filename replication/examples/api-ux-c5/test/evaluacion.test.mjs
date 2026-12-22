// Prueba. ENG-033: objetivos de usabilidad medibles, sesiones con personas registradas con
// seudónimo y consentimiento, ningún resultado simulado, contraste con intervalo, hallazgos
// heurísticos con gravedad y una puerta de salida que no pasa sin evaluación registrada.
// Las sesiones de este archivo son EJERCICIOS para probar el código (ejercicio: true): no
// describen a ninguna persona ni son evidencia de usabilidad.
import test from 'node:test';
import assert from 'node:assert/strict';
import { declararObjetivos, registrarSesion, contrastar, intervaloWilson, registrarHallazgo, puertaUsabilidad, proteccionDeAccion } from '../evaluacion.mjs';

const objetivos = declararObjetivos([
  { tarea: 'registrar-observacion', metrica: 'exito', umbral: 0.8 },
  { tarea: 'registrar-observacion', metrica: 'tiempo', umbral: 90 },
]);
const ejercicio = (n, exito, segundos, errores = 0) => registrarSesion(objetivos, {
  ejercicio: true, origen: 'sesion-presencial', participante: `P0${n}`, consentimiento: true, fecha: '2026-12-22',
  evaluador: 'taller', evidencia: 'ejercicio del taller', perfil: 'guía de campo',
  resultados: [{ tarea: 'registrar-observacion', exito, segundos, errores }] });
const cinco = [ejercicio(1, true, 60), ejercicio(2, true, 75), ejercicio(3, true, 80, 1), ejercicio(4, false, 140, 3), ejercicio(5, true, 70)];

test('los objetivos se declaran medibles', () => {
  assert.throws(() => declararObjetivos([]), { code: 'USABILITY_GOALS_REQUIRED' });
  assert.throws(() => declararObjetivos([{ tarea: 't', metrica: 'agrado', umbral: 1 }]), { code: 'USABILITY_GOAL_INVALID' });
  assert.throws(() => declararObjetivos([{ tarea: 't', metrica: 'exito', umbral: 80 }]), { code: 'USABILITY_GOAL_INVALID' });
});

test('caso adverso: un resultado simulado o sin consentimiento no se registra', () => {
  const base = { ejercicio: false, participante: 'P01', consentimiento: true, fecha: '2026-12-22', evaluador: 'e', evidencia: 'acta', perfil: 'guía', resultados: [] };
  for (const origen of ['simulado', 'sintetico', 'modelo-de-lenguaje', undefined])
    assert.throws(() => registrarSesion(objetivos, { ...base, origen }), { code: 'EVAL_SYNTHETIC_RESULT' });
  assert.throws(() => registrarSesion(objetivos, { ...base, origen: 'sesion-remota', participante: 'Ana Mora' }), { code: 'EVAL_PARTICIPANT_NOT_PSEUDONYMOUS' });
  assert.throws(() => registrarSesion(objetivos, { ...base, origen: 'sesion-remota', consentimiento: false }), { code: 'EVAL_CONSENT_REQUIRED' });
  assert.throws(() => registrarSesion(objetivos, { ...base, origen: 'sesion-remota', evidencia: '' }), { code: 'EVAL_SESSION_INCOMPLETE' });
  const { ejercicio: _, ...sinMarca } = base;
  assert.throws(() => registrarSesion(objetivos, { ...sinMarca, origen: 'sesion-remota' }), { code: 'EVAL_EXERCISE_FLAG_REQUIRED' });
});

test('el contraste da cada objetivo con su intervalo: 4 de 5 no es lo mismo que 80 % seguro', () => {
  const [exito, tiempo] = contrastar(objetivos, cinco);
  assert.deepEqual([exito.valor, exito.estado], [0.8, 'cumple']);
  assert.ok(exito.intervalo.inferior < 0.4 && exito.intervalo.superior > 0.95);
  // La mediana de tiempo usa solo a quienes completaron: 60, 70, 75 y 80.
  assert.deepEqual([tiempo.valor, tiempo.estado], [72.5, 'cumple']);
  assert.deepEqual(intervaloWilson(0, 0), null);
});

test('una puerta de salida sin evaluación registrada no pasa; lo marcado como ejercicio no cuenta', () => {
  assert.deepEqual(puertaUsabilidad({ objetivos }).pasa, false);
  const porOmision = puertaUsabilidad({ objetivos, sesiones: cinco });
  assert.deepEqual([porOmision.pasa, porOmision.nivel], [false, 'ninguno']);
  const logica = puertaUsabilidad({ objetivos, sesiones: cinco, admitirEjercicios: true });
  assert.deepEqual([logica.pasa, logica.nivel, logica.soloParaPruebas], [true, 'usuarios', true]);
  const tres = puertaUsabilidad({ objetivos, sesiones: cinco.slice(0, 3), admitirEjercicios: true });
  assert.equal(tres.nivel, 'usuarios-insuficientes'); assert.equal(tres.pasa, false);
});

test('la evaluación heurística: gravedad 0 a 4 y los hallazgos mayores exigen decisión', () => {
  assert.throws(() => registrarHallazgo({ ejercicio: true, heuristica: 'bonito', gravedad: 2, ubicacion: 'x', descripcion: 'x', evaluador: 'x' }), { code: 'EVAL_HEURISTIC_UNKNOWN' });
  assert.throws(() => registrarHallazgo({ ejercicio: true, heuristica: 'consistencia', gravedad: 5, ubicacion: 'x', descripcion: 'x', evaluador: 'x' }), { code: 'EVAL_SEVERITY_INVALID' });
  const mayor = registrarHallazgo({ ejercicio: true, heuristica: 'prevenir-errores', gravedad: 3, ubicacion: 'botón borrar observación', descripcion: 'Borra sin confirmar', evaluador: 'taller' });
  const p = puertaUsabilidad({ objetivos, hallazgos: [mayor], admitirEjercicios: true });
  assert.deepEqual([p.pasa, p.nivel], [false, 'minimo']);
  assert.match(p.motivos[0], /mayor sin decisión/);
  assert.equal(puertaUsabilidad({ objetivos, hallazgos: [{ ...mayor, decision: 'Se agrega deshacer en la versión 0.4' }], admitirEjercicios: true }).pasa, true);
});

test('errores humanos: confirmar lo irreversible y ofrecer deshacer lo caro', () => {
  assert.equal(proteccionDeAccion({ reversible: false, costoDeErrar: 'alto' }), 'confirmar-nombrando-el-objeto');
  assert.equal(proteccionDeAccion({ reversible: false, costoDeErrar: 'bajo' }), 'confirmar');
  assert.equal(proteccionDeAccion({ reversible: true, costoDeErrar: 'alto' }), 'ofrecer-deshacer');
  assert.equal(proteccionDeAccion({ reversible: true, costoDeErrar: 'bajo' }), 'directa');
});
