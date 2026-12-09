// Pruebas del contrato ENG-013: bytes por ruta que el navegador descarga, importaciones
// estáticas y diferidas, fuentes de las familias en uso, contenido sin JavaScript y la
// medición registrada del sitio de COBRIA.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { extraerRecursos, importsDe, fuentesDe, medirRuta, evaluarPresupuesto, comprimido } from '../presupuesto-cliente.mjs';

const presupuesto = JSON.parse(await readFile(new URL('../presupuesto-cliente.json', import.meta.url), 'utf8'));

// Sitio mínimo en memoria: una página, dos módulos con una importación estática y una
// dinámica, una hoja de estilos con dos familias declaradas y una sola usada.
const archivos = {
  '/app/entrada.js': 'import{a}from"./comun.js";const b=()=>import("./grafico.js");',
  '/app/comun.js': 'export const a=1;'.repeat(50),
  '/app/grafico.js': 'export const g=2;'.repeat(5000),
  '/estilos.css': "@font-face{font-family:Cuerpo;src:url('/f/cuerpo.woff2')}@font-face{font-family:Sobrante;src:url('/f/sobrante.woff2')}:root{--font-base:Cuerpo}body{font-family:var(--font-base)}",
  '/f/cuerpo.woff2': 'x'.repeat(3000),
  '/f/sobrante.woff2': 'y'.repeat(3000),
};
const leerRecurso = async ruta => (ruta in archivos ? Buffer.from(archivos[ruta]) : null);
const texto = 'Patrullas registradas en la reserva sur durante la semana. '.repeat(5);
const pagina = `<html><head><link rel="stylesheet" href="/estilos.css"><link rel="modulepreload" href="/app/comun.js">
<script type="module" src="/app/entrada.js" async></script><script type="application/ld+json">{}</script></head>
<body><main><h1>Patrullas</h1><p>${texto}</p></main></body></html>`;

test('extrae scripts, precargas y estilos del HTML', () => {
  assert.deepEqual(extraerRecursos(pagina), { scripts: ['/app/entrada.js', '/app/comun.js'], estilos: ['/estilos.css'] });
  assert.deepEqual(extraerRecursos(`<link rel="preload" href="/f.css" as="style"><link rel="icon" href="/i.svg">`), { scripts: [], estilos: ['/f.css'] });
});

test('separa importaciones estáticas de las diferidas', () => {
  assert.deepEqual(importsDe(archivos['/app/entrada.js']), { estaticos: ['./comun.js'], dinamicos: ['./grafico.js'] });
  assert.deepEqual(importsDe('import"./efecto.js";export{x}from"./x.js"'), { estaticos: ['./efecto.js', './x.js'], dinamicos: [] });
});

test('cuenta solo las fuentes de familias que los estilos usan, también por variables', () => {
  const f = fuentesDe(archivos['/estilos.css']);
  assert.deepEqual(f.declaradas.map(d => d.familia), ['Cuerpo', 'Sobrante']);
  assert.ok(f.usadas.has('Cuerpo') && !f.usadas.has('Sobrante'));
});

test('mide la ruta: lo diferido no se suma y cada módulo cuenta una vez', async () => {
  const m = await medirRuta({ ruta: '/patrullas', html: pagina, leerRecurso });
  assert.equal(m.js.archivos, 2);
  assert.equal(m.js.crudo, archivos['/app/entrada.js'].length + archivos['/app/comun.js'].length);
  assert.equal(m.diferido.modulos, 1);
  assert.equal(m.fuentes.archivos, 1);
  assert.deepEqual(m.fuentes.formatos, ['woff2']);
  assert.equal(m.html.comprimido, comprimido(Buffer.from(pagina)));
  assert.ok(m.sinJs.tieneH1 && m.sinJs.caracteres > 200);
  assert.deepEqual(evaluarPresupuesto(m, presupuesto), { ok: true, hallazgos: [] });
});

test('excesos, páginas vacías sin JavaScript y recursos ausentes son hallazgos', async () => {
  const vacia = await medirRuta({ ruta: '/app', html: '<main><div id="raiz"></div></main><script src="/no-existe.js"></script>', leerRecurso });
  assert.deepEqual(evaluarPresupuesto(vacia, presupuesto).hallazgos.map(h => h.code), ['CONTENT_REQUIRES_JS', 'BUDGET_ASSET_MISSING']);
  const m = await medirRuta({ ruta: '/patrullas', html: pagina, leerRecurso });
  const estrecho = { ...presupuesto, js: { valor: 10 } };
  assert.deepEqual(evaluarPresupuesto(m, estrecho).hallazgos.map(h => h.code), ['BUDGET_JS_EXCEEDED']);
  assert.throws(() => evaluarPresupuesto(m, { html: { valor: 1 } }), { code: 'BUDGET_LIMIT_REQUIRED' });
  await assert.rejects(medirRuta({ ruta: '/', html: null, leerRecurso }), { code: 'BUDGET_INPUT_INVALID' });
});

test('la medición registrada del sitio se generó con su comando y cuadra con el presupuesto', async () => {
  const registro = JSON.parse(await readFile(new URL('../mediciones/sitio-cliente.json', import.meta.url), 'utf8'));
  assert.equal(registro.comando, 'node replication/examples/escala-c10/medir-sitio.mjs');
  assert.equal(registro.rutas, registro.detalle.length);
  for (const tipo of ['html', 'js', 'css', 'fuentes']) {
    assert.equal(registro.resumen[tipo].limite, presupuesto[tipo].valor);
    const excedidas = registro.detalle.filter(r => r[tipo] > presupuesto[tipo].valor).length;
    assert.equal(registro.hallazgosPorCodigo[`BUDGET_${tipo.toUpperCase()}_EXCEEDED`] ?? 0, excedidas, tipo);
  }
  assert.deepEqual(registro.rutasSinContenidoSinJs, []);
});
