"""Verifica el cierre técnico documental EP10 sin consultar ni ejecutar GitHub Actions."""
import argparse
import hashlib
import json
from pathlib import Path, PurePosixPath
import stat
import subprocess
import zipfile

ROOT=Path(__file__).resolve().parents[2]
PROJECTS={'replication','sitio','libro-cobria','replication/qa'}
EDITORIAL={'editorial/curriculum.json','editorial/content-map.json','libro-cobria/index.html','libro-cobria/cuaderno.html','libro-cobria/anexo-tecnico.html','sitio/public/catalogo.json','sitio/public/pattern-catalog.json'}


def digest(data):return hashlib.sha256(data).hexdigest()
def load(path):return json.loads(path.read_text())
# Una ruta de miembro ZIP es segura si es relativa y no contiene «..» ni «\\».
def safe_path(name):
    return isinstance(name,str) and bool(name) and '\\' not in name and not PurePosixPath(name).is_absolute() and all(p not in {'','..','.'} for p in name.split('/'))


# Comprueba el recibo de la construcción doble contra editorial/ep10/politica-local.json:
# política local-reproducible, dos clones aprobados, comparación de PDF y las cuatro
# auditorías. Devuelve la lista de fallos (vacía si cumple).
def assess_receipt(receipt,policy,details):
    errors=[];sha=policy['candidateCommit'];pages=policy['pdfPages']
    if policy.get('verificationMode')!='local-reproducible' or policy.get('githubActionsAllowed') is not False or policy.get('remoteCiRequired') is not False:errors.append('Política local no autorizada.')
    if receipt.get('sourceHead')!=sha or receipt.get('snapshotCommit')!=sha or receipt.get('sourceTree')!=policy['candidateTree']:errors.append('Recibo de otra candidata.')
    if receipt.get('sourceWorkingTreeClean') is not True:errors.append('La fuente de la construcción no estaba limpia.')
    builds=receipt.get('builds',[])
    if len(builds)!=2 or {b.get('index') for b in builds}!={1,2}:errors.append('Se requieren dos clones distintos.')
    if any(b.get('commit')!=sha or b.get('status')!='aprobado' or b.get('cleanBeforeInstall') is not True or b.get('referenceRepositoriesAvailable') is not False for b in builds):errors.append('Clon fallido, sucio, de otro SHA o dependiente de referencias vecinas.')
    comparisons=receipt.get('pdfComparisons',[])
    if len(comparisons)!=len(pages) or {p.get('id') for p in comparisons}!=set(pages):errors.append('Productos PDF incompletos o duplicados.')
    for product in comparisons:
        key=product.get('id');count=pages.get(key)
        if product.get('pages')!=count or product.get('rasterScale')!=650 or product.get('rasterDifferentPages')!=[] or not all(product.get(k) is True for k in ['semanticEquivalentBetweenBuilds','semanticEquivalentToEp9','rasterEquivalentBetweenBuilds','rasterEquivalentToEp9']):errors.append('Equivalencia no demostrada: '+str(key))
        detail=details.get(key,{})
        if detail.get('result')!=product:errors.append('Resumen y evidencia detallada difieren: '+str(key))
        raster=detail.get('rasterPageSha256',[]);semantic=detail.get('semantic',[])
        if len(raster)!=3 or any(len(p)!=count for p in raster) or not (raster[0]==raster[1]==raster[2]):errors.append('Comparación visual incompleta: '+str(key))
        if len(semantic)!=3 or not (semantic[0]==semantic[1]==semantic[2]) or any(len(p.get('pageTextSha256',[]))!=count or len(p.get('pageBoxes',[]))!=count for p in semantic):errors.append('Comparación semántica incompleta: '+str(key))
    editorials=receipt.get('editorialComparisons',[])
    if len(editorials)!=len(EDITORIAL) or {p.get('path') for p in editorials}!=EDITORIAL or any(p.get('equivalent') is not True for p in editorials):errors.append('Derivados editoriales divergentes o incompletos.')
    audits=receipt.get('audits',[])
    if len(audits)!=4 or {a.get('project') for a in audits}!=PROJECTS or any(a.get('exitCode')!=0 or a.get('error') or a.get('vulnerabilities',{}).get('total')!=0 for a in audits):errors.append('Auditorías de dependencias incompletas o fallidas.')
    return errors


# Verifica el paquete documental: huella del ZIP, rutas seguras, commit y árbol del
# manifiesto, huella de cada miembro, los seis PDF y las exclusiones declaradas.
def verify_archive(archive,expected_sha,source_commit,source_tree):
    if digest(archive.read_bytes())!=expected_sha:raise ValueError('El ZIP no coincide con su huella aprobada para revisión técnica.')
    with zipfile.ZipFile(archive) as package:
        names=package.namelist()
        if len(names)!=len(set(names)) or any(not safe_path(n) for n in names):raise ValueError('Ruta ZIP insegura o duplicada.')
        if any(stat.S_ISLNK(i.external_attr>>16) for i in package.infolist()):raise ValueError('Enlace ZIP rechazado.')
        manifest=json.loads(package.read('MANIFEST.json'));rows=manifest['files']
        if manifest.get('sourceCommit')!=source_commit or manifest.get('sourceTree')!=source_tree:raise ValueError('ZIP de otra candidata.')
        if len(rows)!=len({p['path'] for p in rows}) or set(names)!={p['path'] for p in rows}|{'MANIFEST.json'}:raise ValueError('Inventario ZIP divergente.')
        for row in rows:
            data=package.read(row['path'])
            if len(data)!=row['bytes'] or digest(data)!=row['sha256']:raise ValueError('Miembro ZIP alterado: '+row['path'])
        if 'LICENSE-CODE.txt' not in names or len([p for p in names if p.startswith('pdf/') and p.endswith('.pdf')])!=6 or len([p for p in names if p.startswith('lecturas/') and p.endswith('.html')])!=6:raise ValueError('Paquete documental incompleto.')
        if any(n.startswith(('.git/','specification/phase-24/')) or 'revision-ciega' in n for n in names):raise ValueError('Archivo excluido presente en el ZIP.')
        return manifest


# Fecha de las auditorías npm, tomada del nombre de su carpeta (auditorias-AAAAMMDD).
def audit_date(policy):
    day=policy.get('auditDirectory','auditorias-20261029').removeprefix('auditorias-')
    return f'{day[:4]}-{day[4:6]}-{day[6:]}'


# Cierre técnico completo: recibo + paquete. technicalGatePassed solo es verdadero si
# ambos pasan; EP11 lo exige antes de preparar la ronda de revisión.
def verify(root,policy,archive=None):
    evidence=root/policy['evidenceRoot'];inventory=load(evidence/'MANIFIESTO.json')
    if inventory['sourceCommit']!=policy['candidateCommit'] or inventory['sourceTree']!=policy['candidateTree']:raise ValueError('Inventario de otra candidata.')
    rows=inventory['files']
    if len(rows)!=len({r['path'] for r in rows}):raise ValueError('Inventario de evidencia duplicado.')
    for row in rows:
        if not safe_path(row['path']):raise ValueError('Ruta de evidencia insegura.')
        file=evidence/row['path']
        if file.is_symlink() or not file.resolve().is_relative_to(evidence.resolve()):raise ValueError('Enlace de evidencia rechazado.')
        data=file.read_bytes()
        if len(data)!=row['bytes'] or digest(data)!=row['sha256']:raise ValueError('Evidencia alterada: '+row['path'])
    actual={p.relative_to(evidence).as_posix() for p in evidence.rglob('*') if p.is_file() and p!=evidence/'MANIFIESTO.json'}
    if actual!={r['path'] for r in rows}:raise ValueError('Evidencia sin inventariar o ausente.')
    receipt=load(evidence/'RECIBO.json');details={key:load(evidence/'raster'/f'{key}-comparacion.json') for key in policy['pdfPages']}
    errors=assess_receipt(receipt,policy,details)
    if errors:raise ValueError('\n'.join(errors))
    for index in [1,2]:
        server=load(evidence/f'clon-{index}-servidor.json')['report']
        if server.get('status')!='aprobado' or server.get('checks')!=13 or server.get('earlyDisconnects')!=20 or server.get('lateDisconnects')!=20 or server.get('remote') is not False:raise ValueError('Sonda HTTP incompleta.')
        readers=(evidence/f'clon-{index}-lecturas.log').read_text().strip()
        if readers!='EP9: seis lecturas, tres anchos, zoom de texto, estructura y teclado aprobados; sin prueba de lector de pantalla.':raise ValueError('Prueba de lecturas incompleta.')
    tree=subprocess.check_output(['git','rev-parse',policy['candidateCommit']+'^{tree}'],cwd=root,text=True).strip()
    core=subprocess.check_output(['git','show',policy['candidateCommit']+':specification/COBRIA-CORE-1.0.md'],cwd=root)
    if tree!=policy['candidateTree'] or digest(core)!=policy['coreSha256'] or digest((root/'specification/COBRIA-CORE-1.0.md').read_bytes())!=policy['coreSha256']:raise ValueError('Commit, árbol o núcleo congelado divergente.')
    for project in PROJECTS:
        audit=load(evidence/policy.get('auditDirectory','auditorias-20261029')/(project.replace('/','-')+'.json'))
        if audit.get('error') or audit.get('metadata',{}).get('vulnerabilities',{}).get('total')!=0:raise ValueError('Auditoría actual fallida: '+project)
        path=project+'/package-lock.json';original=subprocess.check_output(['git','show',policy['candidateCommit']+':'+path],cwd=root)
        if digest(original)!=digest((root/path).read_bytes()):raise ValueError('Lockfile distinto de la candidata: '+project)
    manifest=verify_archive(archive or root/policy['packagePath'],policy['packageSha256'],policy['candidateCommit'],policy['candidateTree'])
    with zipfile.ZipFile(archive or root/policy['packagePath']) as package:
        license_code=subprocess.check_output(['git','show',policy['candidateCommit']+':LICENSE-CODE.txt'],cwd=root)
        if package.read('LICENSE-CODE.txt')!=license_code:raise ValueError('Licencia de código incompleta o de otra fuente.')
    privacy=load(evidence/'PRIVACIDAD-PDF.json');members={p['path']:p for p in manifest['files']};products={p['id']:p for p in load(root/'editorial/ep9/products.json')['products']}
    if privacy.get('passed') is not True or len(privacy['products'])!=6:raise ValueError('Revisión de privacidad PDF incompleta.')
    for product in privacy['products']:
        if any(product.get(k) for k in ['personalPathInText','secretPatternInText','personalPathInMetadata','localFileLinks','embeddedFiles']):raise ValueError('Revisión de privacidad PDF fallida.')
        name='pdf/'+Path(products[product['id']]['pdf']).name
        if members[name]['sha256']!=product['sha256']:raise ValueError('Privacidad de otros bytes.')
    return {'phase':'EP10','policyVersion':policy['policyVersion'],'date':policy['date'],'status':'cierre-tecnico-local-verificado-para-candidata-documental','candidateCommit':policy['candidateCommit'],'candidateTree':tree,'technicalGatePassed':True,'githubActionsUsed':False,'remoteCiRequired':False,'remoteCiPassed':None,'cleanBuildsPassed':2,'pdfProductsCompared':7,'pdfPagesCompared':sum(policy['pdfPages'].values()),'rasterScale':650,'dependencyAuditDate':audit_date(policy),'knownVulnerabilitiesReported':0,'documentPackage':receipt['documentPackage'],'fullSourceDistributionApproved':False,'humanReviewsComplete':False,'externalReplication':False,'publicationAuthorized':False,'deploymentAuthorized':False,'currentWorkingTreeCertified':False,'nextPhase':'EP11','pending':['Revisiones humanas y con tecnología de apoyo, según EP9/EP11.','Privacidad y derechos antes de distribuir un archivo completo de fuentes e históricos.','Autorización y comprobación pública de EP12.'],'limits':policy['limits']}


def main():
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--write-state',action='store_true');parser.add_argument('--package',type=Path);args=parser.parse_args()
    try:
        result=verify(ROOT,load(ROOT/'editorial/ep10/politica-local.json'),args.package)
        if args.write_state:(ROOT/'editorial/ep10/estado.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
        print(json.dumps(result,ensure_ascii=False,indent=2))
    except (ValueError,KeyError,OSError,subprocess.CalledProcessError,zipfile.BadZipFile) as error:
        parser.exit(1,'EP10 local no verificada: '+str(error)+'\n')

if __name__=='__main__':main()
