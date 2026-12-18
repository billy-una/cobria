// Prueba. La matriz de autorización niega accesos horizontales y verticales dentro de
// reserva-sur, ignora rol y cabeceras que el cliente intenta imponer y se recorre entera.
import test from 'node:test';
import assert from 'node:assert/strict';
import { declararMatriz, decidir, recorrerMatriz } from '../matriz-autorizacion.mjs';

const matriz = declararMatriz([
  { rol: 'cliente', operacion: 'leer', relacion: 'propio' },
  { rol: 'cliente', operacion: 'editar', relacion: 'propio' },
  { rol: 'guia', operacion: 'leer', relacion: 'asignado' },
  { rol: 'operador', operacion: 'leer', relacion: 'cualquiera' },
  { rol: 'operador', operacion: 'reembolsar', relacion: 'cualquiera' },
  { rol: 'admin', operacion: 'leer', relacion: 'cualquiera' },
  { rol: 'admin', operacion: 'editar', relacion: 'cualquiera' },
  { rol: 'admin', operacion: 'borrar', relacion: 'cualquiera' },
  { rol: 'admin', operacion: 'reembolsar', relacion: 'cualquiera' },
]);

const ana = { id: 'cli-ana', inquilino: 'reserva-sur', rol: 'cliente' };
const pedidoAna = { id: 'ped-1', inquilino: 'reserva-sur', duenoId: 'cli-ana' };
const pedidoLuis = { id: 'ped-2', inquilino: 'reserva-sur', duenoId: 'cli-luis' };

test('un cliente lee su propio pedido', () => {
  const r = decidir(matriz, { principal: ana, operacion: 'leer', recurso: pedidoAna });
  assert.deepEqual(r, { permitido: true, motivo: 'regla', relacion: 'propio', ignorados: [] });
});

test('caso adverso horizontal: un cliente no lee el pedido de otro cliente del mismo inquilino', () => {
  const r = decidir(matriz, { principal: ana, operacion: 'leer', recurso: pedidoLuis });
  assert.equal(r.permitido, false);
  assert.equal(r.relacion, 'ajeno');
});

test('caso adverso vertical: un cliente no reembolsa ni su propio pedido', () => {
  const r = decidir(matriz, { principal: ana, operacion: 'reembolsar', recurso: pedidoAna });
  assert.equal(r.permitido, false);
  assert.equal(r.motivo, 'sin-regla');
  assert.equal(decidir(matriz, { principal: { id: 'op-1', inquilino: 'reserva-sur', rol: 'operador' }, operacion: 'reembolsar', recurso: pedidoAna }).permitido, true);
});

test('caso adverso: rol, precio y ámbito del cuerpo no elevan y se informan', () => {
  const r = decidir(matriz, {
    principal: ana, operacion: 'borrar', recurso: pedidoLuis,
    cuerpo: { rol: 'admin', inquilino: 'reserva-sur', duenoId: 'cli-ana', precio: 0, ambito: 'reserva-norte', nota: 'hola' },
  });
  assert.equal(r.permitido, false);
  assert.deepEqual(r.ignorados, ['cuerpo.rol', 'cuerpo.inquilino', 'cuerpo.duenoId', 'cuerpo.precio', 'cuerpo.ambito']);
});

test('caso adverso: X-HTTP-Method: DELETE no convierte un leer en borrar', () => {
  const cabeceras = { 'X-HTTP-Method': 'DELETE', 'X-HTTP-Method-Override': 'DELETE', 'X-Original-URL': '/admin', 'X-Rewrite-URL': '/admin', 'X-Forwarded-For': '10.0.0.1' };
  const r = decidir(matriz, { principal: ana, operacion: 'leer', recurso: pedidoAna, cabeceras });
  assert.equal(r.permitido, true);
  assert.equal(r.relacion, 'propio');
  assert.deepEqual(r.ignorados, ['cabecera.x-http-method', 'cabecera.x-http-method-override', 'cabecera.x-original-url', 'cabecera.x-rewrite-url', 'cabecera.x-forwarded-for']);
  // El mismo cliente, pidiendo borrar de verdad, sigue sin permiso.
  assert.equal(decidir(matriz, { principal: ana, operacion: 'borrar', recurso: pedidoAna, cabeceras }).permitido, false);
});

test('un guía ve solo las visitas que tiene asignadas', () => {
  const guia = { id: 'gui-1', inquilino: 'reserva-sur', rol: 'guia', asignados: ['vis-10'] };
  const asignada = { id: 'vis-10', inquilino: 'reserva-sur', duenoId: 'cli-ana' };
  const otra = { id: 'vis-11', inquilino: 'reserva-sur', duenoId: 'cli-ana' };
  assert.equal(decidir(matriz, { principal: guia, operacion: 'leer', recurso: asignada }).relacion, 'asignado');
  assert.equal(decidir(matriz, { principal: guia, operacion: 'leer', recurso: asignada }).permitido, true);
  assert.equal(decidir(matriz, { principal: guia, operacion: 'leer', recurso: otra }).permitido, false);
  assert.equal(decidir(matriz, { principal: guia, operacion: 'editar', recurso: asignada }).permitido, false);
});

test('caso adverso: otro inquilino se deniega aunque el rol sea admin y el dueño coincida', () => {
  const admin = { id: 'adm-1', inquilino: 'reserva-norte', rol: 'admin' };
  const r = decidir(matriz, { principal: admin, operacion: 'leer', recurso: { ...pedidoAna, duenoId: 'adm-1' } });
  assert.deepEqual([r.permitido, r.motivo], [false, 'inquilino-distinto']);
});

test('el recorrido exhaustivo no encuentra diferencias con la decisión real', () => {
  const r = recorrerMatriz(matriz, s => decidir(matriz, s));
  assert.equal(r.celdas, 4 * 4 * 4);
  assert.deepEqual(r.diferencias, []);
});

test('caso adverso: el recorrido detecta una implementación que solo mira el rol', () => {
  const soloRol = ({ principal, operacion }) => ({ permitido: ['propio', 'asignado', 'ajeno'].some(rel => matriz.permite(principal.rol, operacion, rel)) });
  const r = recorrerMatriz(matriz, soloRol);
  assert.ok(r.diferencias.some(d => d.rol === 'cliente' && d.operacion === 'leer' && d.relacion === 'ajeno' && d.real === true));
  assert.ok(r.diferencias.some(d => d.relacion === 'otro-inquilino'));
});

test('caso adverso: rol, operación o relación desconocidos invalidan la matriz', () => {
  assert.throws(() => declararMatriz([{ rol: 'superusuario', operacion: 'leer', relacion: 'propio' }]), { code: 'AUTHZ_MATRIX_INVALID' });
  assert.throws(() => declararMatriz([{ rol: 'cliente', operacion: 'exportar', relacion: 'propio' }]), { code: 'AUTHZ_MATRIX_INVALID' });
  assert.throws(() => declararMatriz([{ rol: 'cliente', operacion: 'leer', relacion: 'vecino' }]), { code: 'AUTHZ_MATRIX_INVALID' });
  assert.throws(() => declararMatriz([]), { code: 'AUTHZ_MATRIX_INVALID' });
  assert.throws(() => decidir(matriz, { operacion: 'leer', recurso: pedidoAna }), { code: 'AUTHZ_PRINCIPAL_REQUIRED' });
  assert.throws(() => decidir(matriz, { principal: ana, operacion: 'leer' }), { code: 'AUTHZ_RESOURCE_REQUIRED' });
  assert.equal(decidir(matriz, { principal: ana, operacion: 'exportar', recurso: pedidoAna }).motivo, 'operacion-desconocida');
});
