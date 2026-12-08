"""Preparación y contraste HTTP de EP12. No publica, no usa credenciales ni Actions."""
import argparse
from datetime import datetime
import hashlib
from html.parser import HTMLParser
import importlib.util
import json
from pathlib import Path
import re
import subprocess
from urllib.error import HTTPError
from urllib.parse import urljoin,urlsplit
from urllib.request import HTTPRedirectHandler,Request,build_opener
import zipfile

ROOT=Path(__file__).resolve().parents[2]
IDS={'libro','cuaderno','anexo','articulo','maestro','especificacion'}
REVIEW_TASKS={'revision-tecnica','revision-editorial','transferencia-c2','replica-externa','doble-cribado','accesibilidad'}
ROUTES=['/','/comenzar','/comenzar/desde-cero','/comenzar/proyecto-integral','/fundamentos','/arquitectura','/capas','/codigo','/datos','/core','/patrones-diseno','/api-ux','/documentacion','/seguridad','/calidad','/operaciones','/ia','/construir','/herramientas','/evidencia','/explorar','/mapa','/laboratorio','/recursos','/historia','/privacidad']
HEADERS={'content-security-policy','strict-transport-security','x-content-type-options','x-frame-options','referrer-policy','permissions-policy'}


# Utilidades: huella, JSON canónico (para sellar), lectura/escritura y ruta segura.
def sha(data):return hashlib.sha256(data).hexdigest()
def canonical(value):return json.dumps(value,sort_keys=True,separators=(',',':'),ensure_ascii=True).encode()
def load(path):return json.loads(path.read_text())
def save(path,value):path.write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n')
def safe(name):return isinstance(name,str) and bool(name) and not name.startswith('/') and '\\' not in name and all(p not in {'','.','..'} for p in name.split('/'))

# Extrae el texto de cada <h1> de una página; sirve para comprobar que el sitio
# remoto sirve las mismas páginas que el local.
class Headings(HTMLParser):
    def __init__(self):super().__init__(convert_charrefs=True);self.depth=0;self.current=[];self.headings=[]
    def handle_starttag(self,tag,attrs):
        if tag=='h1':self.depth+=1;self.current=[]
    def handle_data(self,data):
        if self.depth:self.current.append(data)
    def handle_endtag(self,tag):
        if tag=='h1' and self.depth:self.headings.append(' '.join(''.join(self.current).split()));self.depth-=1

def headings(body):
    parser=Headings();parser.feed(body.decode('utf-8'));return parser.headings


# Solo se admite un origen limpio (sin usuario, ruta, consulta ni fragmento): HTTPS
# para auditorías públicas y HTTP de loopback para el ensayo local.
def validate_origin(base,local=False):
    origin=urlsplit(base)
    if not origin.hostname or origin.username or origin.password or origin.path not in {'','/'} or origin.query or origin.fragment:raise ValueError('Se requiere un origen sin credenciales, ruta ni consulta.')
    loopback=origin.hostname in {'127.0.0.1','localhost','::1'}
    if local:
        if origin.scheme!='http' or not loopback:raise ValueError('El ensayo local solo admite HTTP de loopback.')
    elif origin.scheme!='https':raise ValueError('La auditoría pública requiere HTTPS.')
    return base.rstrip('/')

# No seguir redirecciones: una redirección se audita como respuesta propia.
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,req,fp,code,msg,headers,newurl):return None

# Devuelve fetch(path, limit): GET anónimo sin compresión, con límite de bytes.
def transport(base,local=False):
    base=validate_origin(base,local);opener=build_opener(NoRedirect())
    def fetch(path,limit):
        if not path.startswith('/') or path.startswith('//') or '?' in path or '#' in path:raise ValueError('Ruta HTTP no admitida.')
        request=Request(base+path,headers={'User-Agent':'COBRIA-EP12-verificacion-anonima','Accept-Encoding':'identity'})
        try:response=opener.open(request,timeout=30)
        except HTTPError as error:response=error
        with response:
            body=response.read(limit+1)
            if len(body)>limit:raise ValueError('Respuesta excede el límite: '+path)
            return {'status':response.status,'headers':{k.lower():v for k,v in response.headers.items()},'body':body}
    return fetch


# Fija el plan de publicación: Worker y descargas esperados, PDF idénticos a los del
# paquete EP10 y huella de cada archivo de dist/. El plan queda sellado con planDigest.
def seal_payload(site,ep10,receipt,original_manifest):
    dist=site/'dist';client=dist/'client';server=dist/'server'
    if not (server/'index.js').is_file():raise ValueError('Sitio sin Worker construido.')
    config=load(server/'wrangler.json')
    if config.get('main')!='index.js' or config.get('assets',{}).get('binding')!='ASSETS' or config['assets'].get('run_worker_first') is not True:raise ValueError('Worker sin enlace ASSETS o política de ejecución.')
    downloads=load(client/'downloads/manifest.json');items=downloads.get('items',[])
    if downloads.get('status')!='candidate-non-stable' or len(items)!=6 or {i.get('id') for i in items}!=IDS:raise ValueError('Manifiesto sin las seis descargas candidatas.')
    originals={row['path']:row for row in original_manifest['files']}
    pdfs={row['id']:row for row in receipt['pdfComparisons']}
    for item in items:
        href=item.get('href','')
        if not href.startswith('/downloads/') or not safe(href[1:]):raise ValueError('Ruta de descarga inválida.')
        file=client/href[1:];data=file.read_bytes();name='pdf/'+Path(item['source']).name
        if sha(data)!=item['sha256'] or len(data)!=item['bytes'] or not data.startswith(b'%PDF-'):raise ValueError('PDF web distinto de su manifiesto.')
        if originals[name]['sha256']!=item['sourceSha256'] or originals[name]['bytes']!=item['sourceBytes'] or item['sourceSha256']!=pdfs[item['id']]['sha256'][0]:raise ValueError('La fuente editorial del PDF web no es la de EP10.')
    assets=[]
    for file in sorted(dist.rglob('*')):
        if file.is_symlink():raise ValueError('Enlace en el sitio construido.')
        if not file.is_file():continue
        name=file.relative_to(dist).as_posix()
        if not safe(name) or file.name.startswith('.env') or file.suffix.lower() in {'.pem','.key','.p12','.pfx'}:raise ValueError('Archivo no admisible en el sitio.')
        data=file.read_bytes();assets.append({'path':name,'bytes':len(data),'sha256':sha(data)})
    readers={}
    for key in sorted(IDS):
        path=f'/lecturas/{key}.html';data=(client/path[1:]).read_bytes()
        readers[path]={'bytes':len(data),'sha256':sha(data)}
    routing=load(site/'worker/routing-policy.json');identity=load(site/'.openai/hosting.json')
    return {'schemaVersion':'1.0.0','kind':'preparacion-local-no-despliegue','preparedOn':datetime.now().strftime('%Y-%m-%d'),'candidateCommit':ep10['candidateCommit'],'candidateTree':ep10['candidateTree'],'documentPackageSha256':ep10['packageSha256'],'projectIdDeclaredInSource':identity['project_id'],'hostingOwnershipVerified':False,'release':downloads['release'],'status':'candidate-non-stable','sourceEditorialDate':downloads.get('publicationDate'),'actualPublicationDate':None,'assetInventory':assets,'payloadDigest':sha(canonical(assets)),'downloadManifest':downloads,'downloadManifestSha256':sha((client/'downloads/manifest.json').read_bytes()),'readers':readers,'redirects':routing['redirects'],'routes':ROUTES,'htmlHeadings':{},'published':False,'githubActionsUsed':False,'limits':['La fecha editorial no es una fecha nueva de publicación.','La copia web puede comprimir imágenes; sus bytes difieren del original editorial.','El contraste HTTP no es una evaluación de accesibilidad con personas ni una prueba distribuida.','El manifiesto no es un archivo de despliegue nativo de Sites.']}


# Cabeceras de seguridad obligatorias (nosniff, marcos) y política de caché.
def security_errors(response,cache=None):
    h=response['headers'];errors=[]
    if not HEADERS.issubset(h):errors.append('cabeceras de seguridad incompletas')
    if h.get('x-content-type-options','').lower()!='nosniff':errors.append('nosniff ausente')
    if h.get('x-frame-options','').upper() not in {'DENY','SAMEORIGIN'}:errors.append('protección de marcos ausente')
    if cache is not None and h.get('cache-control')!=cache:errors.append('caché distinta de la política')
    return errors


# Recorre rutas HTML, lecturas y descargas del plan y compara estado, tipo, cabeceras,
# encabezados y huellas con lo esperado. Cada comprobación queda en `checks`.
def audit(expected,fetch,base,local=False):
    if len(expected.get('routes',[]))!=len(ROUTES) or set(expected['routes'])!=set(ROUTES) or set(expected.get('readers',{}))!={f'/lecturas/{key}.html' for key in IDS}:raise ValueError('Contrato HTTP incompleto.')
    if {i.get('id') for i in expected['downloadManifest']['items']}!=IDS or len(expected['downloadManifest']['items'])!=6:raise ValueError('Contrato de descargas incompleto.')
    checks=[]
    def inspect(path,limit,validate):
        try:
            response=fetch(path,limit);errors=validate(response)
        except (OSError,ValueError,KeyError,UnicodeError,json.JSONDecodeError) as error:errors=[str(error)]
        checks.append({'path':path,'passed':not errors,'errors':errors})
    def html_check(route,response):
        errors=security_errors(response,'no-cache')
        if response['status']!=200 or 'text/html' not in response['headers'].get('content-type',''):errors.append('HTML no disponible')
        if b'COBRIA' not in response['body']:errors.append('HTML sin identidad COBRIA')
        if headings(response['body'])!=expected['htmlHeadings'].get(route) or not expected['htmlHeadings'].get(route):errors.append('Encabezado distinto del sitio local fijado')
        return errors
    for route in expected['routes']:inspect(route,2*1024**2,lambda r,p=route:html_check(p,r))
    def data_check(response,digest,size,media,cache):
        errors=security_errors(response,cache)
        if response['status']!=200 or response['headers'].get('content-type','').split(';')[0].strip()!=media:errors.append('Estado o tipo de contenido incorrectos')
        if len(response['body'])!=size or sha(response['body'])!=digest:errors.append('Bytes distintos de la candidata')
        return errors
    manifest_bytes=expected.get('downloadManifestBytes')
    if manifest_bytes is None:manifest_bytes=next(f['bytes'] for f in expected['assetInventory'] if f['path']=='client/downloads/manifest.json')
    inspect('/downloads/manifest.json',manifest_bytes,lambda r:data_check(r,expected['downloadManifestSha256'],manifest_bytes,'application/json','public, max-age=0, must-revalidate'))
    for item in expected['downloadManifest']['items']:inspect(item['href'],item['bytes'],lambda r,p=item:data_check(r,p['sha256'],p['bytes'],'application/pdf','public, max-age=0, must-revalidate'))
    for path,item in expected['readers'].items():inspect(path,item['bytes'],lambda r,p=item:data_check(r,p['sha256'],p['bytes'],'text/html',expected.get('readerCacheControl','no-cache')))
    for path,target in expected['redirects'].items():
        def redirect_check(response,target=target):
            errors=security_errors(response,'no-cache');location=urlsplit(urljoin(base,response['headers'].get('location','')));origin=urlsplit(base)
            if response['status']!=308 or (location.scheme,location.netloc,location.path)!=(origin.scheme,origin.netloc,target) or location.query or location.fragment:errors.append('Redirección distinta o fuera del origen')
            return errors
        inspect(path,1024*1024,redirect_check)
    for path in ['/no-existe-ep12','/downloads/no-existe-ep12.pdf','/index.html','/recursos.html']:
        inspect(path,2*1024**2,lambda r:[] if r['status']==404 and r['headers'].get('x-content-type-options')=='nosniff' else ['Ruta obsoleta o inexistente sin rechazo 404'])
    passed=all(c['passed'] for c in checks)
    return {'kind':'contraste-HTTP-local' if local else 'contraste-HTTP-anonimo','candidateCommit':expected['candidateCommit'],'payloadDigest':expected['payloadDigest'],'baseUrl':base,'passed':passed,'checks':checks,'matchingPublicContentObserved':passed and not local,'publicationPerformedByThisTool':False,'publicationAuthorized':False,'humanValidationAsserted':False}


# ¿Está lista para publicarse? Exige autorización humana para este commit y esta carga,
# revisiones EP11 aceptadas (estable) o reconocidas como pendientes (candidata
# educativa) y datos del proveedor coherentes. Nunca publica.
def promotion_decision(expected,ep11,authorization,provider):
    errors=[]
    if not isinstance(authorization,dict) or authorization.get('authorized') is not True:return {'readyForPublication':False,'published':False,'blockers':['Falta autorización humana explícita para estos bytes.']}
    if authorization.get('actorType')!='human' or not authorization.get('approverCode') or not re.fullmatch('[0-9a-f]{64}',str(authorization.get('approvalEvidenceSha256',''))) or not authorization.get('approvalReference'):errors.append('Autorización humana sin responsable o referencia de comprobante.')
    if authorization.get('candidateCommit')!=expected['candidateCommit'] or authorization.get('payloadDigest')!=expected['payloadDigest'] or authorization.get('documentPackageSha256')!=expected['documentPackageSha256']:errors.append('Autorización de otra candidata o carga.')
    if authorization.get('projectId')!=expected['projectIdDeclaredInSource']:errors.append('Proyecto de alojamiento distinto.')
    try:
        value=authorization.get('approvedAt')
        if not isinstance(value,str):raise ValueError('Fecha no declarada.')
        approved=datetime.fromisoformat(value.replace('Z','+00:00'))
        if approved.tzinfo is None or approved.date().isoformat()<expected['preparedOn']:errors.append('Fecha de autorización anterior a la preparación o sin zona horaria.')
    except (ValueError,TypeError):errors.append('Fecha de autorización ausente o inválida.')
    if ep11.get('candidateCommit')!=expected['candidateCommit'] or ep11.get('candidateDigest')!=expected['documentPackageSha256'] or set(ep11.get('matrix',{}))!=REVIEW_TASKS:errors.append('Estado de revisiones incompleto o de otra candidata.')
    scope=authorization.get('scope')
    pending={k for k,v in ep11.get('matrix',{}).items() if v.get('status')!='accepted-by-human-coordination'}
    if scope=='stable':
        if expected.get('status')!='stable':errors.append('No se puede etiquetar como estable una carga identificada como candidata.')
        if ep11.get('candidateCommit')!=expected['candidateCommit'] or ep11.get('candidateDigest')!=expected['documentPackageSha256'] or ep11.get('gateAcceptanceComplete') is not True or pending:errors.append('La promoción estable requiere las revisiones humanas aplicables aceptadas para esta candidata.')
    elif scope=='educational-candidate':
        acknowledged=authorization.get('pendingReviewsAcknowledged')
        if not isinstance(acknowledged,list) or set(acknowledged)!=pending or authorization.get('independentProposalDisclosed') is not True or authorization.get('nonStableDisclosed') is not True:errors.append('La candidata debe declarar expresamente sus revisiones pendientes y límites.')
    else:errors.append('Alcance de publicación no admitido.')
    if not isinstance(provider,dict) or provider.get('projectId')!=expected['projectIdDeclaredInSource'] or provider.get('payloadDigest')!=expected['payloadDigest'] or not re.fullmatch('[0-9a-f]{40}',str(provider.get('siteSourceCommit',''))) or not re.fullmatch('[0-9a-f]{64}',str(provider.get('hostingArchiveSha256',''))):errors.append('Falta procedencia del archivo nativo y del commit del alojamiento.')
    if not isinstance(provider,dict) or provider.get('audience') not in {'public','unlisted','owner-private'} or not provider.get('previousActiveVersionId') or not re.fullmatch('[0-9a-f]{64}',str(provider.get('rollbackEvidenceSha256',''))):errors.append('Falta audiencia confirmada y reversión comprobada de la versión activa.')
    if isinstance(provider,dict) and authorization.get('targetAudience')!=provider.get('audience'):errors.append('Audiencia distinta de la autorizada.')
    return {'readyForPublication':not errors,'published':False,'authorizationAuthenticityVerifiedBySoftware':False,'blockers':errors}


# Un comprobante es un archivo real del envío, no vacío, de 20 MiB o menos y con la huella declarada.
def proof(folder,reference,expected):
    if not isinstance(reference,str) or not safe(reference) or not re.fullmatch('[0-9a-f]{64}',str(expected)):raise ValueError('Referencia de comprobante inválida.')
    path=folder/reference
    if any(p.is_symlink() for p in [path,*path.parents]) or not path.is_file() or path.stat().st_size==0 or path.stat().st_size>20*1024**2:raise ValueError('Comprobante ausente, vacío, excesivo o con enlace.')
    if sha(path.read_bytes())!=expected:raise ValueError('Huella de comprobante distinta.')


# Lee el plan y comprueba que planDigest coincide con su contenido canónico.
def verify_plan(path):
    result=load(path);declared=result.pop('planDigest',None)
    if declared!=sha(canonical(result)):raise ValueError('Manifiesto de preparación alterado.')
    result['planDigest']=declared;return result


# La carga local (dist/) no cambió desde que se fijó el plan.
def verify_local_assets(site,plan):
    dist=site/'dist';actual=[]
    for file in sorted(dist.rglob('*')):
        if file.is_symlink():raise ValueError('Enlace en la carga de publicación.')
        if file.is_file():actual.append({'path':file.relative_to(dist).as_posix(),'bytes':file.stat().st_size,'sha256':sha(file.read_bytes())})
    if not actual or actual!=plan['assetInventory'] or sha(canonical(actual))!=plan['payloadDigest']:raise ValueError('La carga local cambió después de fijar sus huellas.')


# Órdenes: `preparar` (sellar el plan), `auditar` (contrastar un origen HTTP) y
# `evaluar` (decisión de promoción).
def main():
    parser=argparse.ArgumentParser(description=__doc__);sub=parser.add_subparsers(dest='command',required=True)
    prepare=sub.add_parser('preparar');prepare.add_argument('--site-root',type=Path,required=True);prepare.add_argument('--local-base',required=True);prepare.add_argument('--output-dir',type=Path,required=True)
    check=sub.add_parser('auditar');check.add_argument('--plan',type=Path,required=True);check.add_argument('--base-url',required=True);check.add_argument('--local-test',action='store_true');check.add_argument('--output',type=Path,required=True)
    decision=sub.add_parser('evaluar');decision.add_argument('--plan',type=Path,required=True);decision.add_argument('--site-root',type=Path,required=True);decision.add_argument('--authorization-dir',type=Path,required=True);decision.add_argument('--output',type=Path,required=True)
    args=parser.parse_args()
    try:
        if args.command=='preparar':
            site=args.site_root.resolve();ep10=load(ROOT/'editorial/ep10/politica-local.json');evidence=ROOT/ep10['evidenceRoot'];receipt=load(evidence/'RECIBO.json')
            if subprocess.check_output(['git','rev-parse','HEAD'],cwd=site,text=True).strip()!=ep10['candidateCommit']:raise ValueError('Sitio de otro commit.')
            changed=subprocess.check_output(['git','diff','--name-only','HEAD'],cwd=site,text=True).splitlines()
            if any(p!='sitio/public/downloads/manifest.json' for p in changed):raise ValueError('Entradas fuente modificadas después del commit de la candidata.')
            spec=importlib.util.spec_from_file_location('ep10_local',ROOT/'editorial/ep10/local_closure.py');module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module);module.verify(ROOT,ep10)
            with zipfile.ZipFile(ROOT/ep10['packagePath']) as package:originals=json.loads(package.read('MANIFEST.json'))
            result=seal_payload(site,ep10,receipt,originals);fetch=transport(args.local_base,True)
            for route in ROUTES:
                response=fetch(route,2*1024**2);h=headings(response['body'])
                if response['status']!=200 or not h or b'COBRIA' not in response['body']:raise ValueError('No se pudo fijar HTML local: '+route)
                result['htmlHeadings'][route]=h
            result['planDigest']=sha(canonical(result));args.output_dir.mkdir(parents=True,exist_ok=False);save(args.output_dir/'PLAN.json',result)
            decision=promotion_decision(result,load(ROOT/'editorial/ep11/estado.json'),None,None)
            save(args.output_dir/'DECISION.json',decision)
            print(json.dumps({'plan':str(args.output_dir/'PLAN.json'),'payloadDigest':result['payloadDigest'],'readyForPublication':False},ensure_ascii=False))
        elif args.command=='auditar':
            plan=verify_plan(args.plan);base=validate_origin(args.base_url,args.local_test);result=audit(plan,transport(base,args.local_test),base,args.local_test)
            args.output.parent.mkdir(parents=True,exist_ok=True)
            with args.output.open('x') as file:file.write(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
            print(json.dumps({'passed':result['passed'],'checks':len(result['checks']),'output':str(args.output)}))
            if not result['passed']:raise SystemExit(1)
        else:
            plan=verify_plan(args.plan);verify_local_assets(args.site_root,plan);folder=args.authorization_dir
            authorization=load(folder/'autorizacion.json');provider=load(folder/'alojamiento.json')
            result=promotion_decision(plan,load(ROOT/'editorial/ep11/estado.json'),authorization,provider)
            if result['readyForPublication']:
                proof(folder,authorization.get('approvalEvidencePath'),authorization['approvalEvidenceSha256'])
                proof(folder,provider.get('sourceEvidencePath'),provider.get('sourceEvidenceSha256'))
                proof(folder,provider.get('rollbackEvidencePath'),provider['rollbackEvidenceSha256'])
            args.output.parent.mkdir(parents=True,exist_ok=True)
            with args.output.open('x') as file:file.write(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
            print(json.dumps(result,ensure_ascii=False,indent=2))
            if not result['readyForPublication']:raise SystemExit(1)
    except (ValueError,KeyError,TypeError,OSError,subprocess.CalledProcessError) as error:parser.exit(1,'EP12: '+str(error)+'\n')

if __name__=='__main__':main()
