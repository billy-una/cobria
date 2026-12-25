import test from 'node:test';
import assert from 'node:assert/strict';
import { request } from 'node:http';
import { abrirTaller } from '../server.mjs';
import { crearAplicacion } from '../../ecosistema-app/src/composition.mjs';

const token = 'sesion_demo_c5_abcdefghijkl';
const entrada = {id:'obs-c5',ambito:'reserva-sur',especie:'colibri',cantidad:3,revision:1,observadaEn:'2026-10-18T12:00:00Z'};
const principal = {actorId:'lector-demo',permisos:['observaciones:leer','observaciones:escribir'],ambitos:['reserva-sur'],expiraEn:Date.now()+60000};
async function abrir(t, session = principal, app) {
  const taller = await abrirTaller({sesiones:new Map([[token, session]]),app});
  t.after(() => taller.cerrar());
  const post = (body = entrada, headers = {}) => fetch(`${taller.url}/api/observaciones`, {method:'POST',headers:{authorization:`Bearer ${token}`,'content-type':'application/json','idempotency-key':'operacion-c5',...headers},body:typeof body === 'string' ? body : JSON.stringify(body)});
  const get = (query = 'ambito=reserva-sur', headers = {}) => fetch(`${taller.url}/api/observaciones?${query}`,{headers:{authorization:`Bearer ${token}`,...headers}});
  return {...taller,post,get};
}
test('HTTP registra, repite y consulta dentro del ámbito autorizado', async t => {
  const s = await abrir(t);
  assert.equal((await s.post()).status,201);
  assert.equal((await s.post()).status,201);
  const response = await s.get();
  assert.equal(response.status,200);
  const data = await response.json();
  assert.equal(data.datos.length,1); assert.equal(data.datos[0].cantidad,3);
});
test('HTTP rechaza una sesión ausente, desconocida o vencida', async t => {
  const s = await abrir(t,{...principal,expiraEn:0});
  for (const authorization of ['', 'Bearer sesion_inexistente_12345',`Bearer ${token}`]) assert.equal((await s.get(undefined,{authorization})).status,401);
});
test('HTTP deniega escritura al lector aunque llame directamente sin formulario', async t => {
  const s = await abrir(t,{...principal,permisos:['observaciones:leer']});
  assert.equal((await s.post()).status,403);
  assert.equal((await s.get()).status,200);
  assert.equal((await s.app.repositorio.listar('reserva-sur')).length,0);
});
test('HTTP rechaza ámbito ajeno antes de cualquier acceso al repositorio', async t => {
  let accesos = 0;
  const repositorio = Object.fromEntries(['guardar','listar','buscarOperacion','registrarOperacion'].map(name => [name,async()=>{accesos++; throw new Error('Acceso inesperado');}]));
  const s = await abrir(t,principal,crearAplicacion({repositorio}));
  assert.equal((await s.post({...entrada,ambito:'reserva-norte'})).status,403);
  assert.equal((await s.get('ambito=reserva-norte')).status,403);
  assert.equal(accesos,0);
});
test('HTTP no admite permisos, actor ni finalidad suministrados por el cliente', async t => {
  const s = await abrir(t);
  for (const extra of [{permisos:['admin']},{actorId:'otro'},{finalidad:'otra'},{__extra:true}]) assert.equal((await s.post({...entrada,...extra})).status,400);
  assert.equal((await s.app.repositorio.listar('reserva-sur')).length,0);
});
test('HTTP valida tipos, JSON y reglas del dominio sin persistir entradas inválidas', async t => {
  const s = await abrir(t);
  for (const body of ['{', 'null', '[]', {...entrada,id:7}, {...entrada,cantidad:0}, {...entrada,observadaEn:'fecha-invalida'}, {...entrada,observadaEn:'2026-02-31T12:00:00Z'}, {...entrada,observadaEn:'10/18/2026'}]) assert.equal((await s.post(body)).status,400);
  assert.equal((await s.app.repositorio.listar('reserva-sur')).length,0);
});
test('HTTP rechaza conflicto de idempotencia sin sobreescribir', async t => {
  const s = await abrir(t);
  await s.post();
  const r = await s.post({...entrada,cantidad:4});
  assert.equal(r.status,409); assert.equal((await r.json()).code,'IDEMPOTENCY_CONFLICT');
  assert.equal((await s.app.repositorio.listar('reserva-sur'))[0].cantidad,3);
});
test('HTTP exige JSON, clave y tamaño acotado', async t => {
  const s = await abrir(t);
  assert.equal((await s.post(entrada,{'content-type':'text/plain'})).status,415);
  assert.equal((await s.post(entrada,{'idempotency-key':''})).status,400);
  assert.equal((await s.post(' '.repeat(4100))).status,413);
});
test('HTTP rechaza consultas ambiguas, límites inválidos y métodos ajenos', async t => {
  const s = await abrir(t);
  for (const query of ['ambito=reserva-sur&ambito=reserva-norte','ambito=reserva-sur&permisos=admin','ambito=reserva-sur&limite=101','ambito=reserva-sur&cursor=malo']) assert.equal((await s.get(query)).status,400);
  const r = await fetch(`${s.url}/api/observaciones`,{method:'DELETE'});
  assert.equal(r.status,405); assert.equal(r.headers.get('allow'),'GET, POST');
});
test('HTTP restringe origen y host sin abrir CORS', async t => {
  const s = await abrir(t);
  for (const headers of [{origin:'https://ajeno.invalid'}]) {
    const r = await s.post(entrada,headers); assert.equal(r.status,403); assert.equal(r.headers.get('access-control-allow-origin'),null);
  }
  const status = await new Promise((resolve,reject) => {
    const req = request(s.url, {headers:{host:'ajeno.invalid'}}, res => {res.resume();resolve(res.statusCode);});
    req.on('error',reject); req.end();
  });
  assert.equal(status,403);
});
test('HTTP no filtra errores internos ni almacena documentos y tokens en auditoría', async t => {
  const s = await abrir(t);
  await s.post();
  const eventos = JSON.stringify(s.app.auditoria.listar());
  for (const secreto of [token,'operacion-c5','colibri','observadaEn']) assert.ok(!eventos.includes(secreto));
  assert.match(eventos,/aprendizaje-c5/);
  const rota = await abrir(t,principal,{listarController:{ejecutar:()=>{throw new Error('secreto-interno');}}});
  const r = await rota.get(); assert.equal(r.status,500); assert.ok(!(await r.text()).includes('secreto-interno'));
});
test('HTTP publica formulario etiquetado y cabeceras restrictivas', async t => {
  const s = await abrir(t);
  const r = await fetch(s.url); const html = await r.text();
  assert.equal(r.status,200); assert.equal(r.headers.get('cache-control'),'no-store');
  assert.match(r.headers.get('content-security-policy'),/frame-ancestors 'none'/);
  assert.match(html,/role="status"/); assert.match(html,/type="password"/);
  for (const id of ['sesion','id','ambito','especie','cantidad','fecha']) assert.ok(html.includes(`for="${id}"`));
});

// Mejora progresiva y errores por campo (ola 0 del plan de ampliación desde la biblioteca).
const formulario = (s, campos, headers = {}) => fetch(`${s.url}/formulario`, {method:'POST',redirect:'manual',
  headers:{'content-type':'application/x-www-form-urlencoded',...headers},body:new URLSearchParams(campos).toString()});
const valido = {sesion:token,clave:'form-c5-1',id:'obs-form',ambito:'reserva-sur',especie:'colibri',cantidad:'3',observadaEn:'2026-10-18T12:00:00Z'};
test('la página se arma en el servidor y su formulario se envía sin JavaScript', async t => {
  const s = await abrir(t);
  const html = await (await fetch(s.url)).text();
  assert.match(html,/<form id="registro" action="\/formulario" method="post"/);
  for (const name of ['sesion','clave','id','ambito','especie','cantidad','observadaEn']) assert.match(html,new RegExp(`name="${name}"`));
  assert.match(html,/id="listar" type="button" hidden/);
  const r = await formulario(s, valido);
  assert.equal(r.status,303); assert.equal(r.headers.get('location'),'/?guardada=1');
  assert.equal((await s.app.repositorio.listar('reserva-sur')).length,1);
  assert.match(await (await fetch(`${s.url}/?guardada=1`)).text(),/Observación guardada\./);
  // Reenviar la misma página (doble clic) no duplica: la clave oculta es la misma.
  assert.equal((await formulario(s, valido)).status,303);
  assert.equal((await s.app.repositorio.listar('reserva-sur')).length,1);
});
test('sin JavaScript, un error vuelve con el campo marcado, lo escrito y sin la sesión', async t => {
  const s = await abrir(t);
  const r = await formulario(s, {...valido,cantidad:'0',id:'<b>obs</b>'});
  assert.equal(r.status,400);
  const html = await r.text();
  assert.match(html,/<title>Error: /);
  assert.match(html,/id="cantidad" name="cantidad"[^>]*aria-describedby="cantidad-error" aria-invalid="true"/);
  assert.match(html,/<a href="#cantidad">Cantidad observada: La cantidad debe ser positiva\.<\/a>/);
  assert.match(html,/value="&lt;b&gt;obs&lt;\/b&gt;"/);
  assert.doesNotMatch(html,new RegExp(token));
  assert.equal((await s.app.repositorio.listar('reserva-sur')).length,0);
  const sinSesion = await formulario(s, {...valido,sesion:''});
  assert.equal(sinSesion.status,401); assert.match(await sinSesion.text(),/Sesión de demostración ausente o vencida/);
  assert.equal((await formulario(s, valido, {'content-type':'text/plain'})).status,415);
  assert.equal((await formulario(s, {...valido,permisos:'admin'})).status,400);
});
test('la API dice qué campo falla, en la frontera y en el dominio', async t => {
  const s = await abrir(t);
  const frontera = await (await s.post({...entrada,cantidad:'tres',observadaEn:'2026-02-31T12:00:00Z'})).json();
  assert.deepEqual(frontera.errors.map(e => [e.field,e.code]),[['cantidad','FIELD_INTEGER_INVALID'],['observadaEn','OBS_DATE_INVALID']]);
  const dominio = await s.post({...entrada,cantidad:0});
  assert.equal(dominio.status,400);
  assert.deepEqual((await dominio.json()).errors,[{field:'cantidad',code:'OBS_QUANTITY_INVALID',detail:'La cantidad debe ser positiva.'}]);
  assert.equal((await (await s.post('{')).json()).errors,undefined);
});

test('C5 mide el texto en puntos de código, rechaza vacíos y normaliza a NFC', async () => {
  const { validarCampos, normalizarTextos } = await import('../server.mjs');
  const base = {id:'obs-1',ambito:'reserva-sur',especie:'colibri',cantidad:1,revision:1,observadaEn:'2026-10-18T12:00:00Z'};
  // 160 emojis: .length diría 320, pero son 160 caracteres.
  assert.deepEqual(validarCampos({...base, id:'🐦'.repeat(160)}), []);
  assert.equal(validarCampos({...base, id:'🐦'.repeat(161)})[0].field, 'id');
  assert.equal(validarCampos({...base, especie:'   '})[0].code, 'FIELD_TEXT_INVALID');
  const combinada = 'colibri\u0301', precompuesta = 'colibr\u00ed'.replace('í','i\u0301').normalize('NFC');
  assert.equal(normalizarTextos({...base, especie: combinada}).especie, combinada.normalize('NFC'));
  assert.equal(normalizarTextos({...base, especie: combinada}).especie, precompuesta.normalize('NFC'));
});
test('HTTP: el 409 de edición dice qué campo choca y propone reaplicar (ENG-028)', async t => {
  const s = await abrir(t);
  assert.equal((await s.post(entrada,{'idempotency-key':'k-r1'})).status,201);
  // Otra persona guarda la revisión 2 cambiando la cantidad.
  assert.equal((await s.post({...entrada,revision:2,cantidad:4},{'idempotency-key':'k-otra'})).status,201);
  // Quien cargó la revisión 1 cambia la cantidad a 9 y la especie: choca la cantidad.
  const r = await s.post({...entrada,revision:2,cantidad:9,especie:'tangara'},{'idempotency-key':'k-mia'});
  assert.equal(r.status,409);
  const p = await r.json();
  assert.equal(p.code,'STALE_REVISION'); assert.equal(p.revisionActual,2);
  assert.deepEqual(p.errors.map(e => e.field),['cantidad']);
  assert.match(p.errors[0].detail,/«3».*«9».*«4»/);
  // La comparación viaja como datos para que el cliente con JavaScript dibuje la tabla.
  assert.deepEqual(p.comparacion.campos.map(c => [c.field,c.estado]),[['especie','solo-mio'],['cantidad','choque'],['observadaEn','igual']]);
  assert.deepEqual([p.comparacion.revisionCargada,p.comparacion.revisionActual,p.propuesta],[1,2,null]);
  // Sin choque: solo cambia la especie; el 409 lo dice y no guarda nada por su cuenta.
  const q = await (await s.post({...entrada,revision:2,especie:'tangara'},{'idempotency-key':'k-mia-2'})).json();
  assert.deepEqual(q.errors,[]); assert.match(q.detail,/no chocan/);
  assert.deepEqual(q.propuesta,{especie:'tangara',cantidad:4,observadaEn:entrada.observadaEn});
  assert.equal((await s.app.repositorio.listar('reserva-sur'))[0].cantidad,4);
});
test('sin JavaScript, un conflicto de edición muestra la tabla y deja decidir (ENG-028)', async t => {
  const s = await abrir(t);
  const v = {...valido, id:'obs-conflicto'};
  assert.equal((await formulario(s, {...v, clave:'f-r1'})).status, 303);
  // Otra persona guarda la revisión 2 con cantidad 4.
  assert.equal((await formulario(s, {...v, clave:'f-otra', revision:'2', cantidad:'4'})).status, 303);
  // Quien cargó la revisión 1 envía la 2 con cantidad 9 y otra especie: choca la cantidad.
  const r = await formulario(s, {...v, clave:'f-mia', revision:'2', cantidad:'9', especie:'<tangara>'});
  assert.equal(r.status, 409);
  const html = await r.text();
  assert.match(html, /<title>Error: /);
  assert.match(html, /<section id="conflicto" aria-labelledby="conflicto-titulo"/);
  assert.match(html, /<caption>Cambios desde que cargó la revisión 1; la revisión actual es 2<\/caption>/);
  assert.match(html, /<tr class="choque"><th scope="row">Cantidad observada<\/th><td>3<\/td><td>9<\/td><td>4<\/td><td><strong>Choque<\/strong><\/td><\/tr>/);
  assert.match(html, /<th scope="row">Especie<\/th><td>colibri<\/td><td>&lt;tangara&gt;<\/td><td>colibri<\/td><td>Solo usted<\/td>/);
  assert.match(html, /id="cantidad" name="cantidad"[^>]*aria-invalid="true"/);
  assert.match(html, /id="revision" name="revision"[^>]*value="3"/);
  assert.doesNotMatch(html, new RegExp(token));
  assert.equal((await s.app.repositorio.listar('reserva-sur')).find(o => o.id === 'obs-conflicto').cantidad, 4);
  // Sin choque: el formulario trae la propuesta combinada y nada se guarda hasta reenviar.
  const q = await (await formulario(s, {...v, clave:'f-mia-2', revision:'2', especie:'tangara'})).text();
  assert.match(q, /no chocan/);
  assert.match(q, /id="especie" name="especie"[^>]*value="tangara"/);
  assert.match(q, /id="cantidad" name="cantidad"[^>]*value="4"/);
  assert.equal((await s.app.repositorio.listar('reserva-sur')).find(o => o.id === 'obs-conflicto').especie, 'colibri');
  // Confirmar la propuesta guarda la revisión 3 con ambos cambios.
  assert.equal((await formulario(s, {...v, clave:'f-confirma', revision:'3', especie:'tangara', cantidad:'4'})).status, 303);
  const guardada = (await s.app.repositorio.listar('reserva-sur')).find(o => o.id === 'obs-conflicto');
  assert.deepEqual([guardada.revision, guardada.especie, guardada.cantidad], [3, 'tangara', 4]);
});
