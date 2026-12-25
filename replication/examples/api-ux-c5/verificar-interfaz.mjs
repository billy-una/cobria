import assert from 'node:assert/strict';
import { abrirTaller } from './server.mjs';
import {loadBrowserRuntime} from '../../scripts/browser-runtime.mjs';
const {chromium}=loadBrowserRuntime();
const token = 'sesion_demo_navegador_c5_12345';
const taller = await abrirTaller({sesiones:new Map([[token,{actorId:'demo-browser',permisos:['observaciones:leer','observaciones:escribir'],ambitos:['reserva-sur'],expiraEn:Date.now()+600000}]])});
const browser = await chromium.launch({headless:true,...(process.env.COBRIA_BROWSER_BIN?{executablePath:process.env.COBRIA_BROWSER_BIN}:{})});
let checks = 0;
try {
  const page = await browser.newPage({viewport:{width:390,height:844}});
  const errores = []; page.on('pageerror', e => errores.push(e.message));
  await page.goto(taller.url);
  await page.getByLabel('Sesión DEMO temporal de la terminal').fill(token);
  await page.getByRole('button',{name:'Consultar observaciones'}).click();
  await page.getByRole('status').filter({hasText:'No hay observaciones'}).waitFor(); checks++;
  await page.getByLabel('Cantidad observada').fill('0');
  await page.getByRole('button',{name:'Guardar observación'}).click();
  assert.equal(await page.locator('#cantidad').evaluate(el => el.validity.rangeUnderflow),true); checks++;
  // Un error del servidor se muestra junto al campo, en el resumen enlazado, y el foco va al resumen.
  await page.getByLabel('Fecha y hora UTC').fill('2026-02-31T12:00:00Z');
  await page.getByLabel('Cantidad observada').fill('3');
  await page.getByRole('button',{name:'Guardar observación'}).click();
  await page.locator('#fecha-error').filter({hasText:'La fecha de observación no es válida.'}).waitFor();
  assert.equal(await page.locator('#fecha').getAttribute('aria-invalid'),'true');
  assert.equal(await page.locator('#errores').evaluate(el=>el===document.activeElement && !el.hidden),true); checks++;
  await page.getByLabel('Fecha y hora UTC').fill('2026-10-18T12:00:00Z');
  // Comprueba el estado pendiente y que no se envía otro clic mientras espera.
  await page.route('**/api/observaciones', async route => { await new Promise(resolve => setTimeout(resolve,100)); await route.continue(); });
  await page.getByRole('button',{name:'Guardar observación'}).click();
  assert.equal(await page.locator('#guardar').isDisabled(),true); checks++;
  await page.getByRole('status').filter({hasText:'Observación guardada.'}).waitFor(); checks++;
  // Conflicto de edición con JavaScript: otra persona guarda la revisión 2 mientras esta edita.
  const guardar = page.getByRole('button',{name:'Guardar observación'});
  const otra = (revision, cantidad) => fetch(`${taller.url}/api/observaciones`,{method:'POST',headers:{authorization:`Bearer ${token}`,'content-type':'application/json','idempotency-key':`otra-${revision}`},
    body:JSON.stringify({id:'obs-c5-01',ambito:'reserva-sur',especie:'colibri',cantidad,revision,observadaEn:'2026-10-18T12:00:00Z'})});
  assert.equal((await otra(2,4)).status,201);
  await page.getByLabel('Revisión que guarda').fill('2');
  await page.getByLabel('Cantidad observada').fill('9');
  await page.getByLabel('Especie').fill('<img src=x>');
  await guardar.click();
  const tabla = page.getByRole('table',{name:/la revisión actual es 2/}); await tabla.waitFor();
  assert.deepEqual(await tabla.locator('tr.choque > *').allTextContents(),['Cantidad observada','3','9','4','Choque']);
  assert.equal(await tabla.locator('img').count(),0); checks++;
  assert.equal(await page.locator('#conflicto').evaluate(el=>el===document.activeElement),true);
  assert.equal(await page.locator('#cantidad').getAttribute('aria-invalid'),'true');
  assert.deepEqual([await page.locator('#cantidad').inputValue(),await page.locator('#revision').inputValue()],['9','3']); checks++;
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true); checks++;
  if (process.env.COBRIA_C5_CONFLICTO) {
    await page.getByLabel('Sesión DEMO temporal de la terminal').fill('');
    await page.screenshot({path:process.env.COBRIA_C5_CONFLICTO,fullPage:true});
    await page.getByLabel('Sesión DEMO temporal de la terminal').fill(token);
  }
  // Sin choque: el formulario trae la propuesta y solo se guarda al reenviar; luego la tabla se oculta.
  await page.getByLabel('Revisión que guarda').fill('2');
  await page.getByLabel('Cantidad observada').fill('3');
  await page.getByLabel('Especie').fill('tucan');
  await guardar.click();
  await page.getByRole('status').filter({hasText:'no chocan'}).waitFor();
  assert.deepEqual([await page.locator('#especie').inputValue(),await page.locator('#cantidad').inputValue(),await page.locator('#revision').inputValue()],['tucan','4','3']);
  await guardar.click();
  await page.getByRole('status').filter({hasText:'Observación guardada.'}).waitFor();
  assert.equal(await page.locator('#conflicto').isHidden(),true); checks++;
  await page.getByLabel('Ámbito autorizado').fill('reserva-norte');
  await page.getByRole('button',{name:'Consultar observaciones'}).click();
  await page.getByRole('status').filter({hasText:'No tiene permiso'}).waitFor();
  assert.equal(await page.locator('#estado').evaluate(el=>el===document.activeElement),true); checks++;
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true); checks++;
  await page.getByLabel('Sesión DEMO temporal de la terminal').focus();
  await page.keyboard.press('Tab'); assert.equal(await page.locator('#id').evaluate(el=>el===document.activeElement),true); checks++;
  assert.deepEqual(await page.evaluate(()=>({cookies:document.cookie,local:localStorage.length,session:sessionStorage.length})),{cookies:'',local:0,session:0}); checks++;
  await page.getByLabel('Sesión DEMO temporal de la terminal').fill('');
  await page.getByLabel('Ámbito autorizado').fill('reserva-sur');
  // La captura nunca conserva el token.
  if (process.env.COBRIA_C5_SCREENSHOT) await page.screenshot({path:process.env.COBRIA_C5_SCREENSHOT,fullPage:true});
  assert.deepEqual(errores,[]); checks++;
  // Sin JavaScript: el botón de consulta no aparece y registrar sigue funcionando.
  const sinJs = await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});
  const plana = await sinJs.newPage();
  await plana.goto(taller.url);
  assert.equal(await plana.getByRole('button',{name:'Consultar observaciones'}).count(),0);
  await plana.getByLabel('Sesión DEMO temporal de la terminal').fill(token);
  await plana.getByLabel('Identificador').fill('obs-c5-sin-js');
  await plana.getByLabel('Cantidad observada').fill('5');
  await plana.getByRole('button',{name:'Guardar observación'}).click();
  await plana.getByRole('status').filter({hasText:'Observación guardada.'}).waitFor();
  assert.equal(new URL(plana.url()).search,'?guardada=1'); checks++;
  await sinJs.close();
  console.log(JSON.stringify({kind:'revision-automatizada-local-no-certificacion',checksPassed:checks,viewport:{width:390,height:844},manualAssistiveTechnologyReview:false,published:false},null,2));
} finally {await browser.close();await taller.cerrar();}
