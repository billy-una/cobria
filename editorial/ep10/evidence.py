"""Reúne la evidencia EP10 de una reconstrucción por commit, sin aprobar ni publicar.

Uso: python3 editorial/ep10/evidence.py --run output/review/ep10/<marca>

Lee el recibo de una ejecución de `candidate.py --commit`, comprueba que ambas
construcciones y comparaciones pasaron, rehace el ZIP documental desde el clon 1
para que su manifiesto identifique commit y árbol, repite las cuatro auditorías
de dependencias, revisa los seis PDF públicos y escribe una carpeta nueva en
editorial/ep10/evidencia/<sha corto>/ con su MANIFIESTO.json. No sobrescribe
evidencia existente ni cambia la política local: eso es una decisión aparte.
"""
from pathlib import Path
from datetime import datetime
import argparse
import hashlib
import json
import re
import shutil
import subprocess
import sys
import zipfile
from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))
import candidate  # noqa: E402

PROJECTS = ['replication', 'sitio', 'libro-cobria', 'replication/qa']
PERSONAL = re.compile(r'/(?:Users|Volumes)/[A-Za-z0-9][A-Za-z0-9 _.-]{1,}/')


def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def write(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n')


def git(args, cwd=ROOT):
    return subprocess.check_output(['git', *args], cwd=cwd, text=True).strip()


# Revisa un PDF ya construido: rutas personales, secretos, enlaces a archivos locales y
# archivos incrustados. Devuelve los problemas encontrados para el informe.
def pdf_privacy(data, key, pdf_id):
    from io import BytesIO
    reader = PdfReader(BytesIO(data))
    text = ' '.join((page.extract_text() or '') for page in reader.pages)
    metadata = ' '.join(str(v) for v in (reader.metadata or {}).values())
    links = 0
    for page in reader.pages:
        for annotation in page.get('/Annots') or []:
            action = annotation.get_object().get('/A') or {}
            uri = str(action.get('/URI', '')) if hasattr(action, 'get') else ''
            if uri.startswith('file:') or action.get('/S') == '/Launch':
                links += 1
    names = reader.trailer['/Root'].get('/Names') or {}
    return {'id': pdf_id, 'pages': len(reader.pages),
            'personalPathInText': bool(PERSONAL.search(text)),
            'secretPatternInText': bool(candidate.SECRET.search(text.encode())),
            'personalPathInMetadata': bool(PERSONAL.search(metadata)),
            'localFileLinks': links, 'embeddedFiles': '/EmbeddedFiles' in names,
            'sha256': hashlib.sha256(data).hexdigest()}


# Copia a editorial/ep10/evidencia/<commit> la evidencia de una reconstrucción por
# commit ya verificada (recibo, huellas, privacidad de cada PDF). No sobrescribe una
# carpeta existente ni decide la aprobación.
def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--run', type=Path, required=True)
    args = parser.parse_args()
    run = (ROOT / args.run).resolve() if not args.run.is_absolute() else args.run
    receipt = json.loads((run / 'RECIBO.json').read_text())
    commit = receipt.get('sourceCommit') or receipt['snapshotCommit']
    if not receipt.get('commitMode') or receipt.get('snapshotCommit') != commit:
        raise SystemExit('Solo se reúne evidencia de una reconstrucción por commit.')
    if receipt.get('status') != 'verificada-localmente-pendiente-revision-de-distribucion':
        raise SystemExit('La ejecución no terminó verificada.')
    tree = git(['rev-parse', commit + '^{tree}'])
    evidence = ROOT / 'editorial/ep10/evidencia' / commit[:7]
    if evidence.exists():
        raise SystemExit('La carpeta de evidencia ya existe; no se sobrescribe: ' + str(evidence))
    clone = run / 'clone-1'
    if git(['rev-parse', 'HEAD'], clone) != commit:
        raise SystemExit('El clon 1 no está en el commit del recibo.')

    # ZIP documental con identidad de commit y árbol en su manifiesto.
    package_dir = run / 'paquete-identificado'
    package_dir.mkdir(exist_ok=False)
    shutil.copyfile(run / 'SBOM.cdx.json', package_dir / 'SBOM.cdx.json')
    products = json.loads((clone / 'editorial/ep9/products.json').read_text())['products']
    report = {'snapshotCommit': commit, 'sourceCommit': commit, 'sourceTree': tree,
              'date': receipt['date'], 'commitMode': True}
    package = candidate.document_package(clone, package_dir, report, products)

    evidence.mkdir(parents=True)
    corrected = dict(receipt, sourceCommit=commit, sourceTree=tree)
    corrected['packageMetadataCorrection'] = {
        'reason': 'Identificar commit y árbol reconstruidos en el manifiesto del ZIP. No cambian PDF ni lectores.',
        'supersededPackageSha256': receipt['documentPackage']['sha256'],
        'package': package}
    write(evidence / 'RECIBO.json', corrected)
    for name in ['SBOM.cdx.json', 'audit-libro-cobria.log', 'audit-replication-qa.log',
                 'audit-replication.log', 'audit-sitio.log', 'clon-1-lecturas.log', 'clon-2-lecturas.log']:
        shutil.copyfile(run / name, evidence / name)
    for item in products:
        shutil.copyfile(run / (item['id'] + '-comparacion.json') if (run / (item['id'] + '-comparacion.json')).exists()
                        else run / 'raster' / (item['id'] + '-comparacion.json'),
                        (evidence / 'raster').mkdir(exist_ok=True) or evidence / 'raster' / (item['id'] + '-comparacion.json'))
    for index in [1, 2]:
        log = run / f'clon-{index}-servidor.log'
        lines = [line for line in log.read_text().splitlines() if line.startswith('{')]
        server = json.loads(lines[-1])
        server.pop('site', None)
        write(evidence / f'clon-{index}-servidor.json', {
            'sourceFileSha256': sha(log), 'omittedFields': ['site'],
            'reason': 'La ruta absoluta del equipo no forma parte de la evidencia pública necesaria. Original conservado en '
                      + str(run.relative_to(ROOT)) + '.',
            'report': server})

    stamp = datetime.now().strftime('%Y%m%d')
    audits = evidence / ('auditorias-' + stamp)
    for project in PROJECTS:
        result = subprocess.run(['npm', 'audit', '--package-lock-only', '--json', '--prefix', project],
                                cwd=clone, capture_output=True, text=True)
        data = json.loads(result.stdout)
        write(audits / (project.replace('/', '-') + '.json'), data)
        if data.get('error') or data.get('metadata', {}).get('vulnerabilities', {}).get('total') != 0:
            raise SystemExit('Auditoría con vulnerabilidades: ' + project)

    privacy = []
    with zipfile.ZipFile(ROOT / package['path']) as archive:
        for item in products:
            if item['id'] == 'ciega':
                continue
            privacy.append(pdf_privacy(archive.read('pdf/' + Path(item['pdf']).name), 'pdf', item['id']))
    passed = not any(p[k] for p in privacy for k in
                     ['personalPathInText', 'secretPatternInText', 'personalPathInMetadata', 'localFileLinks', 'embeddedFiles'])
    write(evidence / 'PRIVACIDAD-PDF.json', {
        'sourceCommit': commit, 'scope': 'seis-PDF-publicos-texto-metadatos-enlaces-y-adjuntos',
        'automatedOnly': True, 'products': privacy, 'passed': passed,
        'limitations': 'No acredita consentimiento de terceros, derechos ni ausencia de todos los datos sensibles posibles.'})

    files = sorted(p for p in evidence.rglob('*') if p.is_file())
    write(evidence / 'MANIFIESTO.json', {
        'kind': 'evidencia-local-preservada-no-revision-independiente', 'sourceCommit': commit, 'sourceTree': tree,
        'originalOutput': str(run.relative_to(ROOT)), 'auditDirectory': audits.name,
        'files': [{'path': p.relative_to(evidence).as_posix(), 'bytes': p.stat().st_size, 'sha256': sha(p)} for p in files]})
    print(json.dumps({'evidence': str(evidence.relative_to(ROOT)), 'package': package, 'privacyPassed': passed,
                      'auditDirectory': audits.name, 'files': len(files)}, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
