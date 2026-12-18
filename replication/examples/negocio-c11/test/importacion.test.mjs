// Prueba. Importación y exportación CSV: BOM, saltos dentro de comillas, UTF-8 estricto,
// tope, esquema, todo-o-nada, lote idempotente, fórmulas neutralizadas y truncamiento.
import test from 'node:test';
import assert from 'node:assert/strict';
import { analizarCsv, validarFilas, importar, crearAlmacen, exportarCsv, verificarExportacion } from '../importacion.mjs';

const codigo = code => e => e.code === code;
const bytes = texto => new TextEncoder().encode(texto);
const ESQUEMA = { columnas: {
  sku: { tipo: 'texto', requerido: true, largoMax: 12 },
  nombre: { tipo: 'texto', requerido: true, largoMax: 40 },
  precio: { tipo: 'monto', requerido: true, min: 0 },
  existencias: { tipo: 'entero', min: 0, max: 10_000 },
  vence: { tipo: 'fecha', min: '2020-01-01', max: '2035-12-31' },
} };
const CATALOGO = [
  'sku,nombre,precio,existencias,vence',
  'RS-001,Taza de la reserva-sur,"4.500,00",12,',
  'RS-002,"Mapa ""Sendero Quetzal""","1.234,50",3,2027-06-30',
  'RS-003,"Guía de aves',
  'edición de bolsillo",12500,40,',
].join('\r\n') + '\r\n';

test('un archivo con BOM y un salto de línea dentro de un campo importa completo', () => {
  const r = analizarCsv(new Uint8Array([0xEF, 0xBB, 0xBF, ...bytes(CATALOGO)]));
  assert.deepEqual(r.encabezado, ['sku', 'nombre', 'precio', 'existencias', 'vence']);
  assert.deepEqual(r.filas.map(f => f.linea), [2, 3, 4]);
  assert.equal(r.filas[1].valores[1], 'Mapa "Sendero Quetzal"');
  assert.equal(r.filas[2].valores[1], 'Guía de aves\r\nedición de bolsillo');
  const v = validarFilas(r, ESQUEMA);
  assert.deepEqual(v.errores, []);
  assert.equal(v.validas[0].datos.precio, 450000);
  assert.equal(v.validas[1].datos.precio, 123450);
  assert.equal(v.validas[2].datos.precio, 1250000);
  assert.equal(v.validas[0].datos.vence, null);
  const almacen = crearAlmacen();
  const res = importar(v, { modo: 'todo-o-nada', claveLote: 'catalogo-reserva-sur-2026-12-18', almacen });
  assert.equal(res.escritas, 3);
  assert.equal(almacen.registros().length, 3);
});

test('separador punto y coma y fin de línea \\n', () => {
  const r = analizarCsv('sku;nombre;precio\nRS-9;Gorra;"7.000,00"\n', { separador: ';' });
  assert.deepEqual(r.filas[0].valores, ['RS-9', 'Gorra', '7.000,00']);
  assert.throws(() => analizarCsv('a', { separador: '"' }), codigo('IMPORT_SEPARATOR_INVALID'));
});

test('caso adverso: Latin-1 se rechaza sin corromper el texto', () => {
  // «Guía» en Latin-1: la í es el byte 0xED, que no es UTF-8 válido aquí.
  const latin1 = new Uint8Array([...bytes('sku,nombre\nRS-1,Gu'), 0xED, ...bytes('a\n')]);
  assert.throws(() => analizarCsv(latin1), e => e.code === 'IMPORT_ENCODING_INVALID' && /Latin-1/.test(e.message));
});

test('caso adverso: el tope se aplica antes de analizar', () => {
  // Una comilla sin cerrar demuestra que no se llegó a analizar.
  assert.throws(() => analizarCsv(bytes('"' + 'x'.repeat(2000)), { tope: 1024 }), codigo('IMPORT_TOO_LARGE'));
  assert.throws(() => analizarCsv('ñ'.repeat(600), { tope: 1024 }), codigo('IMPORT_TOO_LARGE'));
  assert.equal(analizarCsv('sku\nRS-1\n', { tope: 1024 }).filas.length, 1);
});

test('caso adverso: comillas mal formadas indican la línea', () => {
  assert.throws(() => analizarCsv('sku,nombre\nRS-1,ok\nRS-2,"sin cerrar\nRS-3,x\n'),
    e => e.code === 'IMPORT_CSV_MALFORMED' && e.linea === 3);
  assert.throws(() => analizarCsv('sku,nombre\nRS-1,ab"c\n'), e => e.code === 'IMPORT_CSV_MALFORMED' && e.linea === 2);
  assert.throws(() => analizarCsv('sku,nombre\nRS-1,"ab"c\n'), codigo('IMPORT_CSV_MALFORMED'));
});

test('caso adverso: encabezado desconocido, faltante o repetido', () => {
  assert.throws(() => validarFilas(analizarCsv('sku,nombre,precio,color\n'), ESQUEMA), e => e.code === 'IMPORT_HEADER_UNKNOWN' && e.columna === 'color');
  assert.throws(() => validarFilas(analizarCsv('sku,nombre\n'), ESQUEMA), e => e.code === 'IMPORT_HEADER_MISSING' && e.columnas.includes('precio'));
  assert.throws(() => validarFilas(analizarCsv('sku,sku,nombre,precio\n'), ESQUEMA), codigo('IMPORT_HEADER_DUPLICATE'));
});

test('validación por campo: fecha, monto, entero, largo en puntos de código y NFC', () => {
  const csv = [
    'sku,nombre,precio,existencias,vence',
    'RS-1,Taza,"1.000,00",1,3014-01-01',   // fecha plausible: fuera de rango
    'RS-2,Taza,"1.000,00",1,2026-02-30',   // fecha que no existe
    'RS-3,Taza,"1,005",1,',                // más decimales que la moneda
    'RS-4,Taza,12.5,1,',                   // punto decimal no es el formato declarado
    'RS-5,Taza,"1.000,00",-2,',            // bajo el mínimo
    'RS-6,,"1.000,00",1,',                 // requerido vacío
    'RS-7,Taza,"1.000,00"',                // faltan campos
    `🐸🐸🐸🐸🐸🐸🐸🐸🐸🐸🐸🐸,Cafe\u0301,"0,50",,`, // 12 emojis: 12 puntos de código, 24 unidades
  ].join('\n');
  const v = validarFilas(analizarCsv(csv), ESQUEMA);
  assert.deepEqual(v.errores.map(e => [e.linea, e.campo]),
    [[2, 'vence'], [3, 'vence'], [4, 'precio'], [5, 'precio'], [6, 'existencias'], [7, 'nombre'], [8, '*']]);
  assert.ok(v.errores.every(e => e.code === 'IMPORT_FIELD_INVALID'));
  assert.equal(v.validas.length, 1);
  assert.equal(v.validas[0].linea, 9);
  assert.equal(v.validas[0].datos.nombre, 'Café');
  assert.equal(v.validas[0].datos.nombre.length, 4); // compuesto a NFC
  assert.equal(v.validas[0].datos.precio, 50);
});

test('caso adverso: fecha inválida en la línea 7 en todo-o-nada no escribe nada', () => {
  const filas = ['sku,nombre,precio,existencias,vence'];
  for (let i = 1; i <= 5; i++) filas.push(`RS-${i},Postal ${i},"500,00",10,2027-01-0${i}`);
  filas.push('RS-6,Postal 6,"500,00",10,2027-13-01');
  const v = validarFilas(analizarCsv(filas.join('\n')), ESQUEMA);
  const almacen = crearAlmacen();
  assert.throws(() => importar(v, { modo: 'todo-o-nada', claveLote: 'postales-1', almacen }),
    e => e.code === 'IMPORT_BATCH_REJECTED' && e.errores.length === 1 && e.errores[0].linea === 7 && e.errores[0].campo === 'vence');
  assert.equal(almacen.registros().length, 0);
  assert.equal(almacen.lote('postales-1'), undefined);
  const parcial = importar(v, { modo: 'parcial', claveLote: 'postales-1', almacen });
  assert.equal(parcial.escritas, 5);
  assert.equal(parcial.rechazadas[0].linea, 7);
  assert.equal(almacen.registros().length, 5);
});

test('reimportar la misma claveLote no duplica; otro contenido con la misma clave es conflicto', () => {
  const almacen = crearAlmacen();
  const v = validarFilas(analizarCsv(CATALOGO), ESQUEMA);
  const primero = importar(v, { modo: 'parcial', claveLote: 'cat-1', almacen });
  const segundo = importar(validarFilas(analizarCsv(CATALOGO), ESQUEMA), { modo: 'parcial', claveLote: 'cat-1', almacen });
  assert.equal(primero.repetido, false);
  assert.equal(segundo.repetido, true);
  assert.equal(segundo.huella, primero.huella);
  assert.equal(almacen.registros().length, 3);
  const otro = validarFilas(analizarCsv(CATALOGO.replace('4.500,00', '4.600,00')), ESQUEMA);
  assert.throws(() => importar(otro, { modo: 'parcial', claveLote: 'cat-1', almacen }), codigo('IMPORT_BATCH_CONFLICT'));
  assert.equal(almacen.registros().length, 3);
  assert.throws(() => importar(v, { modo: 'parcial', almacen }), codigo('IMPORT_BATCH_KEY_REQUIRED'));
  assert.throws(() => importar(v, { modo: 'a-medias', claveLote: 'x', almacen }), codigo('IMPORT_MODE_INVALID'));
});

test('exportar neutraliza fórmulas, escapa y vuelve a leerse igual', () => {
  const filas = [
    { sku: 'RS-1', nombre: '=HYPERLINK("http://ejemplo.invalid","clic")', nota: 'a,b' },
    { sku: 'RS-2', nombre: '+1+1', nota: 'línea 1\nlínea 2' },
    { sku: 'RS-3', nombre: '@SUM(A1)', nota: '-5' },
    { sku: 'RS-4', nombre: '\tTab', nota: null },
    { sku: 'RS-5', nombre: 'Taza "verde"', nota: -5 },
  ];
  const e = exportarCsv(filas, ['sku', 'nombre', 'nota']);
  assert.equal(e.filas, 5);
  assert.match(e.huella, /^[0-9a-f]{64}$/);
  const leido = analizarCsv(e.texto);
  assert.deepEqual(leido.filas.map(f => f.valores), [
    ['RS-1', `'=HYPERLINK("http://ejemplo.invalid","clic")`, 'a,b'],
    ['RS-2', "'+1+1", 'línea 1\nlínea 2'],
    ['RS-3', "'@SUM(A1)", "'-5"],
    ['RS-4', "'\tTab", ''],
    ['RS-5', 'Taza "verde"', '-5'], // un número negativo no es texto peligroso
  ]);
  assert.equal(verificarExportacion(e.texto, e.filas, e.huella), true);
});

test('caso adverso: una exportación truncada se detecta', () => {
  const filas = Array.from({ length: 4 }, (_, i) => ({ sku: `RS-${i}`, nombre: `Producto ${i}` }));
  const e = exportarCsv(filas, ['sku', 'nombre']);
  const cortado = e.texto.slice(0, e.texto.lastIndexOf('RS-3'));
  assert.throws(() => verificarExportacion(cortado, e.filas, e.huella), e2 => e2.code === 'EXPORT_TRUNCATED' && e2.recibidas === 3);
  assert.throws(() => verificarExportacion(e.texto.slice(0, -4), e.filas, e.huella), codigo('EXPORT_TRUNCATED'));
  assert.throws(() => verificarExportacion(e.texto, 5, e.huella), codigo('EXPORT_TRUNCATED'));
});
