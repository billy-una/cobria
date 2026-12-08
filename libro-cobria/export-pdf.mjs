/**
 * Convierte los HTML del libro en PDF con Chromium (Playwright).
 *
 * Levanta un servidor HTTP local de solo lectura sobre esta carpeta, abre cada HTML,
 * espera tipografías e imágenes, despliega los <details> (el papel no se puede
 * desplegar) e imprime en carta con etiquetas de accesibilidad y marcadores.
 * Salida: output/pdf/ en la raíz del repositorio.
 * Opciones: --ep2, --ep3, --ep4, --ep7 y --ep9 exportan solo los documentos de esa
 * etapa; sin opción se exportan los seis. COBRIA_BROWSER_BIN permite usar otro Chromium.
 */
import path from 'node:path';
import http from 'node:http';
import fs from 'node:fs/promises';
import {chromium} from 'playwright';

const root = import.meta.dirname;
// Servidor local: sirve solo archivos dentro de esta carpeta. Una ruta que intente
// salir (por ejemplo con ../) se rechaza y responde 404.
const server = http.createServer(async (request, response) => {
  try {
    const relative = decodeURIComponent(new URL(request.url, 'http://localhost').pathname).replace(/^\/+/, '') || 'index.html';
    const target = path.resolve(root, relative);
    if (!target.startsWith(`${root}${path.sep}`)) throw new Error('ruta inválida');
    const data = await fs.readFile(target);
    const type = target.endsWith('.png') ? 'image/png' : target.endsWith('.css') ? 'text/css' : 'text/html; charset=utf-8';
    response.writeHead(200, {'content-type': type}); response.end(data);
  } catch { response.writeHead(404); response.end('No encontrado'); }
});
// Puerto 0: el sistema elige uno libre; solo escucha en la propia máquina.
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const address = server.address();

// Chromium sin ventana; sin GPU para que el resultado no dependa de la tarjeta gráfica.
const launchOptions = { headless: true, timeout: 30000, args: ['--disable-gpu', '--disable-dev-shm-usage', '--no-first-run', '--allow-file-access-from-files'] };
const browserOverride = process.env.COBRIA_BROWSER_BIN;
if (browserOverride) launchOptions.executablePath = browserOverride;
let browser;
try {
browser = await chromium.launch(launchOptions);
const outputDirectory = path.resolve(import.meta.dirname, '..', 'output', 'pdf');
await fs.mkdir(outputDirectory, { recursive: true });
// Pares [HTML de origen, PDF de salida], filtrados según la opción de etapa.
for (const [source, output] of [
  ['index.html', 'COBRIA-ecosistema-manual-completo.pdf'],
  ['cuaderno.html', 'COBRIA-cuaderno-de-trabajo.pdf'],
  ['anexo-tecnico.html', 'COBRIA-anexo-tecnico.pdf'],
  ['primeros-pasos.html', 'COBRIA-primeros-pasos.pdf'],
  ['casos-por-areas.html', 'COBRIA-casos-por-areas.pdf'],
  ['proyecto-integral.html', 'COBRIA-proyecto-integral.pdf'],
].filter(([source])=>process.argv.includes('--ep9')?['index.html','cuaderno.html','anexo-tecnico.html'].includes(source):process.argv.includes('--ep7')?source==='index.html':process.argv.includes('--ep4')?['index.html','proyecto-integral.html'].includes(source):process.argv.includes('--ep3')?['index.html','casos-por-areas.html'].includes(source):!process.argv.includes('--ep2')||['index.html','primeros-pasos.html'].includes(source))) {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${address.port}/${source}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForFunction(() => document.styleSheets.length > 0, null, { timeout: 30000 });
  await page.evaluate(()=>document.fonts.ready);
  try { await page.waitForFunction(() => [...document.images].every(image => image.complete && image.naturalWidth), null, { timeout: 30000 }); } catch {}
  // Si alguna ilustración no cargó, se detiene: un PDF con huecos no se publica.
  const pendingImages = await page.evaluate(() => [...document.images].filter(image => !image.complete || !image.naturalWidth).map(image => image.getAttribute('src')));
  if (pendingImages.length) throw new Error(`Ilustraciones no cargadas en ${source}: ${[...new Set(pendingImages)].join(', ')}`);
  // El papel no permite desplegar respuestas: imprimir su contenido completo.
  // No se cambia el estado interactivo de los HTML ni del sitio publicados.
  await page.evaluate(() => document.querySelectorAll('details').forEach(element => { element.open = true; }));
  // Estilos de impresión de theme.css y PDF etiquetado (tagged) con marcadores (outline).
  await page.emulateMedia({ media: 'print' });
  await page.pdf({ path: path.join(outputDirectory, output), format: 'Letter', tagged: true, outline: true, printBackground: true, preferCSSPageSize: true, margin: { top: '0', right: '0', bottom: '0', left: '0' } });
  await page.close();
}
// Siempre cierra el navegador y el servidor, también si algo falla.
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
