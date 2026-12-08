// Comprueba el archivo extraído con Workers local; nunca despliega.
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import {spawn} from 'node:child_process';
const root=path.resolve(import.meta.dirname,'../..');
const extracted=path.resolve(process.argv[2]);
const output=path.resolve(process.argv[3]);
const plan=path.resolve(process.argv[4]);
// Uso: native_http.mjs <entrega extraída> <salida nueva> <plan> [--assets-first].
// Levanta Workers local sobre la entrega y ejecuta la auditoría HTTP de publication.py.
// --assets-first prueba el modo en que la plataforma sirve primero los archivos estáticos.
const wrangler=process.env.COBRIA_WRANGLER??path.join(root,'output/review/ep10/main-10a16014/clone-1/sitio/node_modules/wrangler/bin/wrangler.js');
const python=path.join(root,'output/tools/ep10-python/bin/python3');
await fs.access(path.join(extracted,'dist/server/index.js'));
await fs.mkdir(output,{recursive:false});
const reserve=http.createServer();await new Promise(r=>reserve.listen(0,'127.0.0.1',r));const port=reserve.address().port;await new Promise(r=>reserve.close(r));
const base=`http://127.0.0.1:${port}`;let child;const logs=[];
let workerConfig=path.join(extracted,'dist/server/wrangler.json');
if(process.argv.includes('--assets-first')){
 const config=JSON.parse(await fs.readFile(workerConfig,'utf8'));
 config.main=path.join(extracted,'dist/server/index.js');
 config.assets={...config.assets,directory:path.join(extracted,'dist/client'),run_worker_first:false,html_handling:'auto-trailing-slash'};
 workerConfig=path.join(output,'assets-first.wrangler.json');
 await fs.writeFile(workerConfig,JSON.stringify(config,null,2));
}
try {
 child=spawn(process.execPath,[wrangler,'dev','--local','--config',workerConfig,'--port',String(port),'--ip','127.0.0.1','--persist-to',path.join(output,'worker-state')],{cwd:extracted,env:{...process.env,WRANGLER_SEND_METRICS:'false',WRANGLER_LOG_PATH:path.join(output,'wrangler.log')},stdio:['ignore','pipe','pipe']});
 child.stdout.on('data',d=>logs.push(d.toString()));child.stderr.on('data',d=>logs.push(d.toString()));
 let ready=false;
 for(let i=0;i<150;i++){
  if(child.exitCode!==null)throw Error('Workers local terminó: '+logs.join('').slice(-4000));
  try{const response=await fetch(base+'/mapa',{signal:AbortSignal.timeout(1000)});if(response.status===200){await response.arrayBuffer();ready=true;break;}}catch{}
  await new Promise(r=>setTimeout(r,200));
 }
 if(!ready)throw Error('Workers local no respondió: '+logs.join('').slice(-4000));
 await new Promise((resolve,reject)=>{
  const proc=spawn(python,['editorial/ep12/publication.py','auditar','--plan',plan,'--base-url',base,'--local-test','--output',path.join(output,'HTTP-NATIVO.json')],{cwd:root,stdio:'inherit'});
  proc.on('error',reject);proc.on('exit',code=>code===0?resolve():reject(Error('Contraste HTTP falló: '+code)));
 });
}finally{
 if(child&&child.exitCode===null){child.kill('SIGTERM');await Promise.race([new Promise(r=>child.once('exit',r)),new Promise(r=>setTimeout(r,3000))]);if(child.exitCode===null)child.kill('SIGKILL');}
 await fs.writeFile(path.join(output,'servidor.log'),logs.join(''));
}
