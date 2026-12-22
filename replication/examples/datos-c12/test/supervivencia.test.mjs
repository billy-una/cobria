// Prueba. Enmienda a ENG-023: con censura, la tasa ingenua subestima y Kaplan-Meier no.
import test from 'node:test';
import assert from 'node:assert/strict';
import { kaplanMeier, tasaIngenua } from '../supervivencia.mjs';
import { crearAzar } from '../azar.mjs';

test('Kaplan-Meier a mano con tres reservas', () => {
  // Una cancela el día 2, otra queda censurada el día 3, otra cancela el día 5.
  const km = kaplanMeier([{ dias: 2, cancelo: true }, { dias: 3, cancelo: false }, { dias: 5, cancelo: true }]);
  assert.deepEqual(km.curva.map(c => [c.dia, +c.sobrevive.toFixed(4)]), [[0, 1], [2, 0.6667], [5, 0]]);
  assert.throws(() => kaplanMeier([{ dias: -1, cancelo: true }]), { code: 'SURVIVAL_ROW_INVALID' });
});

test('caso adverso: con reservas recientes, la tasa ingenua subestima la cancelación', () => {
  // Cada día se cancela con probabilidad 1 % hasta 60 días; los datos se cortan hoy y las
  // reservas se hicieron en los últimos 60 días: muchas todavía no tuvieron tiempo.
  // La pregunta: ¿qué proporción cancela dentro de los 50 días?
  const azar = crearAzar(17), diaria = 0.01;
  const filas = Array.from({ length: 3000 }, () => {
    const hechaHace = Math.floor(azar.siguiente() * 60);
    let d = 0; while (d < hechaHace && azar.siguiente() >= diaria) d++;
    return d < hechaHace ? { dias: d + 1, cancelo: true } : { dias: hechaHace, cancelo: false };
  });
  const verdad = 1 - (1 - diaria) ** 50;
  const km = 1 - kaplanMeier(filas).sobreviveHasta(50);
  const ingenua = tasaIngenua(filas);
  assert.ok(Math.abs(km - verdad) < 0.03, `Kaplan-Meier ${km} frente a ${verdad}`);
  assert.ok(ingenua < verdad - 0.05, `ingenua ${ingenua} frente a ${verdad}`);
});
