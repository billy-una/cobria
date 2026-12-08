/**
 * Parche local y verificado de Vinext 1.0.0-beta.10 (control PC8).
 *
 * Problema: el servidor de producción de Vinext no esperaba a que terminara el
 * envío de la respuesta ni cancelaba la fuente si el cliente se desconectaba, y
 * duplicaba la cabecera Cache-Control en archivos estáticos.
 * Solución: antes de cambiar nada comprueba la versión y la huella SHA-256 del
 * archivo original. Si no coinciden, se detiene en vez de parchear a ciegas.
 * El parche es idempotente: aplicado dos veces deja el mismo resultado, y con
 * --check solo verifica que ya esté instalado.
 * Lo prueba tests/stream-pc8.test.mjs.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
// Huella del archivo dist/server/prod-server.js revisado de vinext 1.0.0-beta.10.
const originalHash='fe8c1e29328f72315f5c5193e411f4c800860d46c6b14d48e5a048447cca8e2a';
const hash=s=>createHash('sha256').update(s).digest('hex');
// Fragmentos exactos de la fuente original (antes) y su reemplazo (después):
// - guard: si la conexión ya se cerró, cancela el cuerpo y no escribe;
// - before/after: espera al final del envío con cobriaPc8Pipe;
// - cacheBefore/cacheAfter y staticGuard: dejan una sola cabecera Cache-Control.
const header='async function sendWebResponse(webResponse, req, res, compress) {';
const guard='\n\tif (res.destroyed || res.writableEnded) {\n\t\tif (webResponse.body) await webResponse.body.cancel("client disconnected");\n\t\treturn;\n\t}';
const before='\t\tpipeline(nodeStream, compressor, res, () => {});\n\t} else pipeline(nodeStream, res, () => {});';
const after='\t\tawait cobriaPc8Pipe([nodeStream, compressor, res], res);\n\t} else await cobriaPc8Pipe([nodeStream, res], res);';
const cacheBefore='\t\t"Cache-Control": cacheControl,';
const cacheAfter='\t\t"cache-control": cacheControl,';
// Función que se añade al archivo: envía por pipeline y trata la desconexión del
// cliente como fin normal, no como error.
const helperV1=`// COBRIA PC8: parche local versionado para vinext 1.0.0-beta.10.
function cobriaPc8Pipe(stages, res) {
  return new Promise((resolve, reject) => {
    const done = (error) => {
      const disconnected = res.destroyed && !res.writableFinished &&
        ["ERR_STREAM_PREMATURE_CLOSE", "ERR_STREAM_UNABLE_TO_PIPE", "ECONNRESET", "ABORT_ERR"].includes(error?.code);
      if (!error || disconnected) resolve(); else reject(error);
    };
    try { pipeline(...stages, done); } catch (error) { done(error); }
  });
}
`;
const staticHeader='async function tryServeStatic(req, res, clientDir, pathname, compress, cache, extraHeaders, statusCode) {';
const staticGuard='\n\textraHeaders = cobriaPc8StaticHeaders(extraHeaders);';
const helper=helperV1+`function cobriaPc8StaticHeaders(headers) {
  if (!headers) return headers;
  const result = { ...headers };
  let cacheControl;
  for (const key of Object.keys(result)) {
    if (key.toLowerCase() === "cache-control") {
      cacheControl = result[key];
      delete result[key];
    }
  }
  if (cacheControl !== undefined) result["Cache-Control"] = cacheControl;
  return result;
}
`;
/** Devuelve la fuente parcheada. Si recibe una fuente ya parcheada, primero la
 *  restaura y comprueba que vuelve exactamente al original; luego vuelve a aplicar. */
export function patchedSource(source){
  if(source.includes(helperV1)){
    const restored=source.replace(helper,'').replace(helperV1,'').replace(header+guard,header).replace(after,before).replaceAll(cacheAfter,cacheBefore).replace(staticHeader+staticGuard,staticHeader);
    if(hash(restored)!==originalHash)throw Error('VINEXT_PATCHED_SOURCE_DIVERGED');
    source=restored;
  }
  if(hash(source)!==originalHash)throw Error('VINEXT_UPSTREAM_SOURCE_DIVERGED');
  if(!source.includes(before)||!source.includes(header))throw Error('VINEXT_PATCH_CONTEXT_MISSING');
  if(source.split(cacheBefore).length!==3)throw Error('VINEXT_STATIC_CACHE_CONTEXT_MISSING');
  if(!source.includes(staticHeader))throw Error('VINEXT_STATIC_CACHE_CONTEXT_MISSING');
  return source.replace(header,helper+header+guard).replace(before,after).replace(staticHeader,staticHeader+staticGuard);
}
// Uso como programa: localiza vinext en node_modules, exige la versión revisada,
// parchea (o verifica con --check) e imprime la huella resultante.
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const root=path.resolve(import.meta.dirname,'..'),packagePath=path.join(root,'node_modules/vinext');
  const pkg=JSON.parse(await fs.readFile(path.join(packagePath,'package.json')));
  if(pkg.version!=='1.0.0-beta.10')throw Error('VINEXT_VERSION_NOT_REVIEWED');
  const file=path.join(packagePath,'dist/server/prod-server.js'),source=await fs.readFile(file,'utf8'),patched=patchedSource(source);
  if(process.argv.includes('--check')&&source!==patched)throw Error('VINEXT_PATCH_NOT_INSTALLED');
  if(source!==patched)await fs.writeFile(file,patched);
  console.log(JSON.stringify({patch:'COBRIA-PC8-stream-v3',version:pkg.version,sha256:hash(patched),checked:true}));
}
