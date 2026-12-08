// Ensambla un artefacto congelado: no recompila fuentes ni optimiza documentos.
import {readFile, readdir, lstat, cp, rm} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
const root=import.meta.dirname;
const plan=JSON.parse(await readFile(path.join(root,'PLAN-NATIVO.json'),'utf8'));
const sha=data=>createHash('sha256').update(data).digest('hex');
/** Lista recursiva ordenada con tamaño y huella de cada archivo. Rechaza enlaces
 *  simbólicos y archivos especiales. */
async function inventory(directory,prefix='') {
 const rows=[];
 for(const name of (await readdir(directory)).sort()) {
  const file=path.join(directory,name),relative=prefix+name,info=await lstat(file);
  if(info.isSymbolicLink()||(!info.isFile()&&!info.isDirectory()))throw Error('Archivo especial rechazado: '+relative);
  if(info.isDirectory())rows.push(...await inventory(file,relative+'/'));
  else {const data=await readFile(file);rows.push({path:relative,bytes:data.length,sha256:sha(data)});}
 }
 return rows.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
}
// El paquete debe ser idéntico al inventario congelado del plan; luego se copia a dist/
// y se vuelve a inventariar para confirmar que la copia está completa.
const source=path.join(root,'publication-bundle');
const actual=await inventory(source);
if(JSON.stringify(actual)!==JSON.stringify(plan.assetInventory))throw Error('El paquete difiere del inventario congelado');
const sourceHosting=await readFile(path.join(root,'.openai/hosting.json'));
const bundledHosting=await readFile(path.join(source,'.openai/hosting.json'));
if(!sourceHosting.equals(bundledHosting))throw Error('Configuración de alojamiento inconsistente');
await rm(path.join(root,'dist'),{recursive:true,force:true});
await cp(source,path.join(root,'dist'),{recursive:true});
if(JSON.stringify(await inventory(path.join(root,'dist')))!==JSON.stringify(actual))throw Error('Copia incompleta');
console.log(`Entrega autónoma verificada: ${actual.length} archivos, seis PDF y lectores incluidos.`);
