// Prueba. ENG-029: contraseñas con derivación lenta y versionada, login que no revela
// cuentas, límite de intentos, restablecimiento de un uso, sesión rotada al entrar, CSRF y
// cierre que revoca en el servidor.
import test from 'node:test';
import assert from 'node:assert/strict';
import { crearIdentidad, guardarContrasena } from '../identidad.mjs';

const CLAVE = 'quetzal-en-el-roble-12';
function preparar() {
  let ahora = Date.UTC(2026, 11, 22, 8);
  const id = crearIdentidad({ reloj: () => ahora });
  id.registrar({ correo: 'Guia@Reserva.test', contrasena: CLAVE });
  return { id, avanzar: ms => { ahora += ms; } };
}

test('la contraseña se guarda derivada, con sal propia y versión; nunca en claro', () => {
  const { id } = preparar();
  const g = id.guardado('guia@reserva.test');
  assert.equal(g.version, 2);
  assert.ok(!JSON.stringify(g).includes(CLAVE));
  // La misma contraseña con otra sal da otra huella.
  assert.notEqual(guardarContrasena(CLAVE).huella, guardarContrasena(CLAVE).huella);
  assert.throws(() => id.registrar({ correo: 'otra@reserva.test', contrasena: 'corta' }), { code: 'ID_PASSWORD_WEAK' });
});

test('caso adverso: el login responde igual exista o no la cuenta', () => {
  const { id } = preparar();
  const capturar = f => { try { f(); } catch (e) { return [e.code, e.message]; } };
  const conCuenta = capturar(() => id.entrar({ correo: 'guia@reserva.test', contrasena: 'equivocada-123' }));
  const sinCuenta = capturar(() => id.entrar({ correo: 'nadie@reserva.test', contrasena: 'equivocada-123' }));
  assert.deepEqual(conCuenta, sinCuenta);
  assert.equal(conCuenta[0], 'ID_LOGIN_FAILED');
});

test('el límite de intentos cuenta por correo, también si la cuenta no existe', () => {
  const { id, avanzar } = preparar();
  for (const correo of ['guia@reserva.test', 'nadie@reserva.test']) {
    for (let i = 0; i < 5; i++) assert.throws(() => id.entrar({ correo, contrasena: 'equivocada-123' }), { code: 'ID_LOGIN_FAILED' });
    assert.throws(() => id.entrar({ correo, contrasena: CLAVE }), { code: 'ID_LOGIN_LOCKED' });
  }
  avanzar(15 * 60_000);
  assert.ok(id.entrar({ correo: 'guia@reserva.test', contrasena: CLAVE }).id);
});

test('entrar rota la sesión anterior y deriva de nuevo una contraseña con parámetros viejos', () => {
  const { id } = preparar();
  id._conParametros('guia@reserva.test', CLAVE, 1);
  const anonima = id.entrar({ correo: 'guia@reserva.test', contrasena: CLAVE });
  const nueva = id.entrar({ correo: 'guia@reserva.test', contrasena: CLAVE, sesionAnterior: anonima.id });
  assert.notEqual(nueva.id, anonima.id);
  assert.throws(() => id.sesion(anonima.id), { code: 'ID_SESSION_INVALID' });
  assert.equal(id.guardado('guia@reserva.test').version, 2);
  assert.match(id.cookie(nueva.id), /^__Host-sesion=[\w-]+; Path=\/; HttpOnly; Secure; SameSite=Lax; Max-Age=\d+$/);
});

test('CSRF: sin token o desde otro origen se rechaza; leer no lo necesita', () => {
  const { id } = preparar();
  const s = id.entrar({ correo: 'guia@reserva.test', contrasena: CLAVE });
  const propio = 'https://reserva.test';
  assert.equal(id.comprobarCsrf({ sesionId: s.id, metodo: 'GET', origenPropio: propio }), true);
  assert.throws(() => id.comprobarCsrf({ sesionId: s.id, metodo: 'POST', origen: propio, origenPropio: propio }), { code: 'ID_CSRF_REJECTED' });
  assert.throws(() => id.comprobarCsrf({ sesionId: s.id, metodo: 'POST', token: s.csrf, origen: 'https://otro.test', origenPropio: propio }), { code: 'ID_CSRF_REJECTED' });
  assert.equal(id.comprobarCsrf({ sesionId: s.id, metodo: 'POST', token: s.csrf, origen: propio, origenPropio: propio }), true);
});

test('salir revoca en el servidor y la sesión vence por inactividad', () => {
  const { id, avanzar } = preparar();
  const a = id.entrar({ correo: 'guia@reserva.test', contrasena: CLAVE });
  id.salir(a.id);
  assert.throws(() => id.sesion(a.id), { code: 'ID_SESSION_INVALID' });
  const b = id.entrar({ correo: 'guia@reserva.test', contrasena: CLAVE });
  avanzar(29 * 60_000); id.sesion(b.id);
  avanzar(31 * 60_000);
  assert.throws(() => id.sesion(b.id), { code: 'ID_SESSION_EXPIRED' });
});

test('restablecer: misma respuesta, token de un uso que vence y cierra las sesiones', () => {
  const { id, avanzar } = preparar();
  const s = id.entrar({ correo: 'guia@reserva.test', contrasena: CLAVE });
  assert.deepEqual(id.pedirRestablecimiento({ correo: 'guia@reserva.test' }), id.pedirRestablecimiento({ correo: 'nadie@reserva.test' }));
  const [carta] = id.buzon();
  assert.equal(id.buzon().length, 1);
  assert.equal(carta.para, 'guia@reserva.test');
  id.restablecer({ token: carta.token, contrasena: 'colibri-de-montana-34' });
  assert.throws(() => id.restablecer({ token: carta.token, contrasena: 'otra-contrasena-56' }), { code: 'ID_RESET_INVALID' });
  assert.throws(() => id.sesion(s.id), { code: 'ID_SESSION_INVALID' });
  assert.ok(id.entrar({ correo: 'guia@reserva.test', contrasena: 'colibri-de-montana-34' }).id);
  id.pedirRestablecimiento({ correo: 'guia@reserva.test' });
  avanzar(31 * 60_000);
  assert.throws(() => id.restablecer({ token: id.buzon()[1].token, contrasena: 'tarde-de-mas-789' }), { code: 'ID_RESET_INVALID' });
});
