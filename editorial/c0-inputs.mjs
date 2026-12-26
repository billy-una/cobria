/**
 * Lectura de la línea base de la auditoría C0.
 *
 * C0 compara el estado actual con un commit de referencia (baselineCommit). Si ese
 * commit existe en Git, los archivos se leen de él; si no (por ejemplo, en un clon
 * sin historial), se usan las copias congeladas de editorial/c0/frozen-inputs.json,
 * cuya huella se comprueba antes de usarlas. Los textos que PC-9 redactó llevan su huella
 * original y la redactada en editorial/c0/redacciones-pc9.json; ambas se comprueban.
 */
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';

/** Comprueba que las copias congeladas correspondan exactamente al inventario de
 *  cobertura: mismo commit, mismos archivos, rutas relativas seguras y misma huella
 *  SHA-256 (o ausencia declarada). Devuelve un mapa ruta → contenido. */
export function verifyFrozenInputs(review,coverage,frozen,redactions={files:[]}){
  if(frozen.baselineCommit!==review.baselineCommit||coverage.baselineCommit!==review.baselineCommit)throw Error('C0_BASELINE_COMMIT_DIVERGED');
  const expected=new Map(coverage.sourceInventory.map(x=>[x.path,x]));
  if(frozen.files.length!==expected.size||new Set(frozen.files.map(x=>x.path)).size!==expected.size)throw Error('C0_BASELINE_INVENTORY_DIVERGED');
  const redacted=new Map(redactions.files.map(x=>[x.path,x]));
  for(const [name,x] of redacted)if(expected.get(name)?.sha256!==x.originalSha256)throw Error('C0_REDACTION_ORIGINAL_DIVERGED');
  const result=new Map();
  for(const row of frozen.files){
    const reference=expected.get(row.path);
    if(!reference||path.isAbsolute(row.path)||row.path.split('/').includes('..'))throw Error('C0_BASELINE_PATH_INVALID');
    if(reference.existsAtBaseline){
      if(typeof row.content!=='string'||createHash('sha256').update(row.content).digest('hex')!==(redacted.get(row.path)?.redactedSha256??reference.sha256))throw Error('C0_BASELINE_BYTES_DIVERGED');
    }else if(row.content!==null)throw Error('C0_BASELINE_ABSENCE_DIVERGED');
    result.set(row.path,row.content);
  }
  return result;
}

/** Huella inventariada de un texto redactado: la auditoría informa la del original, porque
 *  el texto conservado ya no la reproduce. Devuelve undefined si el archivo no se redactó. */
export const originalHashes=redactions=>{const known=new Map(redactions.files.map(x=>[x.path,x.originalSha256]));return filename=>known.get(filename);};

/** Devuelve una función que lee un archivo tal como era en la línea base: primero de
 *  Git y, si no se puede, de las copias congeladas. Guarda cada lectura en caché. */
export function createBaselineReader(root){
  const review=JSON.parse(fs.readFileSync(path.join(root,'editorial/c0/review.json')));
  const frozenPath=path.join(root,'editorial/c0/frozen-inputs.json');
  const redactionPath=path.join(root,'editorial/c0/redacciones-pc9.json');
  const redactions=fs.existsSync(redactionPath)?JSON.parse(fs.readFileSync(redactionPath)):{files:[]};
  const frozen=fs.existsSync(frozenPath)?verifyFrozenInputs(review,
    JSON.parse(fs.readFileSync(path.join(root,'editorial/c0/coverage.json'))),JSON.parse(fs.readFileSync(frozenPath)),redactions):null;
  let hasCommit=false;
  try{execFileSync('git',['cat-file','-e',`${review.baselineCommit}^{commit}`],{cwd:root,stdio:'ignore'});hasCommit=true;}catch{}
  const cache=new Map();
  const read=filename=>{
    if(path.isAbsolute(filename)||filename.split('/').includes('..'))throw Error('Ruta C0 no válida');
    if(!cache.has(filename)){
      try{
        if(!hasCommit)throw Error('C0_GIT_OBJECT_ABSENT');
        cache.set(filename,execFileSync('git',['--literal-pathspecs','show',`${review.baselineCommit}:${filename}`],{cwd:root,encoding:'utf8',maxBuffer:16*1024**2,stdio:['ignore','pipe','pipe']}));
      }
      catch{cache.set(filename,frozen?.get(filename)??null);}
    }
    return cache.get(filename);
  };
  read.originalSha256=originalHashes(redactions);
  return read;
}
