"""Prepara un paquete de revisión manual; no contacta personas ni usa Actions."""
import argparse
import csv
import hashlib
import importlib.util
import io
import json
from pathlib import Path
import re
import subprocess
import zipfile

ROOT=Path(__file__).resolve().parents[2]

def sha(data):return hashlib.sha256(data).hexdigest()

def field(entry,*names):
    """Valor de un campo BibTeX entre llaves; respeta las llaves anidadas."""
    for name in names:
        match=re.search(r'(?<![A-Za-z])'+name+r'\s*=\s*\{',entry)
        if not match:continue
        depth=1;end=match.end()
        while depth and end<len(entry):depth+={'{':1,'}':-1}.get(entry[end],0);end+=1
        return ' '.join(entry[match.end():end-1].replace('{','').replace('}','').split())
    return ''

def screening_sheet(bibliography):
    """Hoja de cribado: una fila por referencia, con decisión y razón vacías."""
    entries=re.findall(r'^@\w+\{([^,\s]+),(.*?)(?=^@|\Z)',bibliography,re.S|re.M);rows=sorted(entries)
    if len(rows)!=len(re.findall(r'^@',bibliography,re.M)) or len({key for key,_ in rows})!=len(rows):raise ValueError('Referencias sin identificar o repetidas.')
    target=io.StringIO();writer=csv.writer(target,lineterminator='\n')
    writer.writerow(['referenceId','titulo','autores','fecha','enlace','decision','reason'])
    for key,body in rows:
        doi=field(body,'doi');link='https://doi.org/'+doi if doi else field(body,'url')
        if not field(body,'title') or not link:raise ValueError('Referencia sin título o enlace: '+key)
        writer.writerow([key,field(body,'title'),field(body,'author','editor'),field(body,'date','year') or 'sin fecha',link,'',''])
    return ('\ufeff'+target.getvalue()).encode()

# Arma el ZIP que se entrega a quien revisa: guía, tareas, formulario, plantilla de
# respuesta, el paquete documental de EP10 y las fuentes del commit candidato. Antes
# exige que el cierre local de EP10 haya pasado y que la huella coincida con la ronda.
def main():
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--output-dir',type=Path);args=parser.parse_args()
    base=ROOT/'editorial/ep11';policy=json.loads((base/'protocolo.json').read_text());ep10=json.loads((ROOT/'editorial/ep10/politica-local.json').read_text())
    args.output_dir=args.output_dir or ROOT/'output/review/ep11'/policy['roundId'];inner=f"COBRIA-documentos-EP10-{policy['candidateCommit'][:7]}.zip"
    spec=importlib.util.spec_from_file_location('ep10_local',ROOT/'editorial/ep10/local_closure.py');module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
    checked=module.verify(ROOT,ep10)
    if not checked['technicalGatePassed'] or policy['candidateDigest']!=ep10['packageSha256']:raise ValueError('La ronda no corresponde a la candidata verificada.')
    payload={name:(base/name).read_bytes() for name in ['GUIA-REVISORES.md','TAREAS.md','FORMULARIO-LECTURA.md','respuesta-plantilla.json','protocolo.json']}
    payload[inner]=(ROOT/policy['documentPackagePath']).read_bytes()
    for source,destination in [('specification/COBRIA-CORE-1.0.md','COBRIA-CORE-1.0.md'),('LICENSE','LICENSE'),('LICENSES.md','LICENSES.md'),('LICENSE-CODE.txt','LICENSE-CODE.txt'),('LICENSE-CONTENT.md','LICENSE-CONTENT.md'),('review/RUBRICA-REVISION-CIEGA.md','RUBRICA-REVISION-TECNICA.md')]:
        payload[destination]=subprocess.check_output(['git','show',policy['candidateCommit']+':'+source],cwd=ROOT)
    payload['CRIBADO-REFERENCIAS.csv']=screening_sheet(subprocess.check_output(['git','show',policy['candidateCommit']+':referencias.bib'],cwd=ROOT).decode())
    notes=f'''# Paquete de revisión EP11

Ronda: {policy['roundId']}. Versión: {policy['candidateVersion']}.
Candidata documental interior: SHA-256 {policy['candidateDigest']}.
Código de referencia: {policy['candidateCommit']}.

Empiece por GUIA-REVISORES.md y TAREAS.md. El ZIP interior contiene los documentos
originales verificados en EP10 y mantiene exactamente sus bytes. Las instrucciones
EP11 son posteriores y tienen sus propias huellas en MANIFEST.json.
CRIBADO-REFERENCIAS.csv solo se usa en el doble cribado y
RUBRICA-REVISION-TECNICA.md, en la revisión técnica.

No se han reclutado participantes ni aprobado un prerregistro humano. La coordinación
debe acordar consentimiento y tareas antes de empezar. El formulario es una plantilla
vacía, no una respuesta real. Entregue originales por el canal privado acordado.

Este paquete no contiene las fuentes completas ni promete ejecutar make verificar.
No es una release ni una certificación. GitHub Actions no se usa. No contiene claves
de coordinación, respuestas históricas, consentimientos ni decisiones de aceptación.
'''
    payload['LEAME.md']=notes.encode()
    entries=[{'path':name,'bytes':len(data),'sha256':sha(data)} for name,data in sorted(payload.items())]
    digest=sha(json.dumps(entries,sort_keys=True,separators=(',',':')).encode())
    manifest={'schemaVersion':'1.0.0','kind':'paquete-documental-para-revision-manual','roundId':policy['roundId'],'candidateCommit':policy['candidateCommit'],'candidateDigest':policy['candidateDigest'],'packetInventoryDigest':digest,'published':False,'humanValidationAsserted':False,'files':entries}
    folder=args.output_dir;folder.mkdir(parents=True,exist_ok=False);archive=folder/'COBRIA-EP11-paquete-revisores.zip'
    with zipfile.ZipFile(archive,'x',zipfile.ZIP_DEFLATED) as target:
        for name,data in sorted(payload.items()):target.writestr(name,data,compress_type=zipfile.ZIP_STORED if name.endswith('.zip') else zipfile.ZIP_DEFLATED)
        target.writestr('MANIFEST.json',json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
    with zipfile.ZipFile(archive) as check:
        if set(check.namelist())!={*payload,'MANIFEST.json'}:raise ValueError('Inventario de paquete divergente.')
        for item in entries:
            if sha(check.read(item['path']))!=item['sha256']:raise ValueError('Huella divergente.')
        if sha(check.read(inner))!=policy['candidateDigest']:raise ValueError('Candidata interior alterada.')
    receipt={'phase':'EP11','roundId':policy['roundId'],'candidateCommit':policy['candidateCommit'],'candidateDigest':policy['candidateDigest'],'packet':str(archive.relative_to(ROOT)) if archive.is_relative_to(ROOT) else str(archive),'packetSha256':sha(archive.read_bytes()),'packetInventoryDigest':digest,'memberCount':len(entries),'status':'prepared-awaiting-preregistration-and-human-evidence','participantsCommitted':0,'published':False,'messagesSent':False,'githubActionsUsed':False}
    (folder/'RECIBO-PAQUETE.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n')
    (base/'paquete.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n')
    print(json.dumps(receipt,ensure_ascii=False,indent=2))

if __name__=='__main__':main()
