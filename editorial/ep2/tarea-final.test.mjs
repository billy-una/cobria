// Ejecuta en una copia nueva la solución publicada de la tarea final del taller.
// Vive fuera de replication/ porque el manifiesto de réplica sellado no debe cambiar.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {workshop} from './recorrido.mjs';
import {editOnce} from '../../replication/scripts/verify-ep2-start.mjs';

const root=path.resolve(import.meta.dirname,'../..');

test('EP2 publica la solución de la tarea final con su salida exacta',()=>{
  const finish=workshop.finish.join(' ');
  for(const line of workshop.finalTask.expected.split('\n'))assert.ok(finish.includes(`«${line}»`),line);
  assert.match(finish,/OBS_QUANTITY_INVALID/);
  assert.ok(workshop.finalTask.edits.every(([file])=>['10-registro.mjs','11-prueba.test.mjs'].includes(file)));
});

test('EP2 la solución de la tarea final se ejecuta en una copia nueva',t=>{
  const temporary=fs.mkdtempSync(path.join(os.tmpdir(),'cobria-ep2-final-'));
  t.after(()=>fs.rmSync(temporary,{recursive:true,force:true}));
  const application=path.join(temporary,'ecosistema-app');
  for(const relative of ['src','data','taller-inicial','package.json'])
    fs.cpSync(path.join(root,workshop.directory,relative),path.join(application,relative),{recursive:true});
  for(const [file,from,to] of workshop.finalTask.edits){
    const target=path.join(application,'taller-inicial',file);
    fs.writeFileSync(target,editOnce(fs.readFileSync(target,'utf8'),from,to));
  }
  const registro=spawnSync(process.execPath,['taller-inicial/10-registro.mjs'],{cwd:application,encoding:'utf8',timeout:15000});
  assert.equal(registro.status,0,registro.stderr);
  assert.equal(registro.stdout.trim(),workshop.finalTask.expected);
  // Sin NODE_TEST_CONTEXT el proceso hijo escribe su propio informe en vez de reportar al padre.
  const env={...process.env};delete env.NODE_TEST_CONTEXT;
  const prueba=spawnSync(process.execPath,['--test','--test-reporter=tap','taller-inicial/11-prueba.test.mjs'],{cwd:application,encoding:'utf8',timeout:15000,env});
  assert.equal(prueba.status,0,prueba.stdout+prueba.stderr);
  assert.match(prueba.stdout,/^# pass 1$/m);assert.match(prueba.stdout,/^# fail 0$/m);
});
