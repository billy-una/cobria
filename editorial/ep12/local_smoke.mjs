// Servidor de ensayo propiedad de este proceso. No despliega ni usa Actions.
// Arranca el sitio construido con `vinext start` en un puerto libre de 127.0.0.1, espera
// a que /mapa responda y ejecuta publication.py preparar + auditar contra él. Siempre
// apaga el servidor al terminar y guarda su registro junto al resultado.
// Argumentos: [carpeta del sitio] [carpeta de salida].
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import {spawn} from 'node:child_process';
const root=path.resolve(import.meta.dirname,'../..');
const site=path.resolve(process.argv[2]??path.join(root,'output/review/ep10/main-10a16014/clone-1/sitio'));
const output=path.resolve(process.argv[3]??path.join(root,'output/review/ep12/EP12-10a1601-20261102'));
const python=process.env.COBRIA_PYTHON??path.join(root,'output/tools/ep10-python/bin/python3');
await fs.access(path.join(site,'dist/server/index.js'));
const reserve=http.createServer();await new Promise(r=>reserve.listen(0,'127.0.0.1',r));const port=reserve.address().port;await new Promise(r=>reserve.close(r));
const base=`http://127.0.0.1:${port}`;let child;const logs=[];
/** Ejecuta publication.py con el Python del entorno EP10 y devuelve su salida. */
function execute(args){return new Promise((resolve,reject)=>{const process=spawn(python,args,{cwd:root,stdio:['ignore','pipe','pipe']});let output='';process.stdout.on('data',d=>output+=d);process.stderr.on('data',d=>output+=d);process.on('error',reject);process.on('exit',code=>code===0?resolve(output):reject(Error(output)));});}
try{
 child=spawn(process.execPath,['node_modules/vinext/dist/cli.js','start','--port',String(port),'--hostname','127.0.0.1'],{cwd:site,stdio:['ignore','pipe','pipe']});
 child.stdout.on('data',d=>logs.push(d.toString()));child.stderr.on('data',d=>logs.push(d.toString()));
 let ready=false;
 for(let i=0;i<100;i++){
  if(child.exitCode!==null)throw Error('El servidor local terminó.');
  try{const response=await fetch(base+'/mapa',{signal:AbortSignal.timeout(1500)});if(response.status===200){await response.arrayBuffer();ready=true;break;}}catch{}
  await new Promise(r=>setTimeout(r,100));
 }
 if(!ready)throw Error('No respondió el servidor local.');
 console.log(await execute(['editorial/ep12/publication.py','preparar','--site-root',site,'--local-base',base,'--output-dir',output]));
 console.log(await execute(['editorial/ep12/publication.py','auditar','--plan',path.join(output,'PLAN.json'),'--base-url',base,'--local-test','--output',path.join(output,'HTTP-LOCAL.json')]));
}finally{
 if(child&&child.exitCode===null){child.kill('SIGTERM');await Promise.race([new Promise(r=>child.once('exit',r)),new Promise(r=>setTimeout(r,3000))]);if(child.exitCode===null)child.kill('SIGKILL');}
 await fs.mkdir(path.dirname(output),{recursive:true});await fs.writeFile(output+'-servidor.log',logs.join(''));
}
