// Prueba. Enmienda 01 de PC2: admite solo los cambios aprobados y conserva el registro original.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';

const root=fileURLToPath(new URL('../../',import.meta.url));
const lock='replication/protocol/pc2-freeze-v1.json',amendmentPath='replication/protocol/pc2-enmienda-01.json';
const load=async file=>JSON.parse(await fs.readFile(path.join(root,file),'utf8'));

/** Copia el protocolo a una carpeta temporal, aplica un cambio y ejecuta el comprobador. */
async function check(change=async()=>{}){
  const directory=await fs.mkdtemp(path.join(os.tmpdir(),'cobria-pc2-enmienda-'));
  try{
    for(const relative of [...Object.keys((await load(lock)).files),lock,amendmentPath]){
      const target=path.join(directory,relative);await fs.mkdir(path.dirname(target),{recursive:true});await fs.copyFile(path.join(root,relative),target);
    }
    await change(directory);
    return spawnSync(process.execPath,[path.join(directory,'replication/scripts/freeze-pc2.mjs'),'--check'],{cwd:directory,encoding:'utf8'});
  }finally{await fs.rm(directory,{recursive:true,force:true});}
}
const edit=(directory,file,fn)=>fs.readFile(path.join(directory,file),'utf8').then(text=>fs.writeFile(path.join(directory,file),fn(text)));
const amend=fn=>directory=>edit(directory,amendmentPath,text=>{const value=JSON.parse(text);fn(value);return JSON.stringify(value);});

test('PC2 enmienda 01 parte de las huellas congeladas y se identifica en la comprobación',async()=>{
  const [record,amendment]=[await load(lock),await load(amendmentPath)];
  for(const [file,change] of Object.entries(amendment.files))assert.equal(change.originalSha256,record.files[file],file);
  assert.equal(amendment.pc3ExecutedBeforeAmendment,false);
  const result=await check();assert.equal(result.status,0,result.stderr);
  assert.equal(JSON.parse(result.stdout).amendment,'COBRIA-PC2-enmienda-01');
});

test('PC2 enmienda 01 no abre la puerta a otros cambios',async()=>{
  for(const file of ['replication/package-lock.json','replication/protocol/pc2-contracts-v1.json','replication/src/pc2/contracts.mjs']){
    const result=await check(directory=>edit(directory,file,text=>text+'\n'));
    assert.notEqual(result.status,0,file);assert.match(result.stderr,/congelado alterado/);
  }
});

test('PC2 rechaza una enmienda ausente, de otra base o sobre el protocolo mismo',async()=>{
  const missing=await check(directory=>fs.rm(path.join(directory,amendmentPath)));
  assert.notEqual(missing.status,0);assert.match(missing.stderr,/congelado alterado/);
  const otherBase=await check(amend(value=>{value.files['replication/package-lock.json'].originalSha256='0'.repeat(64);}));
  assert.notEqual(otherBase.status,0);assert.match(otherBase.stderr,/Enmienda PC2 inválida/);
  const hash=(await load(lock)).files['replication/protocol/pc2-contracts-v1.json'];
  const contracts=await check(amend(value=>{value.files['replication/protocol/pc2-contracts-v1.json']={originalSha256:hash,amendedSha256:hash};}));
  assert.notEqual(contracts.status,0);assert.match(contracts.stderr,/Enmienda PC2 inválida/);
});
