"""Genera paquetes locales de evaluación, sin reclutar ni aprobar participantes."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile
import zipfile

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
DOCS_PARTICIPANT=['TARJETAS-PARTICIPANTES.md','TARJETAS-ACCESIBILIDAD.md']
DOCS_COORDINATOR=['LEEME.md','PROTOCOLO.md','GUIA-COORDINACION.md','CONSENTIMIENTO-PROPUESTO.md','REGISTRO-SESION.md','TARJETAS-PARTICIPANTES.md','TARJETAS-ACCESIBILIDAD.md','aprobacion-plan-plantilla.json']


def sha(data):return hashlib.sha256(data).hexdigest()

def fixed_time(identity):
    """Fecha fija de las entradas: hace que dos generaciones den los mismos bytes."""
    return tuple(int(part) for part in identity['preparedOn'].split('-'))+(0,0,0)

def source_state():
    """Estado Git real de la fuente: un recibo no debe sugerir un commit que no la contiene."""
    commit=subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT).decode().strip()
    pending=subprocess.check_output(['git','status','--porcelain'],cwd=ROOT).decode().strip()
    return {'sourceCommit':commit,'sourceTreeClean':not pending}

def check_sealed(identity,packets,record):
    """Rechaza bytes distintos bajo una identidad ya sellada: exige una identidad nueva."""
    if record.get('supplementId')!=identity['supplementId']:return
    sealed={item['path']:item['sha256'] for item in record['packets']}
    built={item['path']:item['sha256'] for item in packets}
    if sealed!=built:raise ValueError('Identidad ya sellada con otros bytes: cree una identidad nueva y conserve la anterior')

def archive(path,files,identity):
    manifest={'supplementId':identity['supplementId'],'status':'preparado-no-ejecutado','files':[{'path':name,'bytes':len(data),'sha256':sha(data)} for name,data in sorted(files.items())]}
    with zipfile.ZipFile(path,'x',compression=zipfile.ZIP_DEFLATED) as bundle:
        for name,data in sorted(files.items()):
            if name.startswith('/') or '..' in name.split('/') or '\\' in name:raise ValueError('Ruta no admisible')
            item=zipfile.ZipInfo(name,date_time=fixed_time(identity));item.compress_type=zipfile.ZIP_DEFLATED
            bundle.writestr(item,data)
        item=zipfile.ZipInfo('MANIFIESTO.json',date_time=fixed_time(identity));item.compress_type=zipfile.ZIP_DEFLATED
        bundle.writestr(item,(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n').encode())
    return {'path':path.name,'bytes':path.stat().st_size,'sha256':sha(path.read_bytes()),'files':len(files)+1}


def prepare(book,output,require_clean=False):
    identity=json.loads((HERE/'identidad.json').read_text())
    state=source_state()
    if require_clean and not state['sourceTreeClean']:raise ValueError('El árbol tiene cambios: confirme la fuente antes de generar desde un clon limpio')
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
    files['EMPIEZA-AQUI.md']=('''# Material de la sesión\n\nPreparación sin participantes ni aprobación humana. La coordinación debe revisar\nel plan y obtener consentimiento antes de cualquier tarea. No enviar respuestas\ncon nombres, firmas o contactos.\n\nLee las tarjetas que te indiquen solo cuando la coordinación marque el comienzo.\nEl libro está en libro/COBRIA-libro-web.pdf y el ejemplo completo en ejemplo/.\nLa web se consulta en línea: '''+identity['web']['baseUrl']+'''.\nLa coordinación comprueba la versión y las huellas antes y después de la sesión.\nNo hay una copia offline completa de la web en este ZIP.\n\nLa aplicación inicial no requiere instalar paquetes. Node.js y un editor deben\nestar preparados; trabaja en una copia, sin cuentas de nube ni datos reales.\nNo se ejecuta ningún archivo al abrir este ZIP.\n''').encode()
    participant={**files,**{name:(HERE/name).read_bytes() for name in DOCS_PARTICIPANT}}
    coordinator={'identidad.json':files['identidad.json'],**{name:(HERE/name).read_bytes() for name in DOCS_COORDINATOR}}
    supplement=identity['supplementId']
    output.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=output.parent) as tmp:
        work=Path(tmp)/'paquete';work.mkdir()
        packets=[archive(work/f'COBRIA-evaluacion-participantes-{supplement}.zip',participant,identity),archive(work/f'COBRIA-evaluacion-coordinacion-{supplement}.zip',coordinator,identity)]
        check_sealed(identity,packets,json.loads((HERE/'paquete.json').read_text()))
        receipt={'supplementId':supplement,'status':'preparado-no-ejecutado','planApproved':False,'participantsRecruited':0,'sessionsPerformed':0,'githubActionsUsed':False,'packets':packets,'bookSha256':identity['book']['sha256'],'webSavedVersion':21,'candidateCommit':commit,'applicationFiles':len(paths),**state}
        (work/'RECIBO.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n')
        work.rename(output)
    return receipt


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--book',type=Path,required=True);parser.add_argument('--output',type=Path,required=True);parser.add_argument('--require-clean',action='store_true',help='falla si el árbol Git tiene cambios');args=parser.parse_args()
    print(json.dumps(prepare(args.book,args.output,args.require_clean),ensure_ascii=False,indent=2))
