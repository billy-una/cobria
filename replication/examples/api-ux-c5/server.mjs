import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { crearAplicacion } from '../ecosistema-app/src/composition.mjs';
import { traducirErrorEs } from '../ecosistema-app/src/presentation/i18n/mensajes-es.mjs';
import { pagina as paginaC5 } from './pagina.mjs';
import { problemaDeConflicto, reaplicar, tablaConflictoHtml } from './conflicto.mjs';
import { CAMPOS as CAMPOS_PAGINA } from './pagina.mjs';

const archivos = {'/app.js':['app.js','text/javascript; charset=utf-8'], '/style.css':['style.css','text/css; charset=utf-8']};
const mensajes = {401:'Sesión de demostración ausente o vencida.',403:'No tiene permiso para realizar esta acción.',400:'Revise los campos y el formato de la solicitud.',404:'Ruta no disponible.',405:'Método no permitido.',413:'La solicitud supera 4096 bytes.',415:'Envíe contenido JSON.',500:'No fue posible completar la operación.'};
const campos = ['id','ambito','especie','cantidad','revision','observadaEn'];

// Cada error que corresponde a un campo se informa con ese campo, para mostrarlo a su lado
// y en el resumen (manual 15). Los errores de protocolo (JSON roto, campos ajenos) no lo llevan.
const CAMPO_DE = Object.freeze({OBS_ID_REQUIRED:'id',OBS_SCOPE_REQUIRED:'ambito',OBS_SPECIES_REQUIRED:'especie',
  OBS_QUANTITY_INVALID:'cantidad',OBS_REVISION_INVALID:'revision',OBS_DATE_INVALID:'observadaEn',
  CAT_CODE_UNKNOWN:'especie',STALE_REVISION:'revision'});
const mensajesCampo = Object.freeze({FIELD_TEXT_INVALID:'Escriba un texto de 1 a 160 caracteres.',FIELD_INTEGER_INVALID:'Escriba un número entero.'});
const detalle = codigo => mensajesCampo[codigo] ?? traducirErrorEs(codigo);
const errorCampo = (field, code) => ({field, code, detail: detalle(code)});

const TEXTOS = ['id','ambito','especie'];
/** Normaliza los textos a NFC: «colibrí» escrito con tilde combinada y con tilde precompuesta
 *  se ven iguales y deben guardarse iguales, o se duplican al agrupar. */
export function normalizarTextos(cuerpo) {
  const copia = {...cuerpo};
  for (const key of TEXTOS) if (typeof copia[key] === 'string') copia[key] = copia[key].normalize('NFC');
  return copia;
}
/** Validación de frontera, campo por campo. Devuelve la lista de errores; vacía si pasa.
 *  La longitud se mide en puntos de código, no en unidades UTF-16 (`.length` cuenta 2 por emoji). */
export function validarCampos(cuerpo) {
  const errores = [];
  for (const key of TEXTOS) {
    const texto = cuerpo[key], largo = typeof texto === 'string' ? [...texto].length : 0;
    if (typeof texto !== 'string' || !texto.trim() || largo > 160) errores.push(errorCampo(key,'FIELD_TEXT_INVALID'));
  }
  for (const key of ['cantidad','revision']) if (!Number.isSafeInteger(cuerpo[key])) errores.push(errorCampo(key,'FIELD_INTEGER_INVALID'));
  const fecha = cuerpo.observadaEn;
  const fechaValida = typeof fecha === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(fecha) && Number.isFinite(Date.parse(fecha))
    && new Date(fecha).toISOString() === (fecha.includes('.') ? fecha : fecha.replace('Z','.000Z'));
  if (!fechaValida) errores.push(errorCampo('observadaEn','OBS_DATE_INVALID'));
  return errores;
}
// Campos que una persona edita; identidad, ámbito y revisión no se fusionan (conflicto.mjs).
const EDITABLES = Object.freeze(['especie','cantidad','observadaEn']);
const entero = texto => (/^-?\d{1,15}$/.test(texto ?? '') ? Number(texto) : texto);

// Solo loopback. Las sesiones se inyectan desde el servidor, nunca desde el cuerpo.
// No es un proveedor de identidad ni una implementación de producción.
export async function abrirTaller({sesiones = new Map(), app = crearAplicacion(), puerto = 0,
  directorioPublico = new URL('./public/', import.meta.url), rutasLectura = {}, finalidad = 'aprendizaje-c5', pagina = paginaC5, mensajeGuardado = 'Observación guardada.'} = {}) {
  const sesionesLocales = new Map([...sesiones].map(([token, session]) => [token, structuredClone(session)]));
  // Versiones guardadas por este servidor, para explicar un conflicto (ENG-028, H33): con la
  // versión que la persona cargó y la actual, el 409 dice qué campos chocan y qué se puede
  // reaplicar. Vive en memoria del taller; un servidor real la leería del historial del almacén.
  const versiones = new Map();
  const claveVersion = (ambito, id, revision) => `${ambito}\u0000${id}\u0000${revision}`;
  const ultimas = new Map();
  const server = http.createServer(async (req, res) => {
    const traceId = randomUUID();
    res.setHeader('cache-control','no-store');
    res.setHeader('x-content-type-options','nosniff');
    // same-origin y no no-referrer: con no-referrer el navegador manda «Origin: null» al enviar un
    // formulario y el control de origen lo rechazaría. A otros sitios sigue sin ir el referente.
    res.setHeader('referrer-policy','same-origin');
    res.setHeader('x-frame-options','DENY');
    res.setHeader('content-security-policy', "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
    const enviar = (estado, cuerpo, tipo = 'application/json; charset=utf-8') => {
      res.writeHead(estado, {'content-type':tipo});
      res.end(typeof cuerpo === 'string' || Buffer.isBuffer(cuerpo) ? cuerpo : JSON.stringify(cuerpo));
    };
    const problema = (estado, errors = []) => enviar(estado, {type:'about:blank',title:mensajes[estado],status:estado,detail:mensajes[estado],traceId,...(errors.length ? {errors} : {})}, 'application/problem+json');
    const html = (estado, datos) => enviar(estado, pagina(datos), 'text/html; charset=utf-8');
    const sesionVigente = token => { const s = sesionesLocales.get(token); return s && Number.isFinite(s.expiraEn) && s.expiraEn > Date.now() ? s : null; };
    const leerCuerpo = async () => {
      let bytes = 0; const chunks = [];
      for await (const chunk of req) { bytes += chunk.length; if (bytes > 4096) { problema(413); req.resume(); return null; } chunks.push(chunk); }
      return Buffer.concat(chunks).toString('utf8');
    };
    // Registrar desde la API o desde el formulario: misma validación y mismo caso de uso.
    const registrar = async (entrada, clave, contexto) => {
      const cuerpo = normalizarTextos(entrada);
      const errores = validarCampos(cuerpo);
      if (errores.length) return {estado:400, cuerpo:{type:'about:blank',title:mensajes[400],status:400,detail:mensajes[400],traceId,errors:errores}, contentType:'application/problem+json'};
      const r = await app.registrarController.ejecutar({cuerpo,contexto:{...contexto,claveIdempotencia:clave}});
      if (r.estado < 300) {
        versiones.set(claveVersion(cuerpo.ambito, cuerpo.id, cuerpo.revision), structuredClone(cuerpo));
        const previa = ultimas.get(`${cuerpo.ambito}\u0000${cuerpo.id}`);
        if (!previa || previa.revision < cuerpo.revision) ultimas.set(`${cuerpo.ambito}\u0000${cuerpo.id}`, structuredClone(cuerpo));
      }
      if (r.estado === 409 && r.cuerpo?.code === 'STALE_REVISION') {
        const base = versiones.get(claveVersion(cuerpo.ambito, cuerpo.id, cuerpo.revision - 1));
        const actual = ultimas.get(`${cuerpo.ambito}\u0000${cuerpo.id}`);
        if (base && actual) {
          // Si el ámbito no está autorizado, problemaDeConflicto lanza y se responde el 409 simple.
          try { return {estado:409, cuerpo:{...problemaDeConflicto({base, mia:cuerpo, actual, campos:EDITABLES, principal:contexto}), traceId}, contentType:'application/problem+json', conflicto:{base, mia:cuerpo, actual}}; }
          catch { /* sin detalle */ }
        }
      }
      const field = r.estado >= 400 && CAMPO_DE[r.cuerpo?.code];
      if (field) r.cuerpo = {...r.cuerpo, errors:[{field, code:r.cuerpo.code, detail:r.cuerpo.detail}]};
      return r;
    };
    try {
      const origin = `http://127.0.0.1:${server.address().port}`;
      if (req.headers.host !== new URL(origin).host) return problema(403);
      if (req.headers.origin && req.headers.origin !== origin) return problema(403);
      const url = new URL(req.url, origin);
      if (url.pathname === '/' && req.method === 'GET') {
        if ([...url.searchParams.keys()].some(key => key !== 'guardada')) return problema(400);
        return html(200, {clave:randomUUID(), estado:url.searchParams.get('guardada') === '1' ? mensajeGuardado : undefined});
      }
      if (url.pathname === '/formulario') {
        // Envío sin JavaScript. La sesión llega en el cuerpo (nunca en la URL) y no se vuelve a escribir.
        if (req.method !== 'POST') { res.setHeader('allow','POST'); return problema(405); }
        if (!/^application\/x-www-form-urlencoded(?:\s*;\s*charset=utf-8)?$/i.test(req.headers['content-type'] ?? '')) return problema(415);
        const texto = await leerCuerpo(); if (texto === null) return;
        const datos = new URLSearchParams(texto);
        const permitidos = ['sesion','clave',...campos];
        if ([...datos.keys()].some(key => !permitidos.includes(key)) || [...new Set(datos.keys())].some(key => datos.getAll(key).length !== 1)) return problema(400);
        const valores = Object.fromEntries([...datos].filter(([key]) => key !== 'sesion'));
        const session = sesionVigente(datos.get('sesion'));
        if (!session) return html(401, {valores, clave:randomUUID(), estado:mensajes[401]});
        const clave = datos.get('clave');
        if (typeof clave !== 'string' || !/^[A-Za-z0-9_-]{1,100}$/.test(clave)) return html(400, {valores, clave:randomUUID(), estado:mensajes[400]});
        const cuerpo = {id:datos.get('id'),ambito:datos.get('ambito'),especie:datos.get('especie'),cantidad:entero(datos.get('cantidad')),
          revision:entero(datos.get('revision') ?? '1'),observadaEn:datos.get('observadaEn')};
        const r = await registrar(cuerpo, clave, {...session, finalidad, traceId});
        if (r.estado < 300) { res.writeHead(303, {location:'/?guardada=1'}); return res.end(); }
        if (r.conflicto) {
          // Sin JavaScript (ENG-028, H33): la tabla dice qué cambió cada quien. Si nada choca, el
          // formulario trae la propuesta combinada; si hay choque, conserva lo que la persona escribió.
          // En ambos casos apunta a la revisión actual más uno y nada se guarda hasta que reenvíe.
          const {propuesta, revisionEsperada} = reaplicar({...r.conflicto, campos:EDITABLES});
          const etiquetas = Object.fromEntries(CAMPOS_PAGINA.map(c => [c.nombre, c.etiqueta]));
          const conflicto = tablaConflictoHtml({...r.conflicto, campos:EDITABLES, etiquetas});
          const base = propuesta ? Object.fromEntries(EDITABLES.map(c => [c, String(propuesta[c])])) : {};
          return html(409, {valores:{...valores, ...base, revision:String(revisionEsperada + 1)}, errores:r.cuerpo.errors ?? [],
            clave:randomUUID(), estado:r.cuerpo.detail, conflicto});
        }
        return html(r.estado, {valores, errores:r.cuerpo.errors ?? [], clave:randomUUID(), estado:r.cuerpo.errors?.length ? 'Revise los campos marcados.' : r.cuerpo.detail});
      }
      // El módulo de conflicto es de C5 aunque otro taller traiga su propia carpeta pública.
      if (url.pathname === '/conflicto-cliente.js' && req.method === 'GET')
        return enviar(200, await readFile(new URL('./public/conflicto-cliente.js', import.meta.url)), 'text/javascript; charset=utf-8');
      if (archivos[url.pathname] && req.method === 'GET') {
        const [archivo,tipo] = archivos[url.pathname];
        return enviar(200, await readFile(new URL(archivo, directorioPublico)), tipo);
      }
      const extension = Object.hasOwn(rutasLectura, url.pathname) ? rutasLectura[url.pathname] : null;
      if (url.pathname !== '/api/observaciones' && !extension) return problema(404);
      if (extension && req.method !== 'GET') {res.setHeader('allow','GET');return problema(405);}
      if (!['GET','POST'].includes(req.method)) { res.setHeader('allow','GET, POST'); return problema(405); }
      const token = /^Bearer ([A-Za-z0-9_-]{16,128})$/.exec(req.headers.authorization ?? '')?.[1];
      const session = sesionVigente(token);
      if (!session) return problema(401);
      // La finalidad es del taller y no puede ampliarse mediante datos del cliente.
      const contexto = {...session, finalidad, traceId};
      if (extension) {
        if ([...url.searchParams.keys()].some(key => !extension.parametros.includes(key)) ||
          [...new Set(url.searchParams.keys())].some(key => url.searchParams.getAll(key).length !== 1)) return problema(400);
        const result = await extension.ejecutar(Object.fromEntries(url.searchParams), contexto);
        return enviar(result.estado, result.cuerpo, result.contentType ?? 'application/json; charset=utf-8');
      }
      let respuesta;
      if (req.method === 'GET') {
        if ([...url.searchParams.keys()].some(key => !['ambito','limite','cursor'].includes(key)) || [...new Set(url.searchParams.keys())].some(key => url.searchParams.getAll(key).length !== 1)) return problema(400);
        respuesta = await app.listarController.ejecutar({parametros:{ambito:url.searchParams.get('ambito')},consulta:Object.fromEntries(url.searchParams),contexto});
      } else {
        if (url.search) return problema(400);
        if (!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(req.headers['content-type'] ?? '')) return problema(415);
        const texto = await leerCuerpo(); if (texto === null) return;
        let cuerpo;
        try { cuerpo = JSON.parse(texto); } catch { return problema(400); }
        if (!cuerpo || Array.isArray(cuerpo) || typeof cuerpo !== 'object' || Object.keys(cuerpo).some(key => !campos.includes(key)) || !campos.every(key => Object.hasOwn(cuerpo,key))) return problema(400);
        const clave = req.headers['idempotency-key'];
        if (typeof clave !== 'string' || !/^[A-Za-z0-9_-]{1,100}$/.test(clave)) return problema(400);
        respuesta = await registrar(cuerpo, clave, contexto);
      }
      return enviar(respuesta.estado, respuesta.cuerpo, respuesta.contentType ?? 'application/json; charset=utf-8');
    } catch { if (!res.headersSent) problema(500); else res.end(); }
  });
  server.requestTimeout = 5000;
  server.headersTimeout = 5000;
  await new Promise((resolve,reject) => { server.once('error',reject); server.listen(puerto,'127.0.0.1',resolve); });
  return {url:`http://127.0.0.1:${server.address().port}`, app, cerrar:() => new Promise((resolve,reject) => { server.close(error => error ? reject(error) : resolve()); server.closeAllConnections(); })};
}
