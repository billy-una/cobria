// Prueba. Enmiendas a ENG-026: calibración, prevalencia, prueba contrafactual y explicación local.
import test from 'node:test';
import assert from 'node:assert/strict';
import { curvaDeCalibracion, errorDeCalibracion, brier, ajustarPrevalencia, pruebaContrafactual, explicar } from '../calibracion.mjs';
import { particionar, logistica } from '../modelo.mjs';
import { reservasSinteticas } from '../datos.mjs';

const p = particionar(reservasSinteticas());
const modelo = logistica().ajustar(p.entrenamiento);
const prueba = p.prueba.abrir('enmiendas de calibración');
const probs = prueba.map(modelo.probabilidad), y = prueba.map(f => f.cancela);

test('la calibración compara lo predicho con lo observado por tramos', () => {
  const curva = curvaDeCalibracion(probs, y);
  assert.equal(curva.reduce((s, t) => s + t.n, 0), 240);
  const ece = errorDeCalibracion(curva);
  assert.ok(ece < 0.1, `error de calibración ${ece}`);
  // Un modelo que siempre dice 0,9 está mal calibrado aunque ordene igual que otro.
  const exagerado = probs.map(() => 0.9);
  assert.ok(errorDeCalibracion(curvaDeCalibracion(exagerado, y)) > 0.5);
  assert.ok(brier(exagerado, y) > brier(probs, y));
});

test('si cambia la proporción de cancelaciones, se corrigen las chances', () => {
  assert.equal(+ajustarPrevalencia(0.3, 0.2, 0.2).toFixed(12), 0.3);
  const ajustadas = probs.map(x => ajustarPrevalencia(x, 0.23, 0.4));
  assert.ok(ajustadas.every((a, i) => a > probs[i]));
  assert.ok(ajustadas.reduce((s, x) => s + x, 0) / 240 > 0.3);
});

test('caso adverso: la prueba contrafactual muestra que el canal decide por sí solo', () => {
  const valores = ['web', 'agencia', 'telefono'];
  const con = pruebaContrafactual(modelo, prueba, { atributo: 'canal', valores, umbral: 0.3 });
  assert.ok(con.cambian > 0, 'cambiar solo el canal cambia decisiones');
  const sinCanal = logistica({ excluir: ['canal'] }).ajustar(p.entrenamiento);
  assert.equal(pruebaContrafactual(sinCanal, prueba, { atributo: 'canal', valores, umbral: 0.3 }).cambian, 0);
});

test('la explicación local suma exactamente la diferencia con la fila promedio', () => {
  const fila = { anticipacion: 120, personas: 2, deposito: true, canal: 'agencia' };
  const e = explicar(modelo, fila, p.entrenamiento);
  const suma = e.contribuciones.reduce((s, c) => s + c.aporte, 0);
  assert.ok(Math.abs(suma - (e.logitFila - e.logitPromedio)) < 1e-9);
  assert.equal(e.contribuciones[0].variable, 'anticipacion', 'la anticipación de 120 días es lo que más pesa');
  assert.ok(e.contribuciones.find(c => c.variable === 'deposito').aporte < 0);
});
