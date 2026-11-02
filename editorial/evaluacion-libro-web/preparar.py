"""Genera paquetes locales de evaluación, sin reclutar ni aprobar participantes."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import zipfile

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
DOCS_PARTICIPANT=['TARJETAS-PARTICIPANTES.md','REGISTRO-SESION.md']
DOCS_COORDINATOR=['LEEME.md','PROTOCOLO.md','GUIA-COORDINACION.md','CONSENTIMIENTO-PROPUESTO.md','REGISTRO-SESION.md','aprobacion-plan-plantilla.json']


def sha(data):return hashlib.sha256(data).hexdigest()

def archive(path,files,identity):
    manifest={'supplementId':identity['supplementId'],'status':'preparado-no-ejecutado','files':[{'path':name,'bytes':len(data),'sha256':sha(data)} for name,data in sorted(files.items())]}
    with zipfile.ZipFile(path,'x',compression=zipfile.ZIP_DEFLATED) as bundle:
        for name,data in sorted(files.items()):
            if name.startswith('/') or '..' in name.split('/') or '\\' in name:raise ValueError('Ruta no admisible')
            item=zipfile.ZipInfo(name,date_time=(2026,11,2,0,0,0));item.compress_type=zipfile.ZIP_DEFLATED
            bundle.writestr(item,data)
        item=zipfile.ZipInfo('MANIFIESTO.json',date_time=(2026,11,2,0,0,0));item.compress_type=zipfile.ZIP_DEFLATED
        bundle.writestr(item,(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n').encode())
    return {'path':path.name,'bytes':path.stat().st_size,'sha256':sha(path.read_bytes()),'files':len(files)+1}


def prepare(book,output):
    identity=json.loads((HERE/'identidad.json').read_text())
    data=book.read_bytes()
    if len(data)!=identity['book']['bytes'] or sha(data)!=identity['book']['sha256'] or not data.startswith(b'%PDF-'):
        raise ValueError('El PDF no coincide con el libro publicado fijado')
    if output.exists():raise ValueError('La salida debe ser nueva; no se reemplaza una evaluación anterior')
    commit=identity['candidateCommit'];prefix='replication/examples/ecosistema-app/'
    paths=subprocess.check_output(['git','ls-tree','-r','--name-only',commit,'--',prefix],cwd=ROOT).decode().splitlines()
    if not paths or prefix+'package.json' not in paths:raise ValueError('Aplicación neutral incompleta')
    files={'identidad.json':(HERE/'identidad.json').read_bytes(),'libro/COBRIA-libro-web.pdf':data}
    for path in paths:
        if not path.startswith(prefix):raise ValueError('Fuente fuera de la aplicación autorizada')
        files['ejemplo/'+path[len(prefix):]]=subprocess.check_output(['git','show',commit+':'+path],cwd=ROOT)
    for name in ['LICENSE-CODE.txt','LICENSE-CONTENT.md','LICENSES.md']:
        files['licencias/'+name]=subprocess.check_output(['git','show',commit+':'+name],cwd=ROOT)
    files['EMPIEZA-AQUI.md']=('''# Material de la sesión\n\nPreparación sin participantes ni aprobación humana. La coordinación debe revisar\nel plan y obtener consentimiento antes de cualquier tarea. No enviar respuestas\ncon nombres, firmas o contactos.\n\nLee TARJETAS-PARTICIPANTES.md solo cuando la coordinación indique el comienzo.\nEl libro está en libro/COBRIA-libro-web.pdf y el ejemplo completo en ejemplo/.\nLa web se consulta en línea: '''+identity['web']['baseUrl']+'''.\nLa coordinación comprueba la versión y las huellas antes y después de la sesión.\nNo hay una copia offline completa de la web en este ZIP.\n\nLa aplicación inicial no requiere instalar paquetes. Node.js y un editor deben\nestar preparados; trabaja en una copia, sin cuentas de nube ni datos reales.\nNo se ejecuta ningún archivo al abrir este ZIP.\n''').encode()
    participant={**files,**{name:(HERE/name).read_bytes() for name in DOCS_PARTICIPANT}}
    coordinator={'identidad.json':files['identidad.json'],**{name:(HERE/name).read_bytes() for name in DOCS_COORDINATOR}}
    output.mkdir(parents=True)
    packets=[archive(output/'COBRIA-evaluacion-participantes-ELW21-P1.zip',participant,identity),archive(output/'COBRIA-evaluacion-coordinacion-ELW21-P1.zip',coordinator,identity)]
    receipt={'supplementId':identity['supplementId'],'status':'preparado-no-ejecutado','planApproved':False,'participantsRecruited':0,'sessionsPerformed':0,'githubActionsUsed':False,'packets':packets,'bookSha256':identity['book']['sha256'],'webSavedVersion':21,'candidateCommit':commit,'applicationFiles':len(paths)}
    (output/'RECIBO.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n')
    return receipt


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--book',type=Path,required=True);parser.add_argument('--output',type=Path,required=True);args=parser.parse_args()
    print(json.dumps(prepare(args.book,args.output),ensure_ascii=False,indent=2))
