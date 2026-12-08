"""Entrega autónoma de la construcción congelada y contraste del archivo nativo."""
import argparse
import copy
import json
import shutil
import tarfile
from pathlib import Path
from publication import canonical, sha, safe, verify_plan, verify_local_assets


# Copia la construcción congelada (dist/) a una carpeta nueva, autónoma, con su
# configuración de alojamiento, el plan nativo con huellas recalculadas, build.mjs,
# README y licencias. No despliega.
def export(site, target, plan_path):
    plan = verify_plan(plan_path)
    verify_local_assets(site, plan)
    if target.exists():
        raise ValueError('La salida debe ser nueva; no se reemplaza fuente existente')
    config = json.loads((site / '.openai/hosting.json').read_text())
    if config.get('d1') is not None or config.get('r2') is not None:
        raise ValueError('Esta exportación no admite enlaces activos de almacenamiento')
    # Preservar los campos del alojamiento anterior, incluida la ausencia de D1.
    config['d1'] = None
    config['r2'] = None
    if config['project_id'] != plan['projectIdDeclaredInSource']:
        raise ValueError('Proyecto distinto')
    target.mkdir(parents=True)
    shutil.copytree(site / 'dist', target / 'publication-bundle')
    metadata = (json.dumps(config, indent=2) + '\n').encode()
    (target / '.openai').mkdir()
    (target / '.openai/hosting.json').write_bytes(metadata)
    (target / 'publication-bundle/.openai/hosting.json').write_bytes(metadata)
    native = copy.deepcopy(plan)
    native.pop('planDigest')
    native['basePayloadDigest'] = plan['payloadDigest']
    native['kind'] = 'entrega-autonoma-construida-desde-candidata-congelada'
    native['metadataNormalization'] = 'Se conserva d1=null; client y server no cambian.'
    for row in native['assetInventory']:
        if row['path'] == '.openai/hosting.json':
            row.update(bytes=len(metadata), sha256=sha(metadata))
    native['payloadDigest'] = sha(canonical(native['assetInventory']))
    native['planDigest'] = sha(canonical(native))
    (target / 'PLAN-NATIVO.json').write_text(json.dumps(native, ensure_ascii=False, indent=2)+'\n')
    shutil.copyfile(Path(__file__).with_name('native-build.mjs'), target / 'build.mjs')
    (target / 'package.json').write_text(json.dumps({'name':'cobria-entrega-autonoma', 'version':plan.get('release','ecosistema-1.0.0-rc2').removeprefix('ecosistema-'), 'private':True, 'type':'module', 'scripts':{'build':'node build.mjs'}, 'engines':{'node':'>=22.13.0'}}, indent=2)+'\n')
    (target / '.gitignore').write_text('dist/\nnode_modules/\n')
    (target / 'README.md').write_text('''# COBRIA: espejo autónomo de publicación\n\nPropuesta independiente, candidata educativa no estable y preprint.\n\nEste repositorio transporta la construcción congelada del repositorio canónico\nhttps://github.com/billy-una/cobria, commit '''+plan['candidateCommit']+'''.\nNo sustituye sus fuentes ni demuestra una recompilación independiente del código.\nLa reconstrucción desde fuentes se verifica en EP10 del repositorio canónico.\n\n`npm run build` verifica y copia el artefacto a dist, sin instalaciones, red,\nPython, Ghostscript ni carpetas externas. Incluye seis PDF, sus lectores y\nmanifest.json. PLAN-NATIVO.json fija cada archivo por SHA-256 y vincula los PDF\na los originales editoriales. No editar la carga manualmente: exportar otra\ncandidata desde el repositorio canónico y repetir las comprobaciones.\n\nLa configuración conserva la identidad del sitio existente y sus enlaces nulos\nde almacenamiento. La exportación no despliega ni autoriza publicación.\nLas revisiones humanas de EP11 siguen pendientes.\n''')
    for name in ('LICENSE', 'LICENSE-CODE.txt', 'LICENSE-CONTENT.md', 'LICENSES.md'):
        shutil.copyfile(site.parent / name, target / name)
    return native


# Contrasta el .tar que produjo la construcción nativa con el inventario del plan:
# solo rutas dentro de dist/, sin duplicados ni archivos especiales, y cada archivo
# con su tamaño y huella.
def verify_archive(archive, plan):
    expected = {row['path']: row for row in plan['assetInventory']}
    seen = set()
    with tarfile.open(archive, 'r:*') as bundle:
        for member in bundle:
            name = member.name.rstrip('/')
            if not safe(name) or not (name == 'dist' or name.startswith('dist/')):
                raise ValueError('Ruta fuera de dist')
            if member.isdir():
                continue
            if not member.isfile():
                raise ValueError('Archivo especial en entrega')
            relative = name[len('dist/'):]
            if relative in seen or relative not in expected:
                raise ValueError('Archivo duplicado o inesperado')
            row = expected[relative]
            if member.size != row['bytes']:
                raise ValueError('Tamaño incorrecto')
            data = bundle.extractfile(member).read()
            if sha(data) != row['sha256']:
                raise ValueError('Huella incorrecta')
            seen.add(relative)
    if seen != set(expected):
        raise ValueError('Entrega incompleta')
    return {'archiveSha256':sha(archive.read_bytes()),'archiveBytes':archive.stat().st_size,'filesVerified':len(seen),'payloadDigest':plan['payloadDigest'],'candidateCommit':plan['candidateCommit'],'documentPackageSha256':plan['documentPackageSha256'],'published':False}


if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    subs=parser.add_subparsers(dest='command',required=True)
    p=subs.add_parser('exportar');p.add_argument('--site',type=Path,required=True);p.add_argument('--target',type=Path,required=True);p.add_argument('--plan',type=Path,required=True)
    p=subs.add_parser('verificar');p.add_argument('--archive',type=Path,required=True);p.add_argument('--plan',type=Path,required=True);p.add_argument('--output',type=Path,required=True)
    args=parser.parse_args()
    if args.command=='exportar':
        result=export(args.site,args.target,args.plan)
        print(json.dumps({'payloadDigest':result['payloadDigest'],'files':len(result['assetInventory'])}))
    else:
        result=verify_archive(args.archive,verify_plan(args.plan))
        with args.output.open('x') as file:json.dump(result,file,ensure_ascii=False,indent=2);file.write('\n')
        print(json.dumps(result))
