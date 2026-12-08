/**
 * Descarga las tipografías del libro y del sitio desde el repositorio público de
 * Google Fonts, fijado en una revisión exacta, y registra su huella.
 * Comprueba que cada .ttf empiece con la firma TrueType y que cada licencia sea la
 * SIL Open Font License. Escribe las fuentes en libro-cobria/fonts y
 * sitio/public/fonts, y el registro en editorial/fonts.json.
 * Requiere red; solo se ejecuta al cambiar de tipografía.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
const root=path.resolve(import.meta.dirname,'..');
// Commit fijo del repositorio de fuentes: la misma revisión produce los mismos bytes.
const revision='47d54ca1ebb14fd864695f1d39dc734f39017c33';
// [ruta en el repositorio de fuentes, nombre local].
const assets=[['inter/Inter[opsz,wght].ttf','Inter-variable.ttf'],['inter/OFL.txt','Inter-OFL.txt'],
  ['robotomono/RobotoMono[wght].ttf','RobotoMono-variable.ttf'],['robotomono/OFL.txt','RobotoMono-OFL.txt'],
  // Tipografías de la web (propuesta «Bosque», 6-12-2026): títulos y texto del sitio.
  ['bricolagegrotesque/BricolageGrotesque[opsz,wdth,wght].ttf','BricolageGrotesque-variable.ttf'],['bricolagegrotesque/OFL.txt','BricolageGrotesque-OFL.txt'],
  ['manrope/Manrope[wght].ttf','Manrope-variable.ttf'],['manrope/OFL.txt','Manrope-OFL.txt']];
const records=[];
for(const [source,name] of assets){
  const url=`https://raw.githubusercontent.com/google/fonts/${revision}/ofl/${source}`;
  const response=await fetch(url,{signal:AbortSignal.timeout(30000)});
  if(!response.ok)throw Error(`Fuente no disponible ${response.status}: ${source}`);
  const bytes=Buffer.from(await response.arrayBuffer());
  // 0x00010000 son los cuatro primeros bytes de todo archivo TrueType.
  if(name.endsWith('.ttf')&&bytes.readUInt32BE(0)!==0x00010000)throw Error('TTF_INVALID');
  if(name.endsWith('.txt')&&!bytes.toString().includes('SIL OPEN FONT LICENSE'))throw Error('LICENSE_INVALID');
  for(const target of ['libro-cobria/fonts','sitio/public/fonts']){
    const directory=path.join(root,target);await fs.mkdir(directory,{recursive:true});await fs.writeFile(path.join(directory,name),bytes);
  }
  records.push({file:name,source:url,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});
}
await fs.writeFile(path.join(root,'editorial/fonts.json'),JSON.stringify({revision,license:'OFL-1.1',files:records},null,2)+'\n');
console.log('Fuentes locales y licencias sincronizadas desde revisión fijada.');
