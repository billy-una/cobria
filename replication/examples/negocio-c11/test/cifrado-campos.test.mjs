// Prueba. ENG-030: cifrado autenticado con ámbito, id, revisión y campo como datos
// asociados; claves con versión y propósito; huella con clave contra manipulación.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { crearAnillo, huellaConClave, verificarHuella, formaCanonica } from '../claves.mjs';
import { cifrarCampo, descifrarCampo, necesitaRecifrar, recifrar } from '../cifrado-campos.mjs';

const ctx = { ambito: 'reserva-sur', id: 'cliente-7', revision: 3, campo: 'telefono' };

test('cifra y descifra; el mismo texto cifrado dos veces da sobres distintos', () => {
  const anillo = crearAnillo();
  const a = cifrarCampo(anillo, '+506 8888 0000', ctx), b = cifrarCampo(anillo, '+506 8888 0000', ctx);
  assert.notEqual(a, b);
  assert.ok(!a.includes('8888'));
  assert.equal(descifrarCampo(anillo, a, ctx), '+506 8888 0000');
});

test('caso adverso: un cifrado copiado a otro ámbito, registro o campo no se descifra', () => {
  const anillo = crearAnillo();
  const sobre = cifrarCampo(anillo, '+506 8888 0000', ctx);
  for (const otro of [{ ambito: 'reserva-norte' }, { id: 'cliente-8' }, { campo: 'correo' }, { revision: 4 }])
    assert.throws(() => descifrarCampo(anillo, sobre, { ...ctx, ...otro }), { code: 'CRYPTO_DECRYPT_FAILED' });
  // Un byte cambiado en el cifrado también falla: GCM autentica.
  const partes = sobre.split('.'); partes[3] = (partes[3][0] === 'A' ? 'B' : 'A') + partes[3].slice(1);
  assert.throws(() => descifrarCampo(anillo, partes.join('.'), ctx), { code: 'CRYPTO_DECRYPT_FAILED' });
  assert.throws(() => cifrarCampo(anillo, 'x', { ambito: 'reserva-sur' }), { code: 'CRYPTO_CONTEXT_REQUIRED' });
});

test('rotar: lo viejo se descifra, se recifra con la nueva y retirar la vieja lo vuelve ilegible', () => {
  const anillo = crearAnillo({ maestras: { 'k-1': randomBytes(32) }, vigente: 'k-1' });
  const viejo = cifrarCampo(anillo, '+506 8888 0000', ctx), olvidado = cifrarCampo(anillo, '+506 7777 0000', ctx);
  anillo.rotar('k-2');
  assert.equal(necesitaRecifrar(anillo, viejo), true);
  const nuevo = recifrar(anillo, viejo, ctx);
  assert.equal(nuevo.split('.')[1], 'k-2');
  assert.throws(() => anillo.retirar('k-2'), { code: 'CRYPTO_KEY_IN_USE' });
  anillo.retirar('k-1');
  assert.equal(descifrarCampo(anillo, nuevo, ctx), '+506 8888 0000');
  // Borrado criptográfico: lo que no se recifró ya no se puede leer, tampoco en un respaldo.
  assert.throws(() => descifrarCampo(anillo, olvidado, ctx), { code: 'CRYPTO_DECRYPT_FAILED' });
});

test('una clave por propósito; las claves débiles o desconocidas se rechazan', () => {
  const anillo = crearAnillo();
  assert.notDeepEqual(anillo.subclave('k-1', 'campos'), anillo.subclave('k-1', 'huellas'));
  assert.throws(() => anillo.subclave('k-1', 'webhooks'), { code: 'CRYPTO_KEY_PURPOSE' });
  assert.throws(() => crearAnillo({ maestras: { 'k-1': Buffer.from('clave123') } }), { code: 'CRYPTO_KEY_WEAK' });
});

test('huella con clave: quien reescribe el dato recalcula un SHA-256, pero no el HMAC', () => {
  const anillo = crearAnillo();
  const proyeccion = { ambito: 'reserva-sur', especies: 41, revision: 9 };
  const huella = huellaConClave(anillo, proyeccion);
  assert.equal(verificarHuella(anillo, { revision: 9, especies: 41, ambito: 'reserva-sur' }, huella), true);
  const falsa = { ...proyeccion, especies: 55 };
  // Sin clave, el atacante produce un SHA-256 válido para su dato falso...
  const shaFalso = createHash('sha256').update(formaCanonica(falsa)).digest('hex');
  assert.equal(shaFalso, createHash('sha256').update(formaCanonica(falsa)).digest('hex'));
  // ...pero no una huella con clave que verifique.
  assert.equal(verificarHuella(anillo, falsa, huella), false);
  assert.equal(verificarHuella(anillo, falsa, huellaConClave(crearAnillo(), falsa)), false);
});
