// Prueba. La detección emite señales solo al alcanzar el umbral en la ventana, cuenta
// ámbitos distintos cuando la regla lo pide, declara la SEV más alta con criterios y
// estima la magnitud sin copiar contenido. Las reglas sin dueño se rechazan.
import test from 'node:test';
import assert from 'node:assert/strict';
import { validarRegla, evaluar, declarar, magnitud } from '../deteccion.mjs';

const MIN = 60_000;
const ahora = 10_000_000;

const reglaLogin = { id: 'SEC_SIGNAL_LOGIN_FAILURES', evento: 'LOGIN_FAILED', agruparPor: 'actor', umbral: 5, ventanaMs: 10 * MIN, dueno: 'equipo-seguridad' };
const reglaSondeo = { id: 'SEC_SIGNAL_SCOPE_PROBING', evento: 'ACCESS_DENIED', agruparPor: 'actor', distintos: 'ambito', umbral: 5, ventanaMs: MIN, dueno: 'equipo-seguridad' };
const criterios = [{ regla: 'SEC_SIGNAL_LOGIN_FAILURES', sev: 'SEV-3' }, { regla: 'SEC_SIGNAL_SCOPE_PROBING', sev: 'SEV-2' }];

const ambitosAjenos = ['reserva-norte', 'reserva-este', 'reserva-oeste', 'reserva-alta', 'reserva-baja', 'reserva-costa', 'reserva-valle'];
// 20 accesos denegados de cli-x sobre 7 ámbitos ajenos en los últimos 60 s.
const sondeo = Array.from({ length: 20 }, (_, i) => ({
  tipo: 'ACCESS_DENIED', actor: 'cli-x', ambito: ambitosAjenos[i % 7], recurso: `ped-${i}`, en: ahora - 57_000 + i * 3_000, detalle: 'contenido-privado',
}));

test('3 fallos de login en 10 minutos con umbral 5 no generan señal', () => {
  const eventos = [1, 4, 8].map(m => ({ tipo: 'LOGIN_FAILED', actor: 'cli-ana', ambito: 'reserva-sur', en: ahora - m * MIN }));
  assert.deepEqual(evaluar(eventos, [reglaLogin], ahora), []);
});

test('caso adverso: 5 fallos sí la generan, pero los de fuera de la ventana no cuentan', () => {
  const dentro = [1, 2, 3, 4, 5].map(m => ({ tipo: 'LOGIN_FAILED', actor: 'cli-ana', ambito: 'reserva-sur', en: ahora - m * MIN }));
  const fuera = [11, 12, 13].map(m => ({ tipo: 'LOGIN_FAILED', actor: 'cli-luis', ambito: 'reserva-sur', en: ahora - m * MIN }));
  assert.deepEqual(evaluar([...dentro, ...fuera], [reglaLogin], ahora),
    [{ regla: 'SEC_SIGNAL_LOGIN_FAILURES', clave: 'cli-ana', conteo: 5, desde: ahora - 5 * MIN, hasta: ahora - MIN }]);
});

test('20 ACCESS_DENIED sobre 7 ámbitos ajenos en 60 s: señal, SEV-2 y magnitud de 7 ámbitos', () => {
  const senales = evaluar(sondeo, [reglaLogin, reglaSondeo], ahora);
  assert.equal(senales.length, 1);
  assert.deepEqual(senales[0], { regla: 'SEC_SIGNAL_SCOPE_PROBING', clave: 'cli-x', conteo: 7, desde: ahora - 57_000, hasta: ahora });
  const incidente = declarar(senales, criterios);
  assert.equal(incidente.sev, 'SEV-2');
  assert.deepEqual(incidente.reglas, ['SEC_SIGNAL_SCOPE_PROBING']);
  const m = magnitud(sondeo, 'cli-x', senales[0].desde, senales[0].hasta);
  assert.deepEqual(m.ambitos, [...ambitosAjenos].sort());
  assert.equal(m.recursos.length, 20);
  assert.equal(m.eventos, 20);
  assert.equal(JSON.stringify(m).includes('contenido-privado'), false);
});

test('caso adverso: muchos rechazos sobre un solo ámbito no son sondeo de ámbitos', () => {
  const insistente = Array.from({ length: 20 }, (_, i) => ({ tipo: 'ACCESS_DENIED', actor: 'cli-y', ambito: 'reserva-norte', en: ahora - i * 1_000 }));
  assert.deepEqual(evaluar(insistente, [reglaSondeo], ahora), []);
});

test('declarar elige la severidad más alta y devuelve null sin señales con criterio', () => {
  const senales = [
    { regla: 'SEC_SIGNAL_LOGIN_FAILURES', clave: 'cli-ana', conteo: 5, desde: 1, hasta: 2 },
    { regla: 'SEC_SIGNAL_SCOPE_PROBING', clave: 'cli-x', conteo: 7, desde: 1, hasta: 2 },
  ];
  assert.equal(declarar(senales, criterios).sev, 'SEV-2');
  assert.equal(declarar([], criterios), null);
  assert.equal(declarar([{ regla: 'OTRA', clave: 'a', conteo: 9, desde: 1, hasta: 2 }], criterios), null);
});

test('caso adverso: sin criterios no se declara y un criterio mal formado se rechaza', () => {
  assert.throws(() => declarar([], []), { code: 'INCIDENT_CRITERIA_MISSING' });
  assert.throws(() => declarar([], undefined), { code: 'INCIDENT_CRITERIA_MISSING' });
  assert.throws(() => declarar([], [{ regla: 'X', sev: 'grave' }]), { code: 'INCIDENT_CRITERIA_INVALID' });
});

test('caso adverso: regla sin dueño u otros campos inválidos se rechaza', () => {
  const { dueno, ...sinDueno } = reglaSondeo;
  assert.throws(() => validarRegla(sinDueno), { code: 'DETECTION_RULE_INVALID' });
  assert.throws(() => evaluar(sondeo, [sinDueno], ahora), { code: 'DETECTION_RULE_INVALID' });
  assert.throws(() => validarRegla({ ...reglaLogin, umbral: 0 }), { code: 'DETECTION_RULE_INVALID' });
  assert.throws(() => validarRegla({ ...reglaLogin, agruparPor: 'ip' }), { code: 'DETECTION_RULE_INVALID' });
  assert.throws(() => validarRegla({ ...reglaSondeo, distintos: 'actor' }), { code: 'DETECTION_RULE_INVALID' });
  assert.equal(validarRegla(reglaLogin), reglaLogin);
});

test('caso adverso: evaluar sin instante, evento sin tiempo o magnitud con intervalo invertido', () => {
  assert.throws(() => evaluar([], [reglaLogin]), { code: 'DETECTION_NOW_REQUIRED' });
  assert.throws(() => evaluar([{ tipo: 'LOGIN_FAILED', actor: 'a' }], [reglaLogin], ahora), { code: 'DETECTION_EVENT_INVALID' });
  assert.throws(() => magnitud(sondeo, 'cli-x', 10, 5), { code: 'DETECTION_RANGE_INVALID' });
});
