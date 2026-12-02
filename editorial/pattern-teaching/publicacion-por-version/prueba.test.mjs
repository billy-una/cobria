// Publicación por versión: el «antes» muestra el problema y el «después» lo resuelve.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as antes from './antes.mjs';
import * as despues from './despues.mjs';

test('antes: un fallo a mitad de la migración deja al público viendo una mezcla', () => {
  assert.throws(() => antes.migrar([['parcela-1', 'bosque secundario'], ['parcela-2', undefined]]));
  assert.deepEqual([...antes.coberturaPublica.values()], ['bosque secundario', undefined]);   // ni v6 ni v7
});

test('después: propone cambiar el puntero a una candidata verificada', () => {
  assert.deepEqual(despues.proponerPublicacion({ activa: 'cobertura-v6', candidata: 'cobertura-v7', verificada: true }),
    { activaPropuesta: 'cobertura-v7', anterior: 'cobertura-v6', persistida: false });
});

test('después: no publica una candidata sin verificar', () => {
  assert.throws(() => despues.proponerPublicacion({ activa: 'cobertura-v6', candidata: 'cobertura-v7', verificada: false }), /CANDIDATE_NOT_VERIFIED/);
});

test('después: volver atrás es otro cambio de puntero', () => {
  const p = despues.proponerPublicacion({ activa: 'cobertura-v6', candidata: 'cobertura-v7', verificada: true });
  assert.equal(despues.revertir(p).activaPropuesta, 'cobertura-v6');
});
