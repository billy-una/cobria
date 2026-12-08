"""Prepara otra candidata; nunca modifica la versión 19 ni despliega."""
import argparse
import json
import shutil
from pathlib import Path
from publication import verify_plan,verify_local_assets,sha,canonical


# Crea una candidata corregida en una carpeta nueva: mueve PDF, lecturas y manifiesto a
# rutas por huella (/_cobria-assets/<sha>.bin) servidas por el Worker de
# asset-delivery.mjs, envuelve el servidor original y vuelve a sellar el plan.
def prepare(source,target):
    plan=verify_plan(source/'PLAN-NATIVO.json')
    verify_local_assets(source,plan)
    original=source/'publication-bundle'
    if any(p.is_symlink() for p in original.rglob('*')):raise ValueError('Enlace en fuente de entrega')
    inventory=[{'path':p.relative_to(original).as_posix(),'bytes':p.stat().st_size,'sha256':sha(p.read_bytes())} for p in sorted(original.rglob('*')) if p.is_file()]
    if inventory!=plan['assetInventory']:raise ValueError('La fuente de entrega difiere del plan')
    if target.exists():raise ValueError('La salida debe ser nueva')
    shutil.copytree(source,target,ignore=shutil.ignore_patterns('.git','dist','node_modules'))
    bundle=target/'publication-bundle';server=bundle/'server';client=bundle/'client'
    # Las ocho redirecciones ya son autoritativas en el Worker. Evitar que
    # el servicio estático las intercepte con una política de caché distinta.
    (client/'_redirects').unlink()
    aliases={}
    routes=[(p['href'],'application/pdf') for p in plan['downloadManifest']['items']]
    routes += [(p,'text/html; charset=utf-8') for p in plan['readers']]
    routes += [('/downloads/manifest.json','application/json')]
    plan['downloadManifestBytes']=next(row['bytes'] for row in plan['assetInventory'] if row['path']=='client/downloads/manifest.json')
    for route,media in routes:
        file=client/route.lstrip('/');data=file.read_bytes()
        storage='/_cobria-assets/'+sha(data)+'.bin'
        dest=client/storage.lstrip('/');dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(data)
        aliases[route]={'storagePath':storage,'mediaType':media}
        file.unlink()
    if (server/'application.js').exists():raise ValueError('La carga ya estaba adaptada')
    (server/'index.js').rename(server/'application.js')
    wrapper=Path(__file__).with_name('asset-delivery.mjs').read_bytes()
    (server/'index.js').write_bytes(wrapper)
    (server/'asset-aliases.js').write_text('export default '+json.dumps(aliases,ensure_ascii=False,indent=2)+';\n')
    plan.pop('planDigest')
    plan['basePayloadDigest']=plan['payloadDigest']
    plan['readerCacheControl']='no-cache, no-transform'
    plan['kind']='candidata-corregida-entrega-documental-por-worker'
    plan['metadataNormalization']='Se mantienen los metadatos de la candidata anterior.'
    plan['deliveryCorrection']={'status':'prepared-not-authorized-for-publication','immutableVersion19Replaced':False,'requiresNewSavedVersion':True,'wrapperSha256':sha(wrapper),'routes':aliases,'scientificDocumentsChanged':False,'redirectAuthority':'Worker; se elimina el _redirects estático duplicado','reason':'Evitar entrega estática directa, normalización HTML e inyección de JavaScript de la CDN en los lectores verificados por SHA-256.'}
    plan['assetInventory']=[{'path':p.relative_to(bundle).as_posix(),'bytes':p.stat().st_size,'sha256':sha(p.read_bytes())} for p in sorted(bundle.rglob('*')) if p.is_file()]
    plan['payloadDigest']=sha(canonical(plan['assetInventory']));plan['planDigest']=sha(canonical(plan))
    (target/'PLAN-NATIVO.json').write_text(json.dumps(plan,ensure_ascii=False,indent=2)+'\n')
    with (target/'README.md').open('a') as file:file.write('\n## Corrección posterior al contraste de la versión 19\n\nLa versión 19 falló 13 comprobaciones en el alojamiento y fue revertida.\nEsta carga conserva los PDF y lectores por SHA-256, pero traslada su almacenamiento\ny adapta ASSETS para aplicar el contrato HTTP a través del Worker.\nExige una nueva versión y una autorización que corresponda a su nueva huella.\nNo se presenta como la versión 19 ni como una publicación ya aprobada.\n')
    return plan


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source',type=Path,required=True);parser.add_argument('--target',type=Path,required=True)
    args=parser.parse_args();plan=prepare(args.source,args.target)
    print(json.dumps({'payloadDigest':plan['payloadDigest'],'files':len(plan['assetInventory']),'publicationAuthorized':False}))
