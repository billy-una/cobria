"""Comprueba un paquete de evaluación sin modificarlo.

Acredita integridad técnica de bytes. No acredita aprobación, consentimiento ni revisión.
"""
import argparse
import hashlib
import json
from pathlib import Path
import sys
import zipfile


def sha(data):return hashlib.sha256(data).hexdigest()


def verify_packet(path,expected):
    data=path.read_bytes();problems=[]
    if sha(data)!=expected['sha256']:problems.append(f'{path.name}: huella distinta')
    if len(data)!=expected['bytes']:problems.append(f'{path.name}: tamaño distinto')
    with zipfile.ZipFile(path) as bundle:
        if bundle.testzip():problems.append(f'{path.name}: entrada dañada')
        names=bundle.namelist()
        if len(names)!=len(set(names)):problems.append(f'{path.name}: entradas repetidas')
        manifest=json.loads(bundle.read('MANIFIESTO.json'));declared={item['path']:item for item in manifest['files']}
        for name in sorted(set(names)-set(declared)-{'MANIFIESTO.json'}):problems.append(f'{path.name}: entrada no declarada {name}')
        for name,item in declared.items():
            if name not in names:problems.append(f'{path.name}: falta {name}');continue
            content=bundle.read(name)
            if sha(content)!=item['sha256'] or len(content)!=item['bytes']:problems.append(f'{path.name}: contenido distinto {name}')
        if len(names)!=expected['files']:problems.append(f'{path.name}: cantidad de archivos distinta')
    return problems


def verify_folder(folder,record):
    """Devuelve la lista de problemas; vacía significa integridad técnica, nada más."""
    problems=[]
    if record['planApproved'] or record['participantsRecruited'] or record['sessionsPerformed']:
        problems.append('El registro declara aprobación, participantes o sesiones: este comprobador no puede acreditarlo')
    receipt=folder/'RECIBO.json'
    if not receipt.is_file() or json.loads(receipt.read_text())!=record:problems.append('RECIBO.json no coincide con el registro')
    for item in record['packets']:
        path=folder/item['path']
        if path.is_file():problems+=verify_packet(path,item)
        else:problems.append(f"Falta {item['path']}")
    return problems


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--folder',type=Path,required=True);parser.add_argument('--record',type=Path,required=True);args=parser.parse_args()
    found=verify_folder(args.folder,json.loads(args.record.read_text()))
    print('\n'.join(found) if found else f'Integridad técnica correcta: {args.folder.name}. No acredita aprobación ni consentimiento.')
    sys.exit(1 if found else 0)
