// Prueba. ENG-021: cada aviso pasa por una bandeja que respeta preferencias, registra cada
// intento y nunca entrega dos veces la misma clave por el mismo canal.
import test from 'node:test';
import assert from 'node:assert/strict';
import { declararTipos, crearPreferencias, crearBandeja } from '../notificaciones.mjs';

const codigo = code => e => e.code === code;
const tipos = declararTipos([
  { id: 'pago-confirmado', canales: ['app', 'correo'], transaccional: true },
  { id: 'nueva-salida-guiada', canales: ['app', 'correo', 'sms'] },
]);
const persona = { id: 'visitante-1', contactos: { correo: 'visitante@example.test', sms: '+50600000000' } };

function preparar({ correo } = {}) {
  let ahora = Date.UTC(2026, 11, 18, 15);
  const enviados = [];
  const canales = {
    correo: correo ?? (async m => { enviados.push(m); }),
    sms: async m => { enviados.push(m); },
  };
  const preferencias = crearPreferencias(tipos);
  const bandeja = crearBandeja({ tipos, preferencias, canales, reloj: () => ahora, esperaBaseMs: 1000 });
  return { bandeja, preferencias, enviados, avanzar: ms => { ahora += ms; } };
}

test('un aviso repetido con la misma clave no se entrega dos veces', async () => {
  const { bandeja, enviados } = preparar();
  bandeja.encolar({ clave: 'pago-77', usuario: persona, tipo: 'pago-confirmado', datos: { monto: '₡12 500' } });
  assert.equal(bandeja.encolar({ clave: 'pago-77', usuario: persona, tipo: 'pago-confirmado', datos: { monto: '₡12 500' } }).repetido, true);
  await bandeja.procesar(); await bandeja.procesar();
  assert.equal(enviados.length, 1);
  assert.equal(enviados[0].clave, 'pago-77:correo');
  assert.equal(bandeja.buzon('visitante-1').length, 1);
  assert.throws(() => bandeja.encolar({ clave: 'pago-77', usuario: persona, tipo: 'pago-confirmado', datos: { monto: '₡1' } }), codigo('NOTIFY_KEY_CONFLICT'));
});

test('las preferencias se respetan y lo transaccional no se apaga', async () => {
  const { bandeja, preferencias, enviados } = preparar();
  preferencias.cambiar('visitante-1', 'nueva-salida-guiada', 'sms', false);
  assert.throws(() => preferencias.cambiar('visitante-1', 'pago-confirmado', 'correo', false), codigo('NOTIFY_PREFERENCE_LOCKED'));
  bandeja.encolar({ clave: 'salida-9', usuario: persona, tipo: 'nueva-salida-guiada', datos: { salida: 'Colibríes 06:00' } });
  await bandeja.procesar();
  assert.deepEqual(enviados.map(m => m.clave), ['salida-9:correo']);
  const sms = bandeja.registro('salida-9').entregas.find(e => e.canal === 'sms');
  assert.deepEqual([sms.estado, sms.motivo], ['suprimida', 'preferencia']);
});

test('un fallo transitorio se reintenta con espera y uno permanente queda registrado', async () => {
  let llamadas = 0;
  const { bandeja, avanzar } = preparar({ correo: async () => { llamadas++; if (llamadas < 3) throw Object.assign(new Error('Tiempo agotado'), { transitorio: true }); } });
  bandeja.encolar({ clave: 'pago-80', usuario: persona, tipo: 'pago-confirmado', datos: {} });
  await bandeja.procesar();           // falla 1
  assert.equal(await bandeja.procesar(), 0, 'espera su turno');
  avanzar(1000); await bandeja.procesar();  // falla 2
  avanzar(2000); await bandeja.procesar();  // entrega
  const correo = bandeja.registro('pago-80').entregas.find(e => e.canal === 'correo');
  assert.deepEqual(correo.intentos.map(i => i.resultado), ['transitorio', 'transitorio', 'entregada']);

  const otro = preparar({ correo: async () => { throw new Error('Dirección inexistente'); } });
  const sinApp = { id: 'v2', contactos: { correo: 'nadie@example.test' } };
  otro.preferencias.cambiar('v2', 'nueva-salida-guiada', 'app', false);
  otro.bandeja.encolar({ clave: 'salida-10', usuario: sinApp, tipo: 'nueva-salida-guiada', datos: {} });
  await otro.bandeja.procesar();
  assert.equal(otro.bandeja.registro('salida-10').estado, 'sin-entregar');
  assert.deepEqual(otro.bandeja.sinEntregar(), ['salida-10']);
});

test('un aviso nunca lleva secretos y el registro no copia el contenido', () => {
  const { bandeja } = preparar();
  assert.throws(() => bandeja.encolar({ clave: 'x', usuario: persona, tipo: 'pago-confirmado', datos: { contrasena: 'abc' } }), codigo('NOTIFY_SECRET_IN_PAYLOAD'));
  assert.throws(() => bandeja.encolar({ clave: 'y', usuario: persona, tipo: 'otro', datos: {} }), codigo('NOTIFY_TYPE_UNKNOWN'));
  bandeja.encolar({ clave: 'z', usuario: persona, tipo: 'pago-confirmado', datos: { monto: '₡5' } });
  assert.equal(JSON.stringify(bandeja.registro('z')).includes('₡5'), false);
  assert.throws(() => declararTipos([{ id: 'a', canales: ['fax'] }]), codigo('NOTIFY_CHANNEL_UNKNOWN'));
});
