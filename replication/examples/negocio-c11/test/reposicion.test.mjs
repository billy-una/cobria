// Prueba. Reposición: el inventario del sistema es una estimación que el conteo corrige con
// un ajuste anexado, el punto de pedido por remuestreo se repite con la misma semilla y una
// tasa con pocos intentos se apoya en una previa declarada.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existencias, registrarConteo, tasaDeMerma, puntoDePedido, sugerirPedido, tasaConPrevia, crearAleatorio } from '../reposicion.mjs';

const codigo = code => e => e.code === code;
const libro = [
  { productoId: 'camiseta-reserva-sur', cantidad: 20, tipo: 'entrada', fecha: '2026-11-01T08:00:00Z' },
  { productoId: 'camiseta-reserva-sur', cantidad: -5, tipo: 'venta', fecha: '2026-11-03T15:00:00Z' },
  { productoId: 'camiseta-reserva-sur', cantidad: -3, tipo: 'venta', fecha: '2026-11-05T11:00:00Z' },
  { productoId: 'gorra-reserva-sur', cantidad: 7, tipo: 'entrada', fecha: '2026-11-01T08:00:00Z' },
];
const demanda = [2, 3, 1, 4, 2, 0, 5, 3, 2, 3, 1, 2, 4, 3];

test('el sistema dice 12, se cuentan 9: ajuste de −3 con motivo, sin sobrescribir', () => {
  assert.equal(existencias(libro, 'camiseta-reserva-sur'), 12);
  const ajuste = registrarConteo(libro, { productoId: 'camiseta-reserva-sur', contado: 9, motivo: 'merma', quien: 'ana', fecha: '2026-11-06T18:00:00Z' });
  assert.equal(ajuste.cantidad, -3);
  assert.equal(ajuste.tipo, 'ajuste-conteo');
  assert.equal(ajuste.motivo, 'merma');
  assert.equal(libro.length, 4, 'el libro no cambia: el ajuste se anexa aparte');
  assert.equal(existencias([...libro, ajuste], 'camiseta-reserva-sur'), 9);
  assert.equal(registrarConteo(libro, { productoId: 'gorra-reserva-sur', contado: 7, motivo: 'conteo mensual', quien: 'ana', fecha: '2026-11-06' }), null);
});

test('caso adverso: conteo negativo o no entero, o sin motivo, se rechaza', () => {
  const base = { productoId: 'camiseta-reserva-sur', motivo: 'merma', quien: 'ana', fecha: '2026-11-06' };
  assert.throws(() => registrarConteo(libro, { ...base, contado: -1 }), codigo('COUNT_INVALID'));
  assert.throws(() => registrarConteo(libro, { ...base, contado: 8.5 }), codigo('COUNT_INVALID'));
  assert.throws(() => registrarConteo(libro, { ...base, contado: 9, motivo: '  ' }), codigo('ADJUSTMENT_REASON_REQUIRED'));
  assert.throws(() => registrarConteo(libro, { ...base, contado: 9, quien: undefined }), codigo('COUNT_FIELDS_REQUIRED'));
});

test('la merma se mide contra las ventas de la ventana y alerta sobre el umbral', () => {
  const ajuste = registrarConteo(libro, { productoId: 'camiseta-reserva-sur', contado: 9, motivo: 'merma', quien: 'ana', fecha: '2026-11-06T18:00:00Z' });
  const r = tasaDeMerma([...libro, ajuste], { desde: '2026-11-01', hasta: '2026-12-01', umbral: 0.1 });
  assert.deepEqual(r, { perdidas: 3, vendidas: 8, tasa: 3 / 8, alerta: true });
  const sinVentas = tasaDeMerma([ajuste], { desde: '2026-11-01', hasta: '2026-12-01' });
  assert.equal(sinVentas.tasa, null);
  assert.equal(sinVentas.alerta, true);
  assert.throws(() => tasaDeMerma(libro, { desde: '2026-12-01', hasta: '2026-11-01' }), codigo('WINDOW_INVALID'));
});

test('misma semilla, mismo punto de pedido; el punto cubre la demanda esperada', () => {
  const args = { demandaDiaria: demanda, plazoDias: 5, nivelServicio: 0.95, semilla: 42, remuestras: 1000 };
  const a = puntoDePedido(args), b = puntoDePedido(args);
  assert.deepEqual(a, b);
  assert.ok(a.puntoDePedido >= a.demandaEsperada);
  assert.equal(a.seguridad, a.puntoDePedido - a.demandaEsperada);
  assert.ok(puntoDePedido({ ...args, nivelServicio: 0.99 }).puntoDePedido >= puntoDePedido({ ...args, nivelServicio: 0.5 }).puntoDePedido);
  const azar = crearAleatorio(7), otro = crearAleatorio(7);
  assert.deepEqual([azar(), azar()], [otro(), otro()]);
});

test('caso adverso: historial corto, nivel de servicio fuera de (0, 1) o sin semilla', () => {
  const base = { demandaDiaria: demanda, plazoDias: 5, nivelServicio: 0.95, semilla: 1 };
  assert.throws(() => puntoDePedido({ ...base, demandaDiaria: demanda.slice(0, 6) }), codigo('INSUFFICIENT_HISTORY'));
  assert.throws(() => puntoDePedido({ ...base, nivelServicio: 1 }), codigo('SERVICE_LEVEL_INVALID'));
  assert.throws(() => puntoDePedido({ ...base, nivelServicio: 0 }), codigo('SERVICE_LEVEL_INVALID'));
  assert.throws(() => puntoDePedido({ ...base, semilla: undefined }), codigo('SEED_REQUIRED'));
  assert.throws(() => puntoDePedido({ ...base, demandaDiaria: [...demanda, -2] }), codigo('DEMAND_INVALID'));
});

test('se sugiere pedir solo al llegar al punto, hasta cubrir horizonte y seguridad', () => {
  const { puntoDePedido: punto } = puntoDePedido({ demandaDiaria: demanda, plazoDias: 5, nivelServicio: 0.95, semilla: 42 });
  const base = { demandaDiaria: demanda, plazoDias: 5, horizonteDias: 14, puntoDePedido: punto };
  assert.deepEqual(sugerirPedido({ ...base, existencias: punto + 5, enCamino: 0 }), { pedir: false, cantidad: 0, posicion: punto + 5 });
  const s = sugerirPedido({ ...base, existencias: 4, enCamino: 2 });
  assert.equal(s.pedir, true);
  assert.equal(s.posicion, 6);
  assert.ok(s.cantidad + s.posicion >= s.objetivo);
  assert.throws(() => sugerirPedido({ ...base, horizonteDias: 3, existencias: 4 }), codigo('HORIZON_SHORTER_THAN_LEAD_TIME'));
});

test('0 inasistencias de 5 en una salida nueva, con previa 2 de 20, no da 0', () => {
  const r = tasaConPrevia({ exitos: 0, intentos: 5, previa: { alfa: 2, beta: 18 } });
  assert.ok(r.media > 0);
  assert.equal(r.media, 2 / 25);
  assert.ok(r.intervalo[0] >= 0 && r.intervalo[1] <= 1 && r.intervalo[0] <= r.media && r.media <= r.intervalo[1]);
  assert.equal(r.sinDatosPropios, false);
});

test('sin intentos devuelve la previa marcada; datos o previa inválidos se rechazan', () => {
  const r = tasaConPrevia({ exitos: 0, intentos: 0, previa: { alfa: 2, beta: 18 } });
  assert.equal(r.media, 0.1);
  assert.equal(r.sinDatosPropios, true);
  assert.match(r.nota, /sin datos propios/);
  assert.ok(!Number.isNaN(r.intervalo[0]) && !Number.isNaN(r.intervalo[1]));
  assert.throws(() => tasaConPrevia({ exitos: 6, intentos: 5, previa: { alfa: 2, beta: 18 } }), codigo('RATE_DATA_INVALID'));
  assert.throws(() => tasaConPrevia({ exitos: 0, intentos: 5, previa: { alfa: 0, beta: 18 } }), codigo('PRIOR_INVALID'));
  assert.throws(() => tasaConPrevia({ exitos: 0, intentos: 5 }), codigo('PRIOR_INVALID'));
});

test('arqueo: vacío no es cero', () => {
  const libro = [{ productoId: 'mapa', cantidad: 3, tipo: 'entrada', motivo: 'compra', fecha: '2026-12-01' }];
  const base = { productoId: 'mapa', motivo: 'arqueo', quien: 'ana', fecha: '2026-12-02' };
  // Vacío significa «no se contó»: se rechaza, nunca se guarda como cero.
  for (const contado of [undefined, null, '']) assert.throws(() => registrarConteo(libro, { ...base, contado }), e => e.code === 'COUNT_INVALID');
  // Cero significa «se contó y no había»: produce su ajuste.
  assert.equal(registrarConteo(libro, { ...base, contado: 0 }).cantidad, -3);
});
