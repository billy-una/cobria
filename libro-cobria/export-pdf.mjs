import path from 'node:path';
import http from 'node:http';
import fs from 'node:fs/promises';

let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch (error) {
  try {
    ({ chromium } = await import('/Users/billitas/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs'));
  } catch {
    throw new Error('Playwright no está instalado. Ejecute `npm ci` dentro de libro-cobria.', { cause: error });
  }
}

const root = import.meta.dirname;
const assetCache = new Map();
for (const name of await fs.readdir(path.join(root, 'assets'))) {
  if (name.endsWith('.png')) assetCache.set(`assets/${name}`, await fs.readFile(path.join(root, 'assets', name)));
}
const fallbackAssets = new Map([
  ['assets/repositorio-ambito-sin-felinos-v2.png', 'assets/familia-modelado-validacion-v1.png'],
  ['assets/linaje-ia-v1.png', 'assets/familia-analitica-ia-v1.png'],
]);
const server = http.createServer(async (request, response) => {
  try {
    const relative = decodeURIComponent(new URL(request.url, 'http://localhost').pathname).replace(/^\/+/, '') || 'index.html';
    const target = path.resolve(root, relative);
    if (!target.startsWith(`${root}${path.sep}`)) throw new Error('ruta inválida');
    const fallback = fallbackAssets.get(relative);
    const data = assetCache.get(relative) ?? (fallback ? assetCache.get(fallback) : undefined) ?? await fs.readFile(target);
    const type = target.endsWith('.png') ? 'image/png' : target.endsWith('.css') ? 'text/css' : 'text/html; charset=utf-8';
    response.writeHead(200, {'content-type': type}); response.end(data);
  } catch { response.writeHead(404); response.end('No encontrado'); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const address = server.address();

const launchOptions = { headless: true, timeout: 30000, args: ['--disable-gpu', '--disable-dev-shm-usage', '--no-first-run', '--allow-file-access-from-files'] };
const browserOverride = process.env.COBRIA_BROWSER_BIN;
const macChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
if (browserOverride) launchOptions.executablePath = browserOverride;
else {
  try { await fs.access(macChrome); launchOptions.executablePath = macChrome; } catch {}
}
const browser = await chromium.launch(launchOptions);
const outputDirectory = path.resolve(import.meta.dirname, '..', 'output', 'pdf');
await fs.mkdir(outputDirectory, { recursive: true });
for (const [source, output] of [
  ['index.html', 'COBRIA-ecosistema-manual-completo.pdf'],
  ['cuaderno.html', 'COBRIA-cuaderno-de-trabajo.pdf'],
  ['anexo-tecnico.html', 'COBRIA-anexo-tecnico.pdf'],
]) {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${address.port}/${source}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForFunction(() => document.styleSheets.length > 0, null, { timeout: 30000 });
  try { await page.waitForFunction(() => [...document.images].every(image => image.complete && image.naturalWidth), null, { timeout: 30000 }); } catch {}
  const pendingImages = await page.evaluate(() => [...document.images].filter(image => !image.complete || !image.naturalWidth).map(image => image.getAttribute('src')));
  if (pendingImages.length) throw new Error(`Ilustraciones no cargadas en ${source}: ${[...new Set(pendingImages)].join(', ')}`);
  // El papel no permite desplegar respuestas: imprimir su contenido completo.
  // No se cambia el estado interactivo de los HTML ni del sitio publicados.
  await page.evaluate(() => document.querySelectorAll('details').forEach(element => { element.open = true; }));
  await page.emulateMedia({ media: 'print' });
  await page.pdf({ path: path.join(outputDirectory, output), format: 'Letter', printBackground: true, preferCSSPageSize: true, margin: { top: '0', right: '0', bottom: '0', left: '0' } });
  await page.close();
}
await browser.close();
await new Promise(resolve => server.close(resolve));
