// Prueba. PC7: las fuentes y sus licencias coinciden en libro y web.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import test from 'node:test';
const root=path.resolve(import.meta.dirname,'../..');
test('PC7 fuentes y licencias locales coinciden en libro y web',()=>{
  const manifest=JSON.parse(fs.readFileSync(path.join(root,'editorial/fonts.json')));
  assert.equal(manifest.license,'OFL-1.1');assert.equal(manifest.files.length,8);
  const derived=JSON.parse(fs.readFileSync(path.join(root,'editorial/fonts-static.json')));
  assert.equal(derived.files.length,6);
  for(const item of [...manifest.files,...derived.files])for(const directory of ['libro-cobria/fonts','sitio/public/fonts']){
    const data=fs.readFileSync(path.join(root,directory,item.file));
    assert.equal(data.length,item.bytes);assert.equal(createHash('sha256').update(data).digest('hex'),item.sha256);
  }
  assert.doesNotMatch(fs.readFileSync(path.join(root,'sitio/app/layout.tsx'),'utf8'),/next\/font\/google/);
});
test('PC7 el sitio sirve WOFF2 registrados y su hoja de fuentes no pide TTF',()=>{
  // Generados por editorial/build-web-fonts.py (presupuesto del cliente, ENG-013).
  const web=JSON.parse(fs.readFileSync(path.join(root,'editorial/fonts-web.json')));
  assert.equal(web.license,'OFL-1.1');assert.equal(web.files.length,3);
  const css=fs.readFileSync(path.join(root,'sitio/public/fonts/fonts.css'),'utf8');
  for(const item of web.files){
    const data=fs.readFileSync(path.join(root,'sitio/public/fonts',item.file));
    assert.equal(data.toString('latin1',0,4),'wOF2');
    assert.equal(data.length,item.bytes);assert.equal(createHash('sha256').update(data).digest('hex'),item.sha256);
    assert.ok(css.includes(`/fonts/${item.file}`),item.file);
  }
  assert.doesNotMatch(css,/\.ttf/);
  assert.ok(web.files.reduce((total,item)=>total+item.bytes,0)<=102400,'las fuentes web superan el presupuesto de 100 KiB');
});
