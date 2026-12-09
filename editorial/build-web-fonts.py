"""Fuentes del sitio en WOFF2: subconjunto latino y solo los ejes que el sitio usa."""
# El sitio usaba los TTF completos (presupuesto del cliente, ENG-013: 882 913 bytes de
# fuentes por ruta). Este script parte de las fuentes variables fijadas en
# editorial/fonts.json y, para cada familia del sitio:
#   1. limita los ejes a lo que usan los estilos (pesos 400-800; Bricolage con ancho y
#      tamaño óptico fijos);
#   2. conserva solo los caracteres latinos que el sitio necesita (UNICODES);
#   3. comprime en WOFF2 con woff2_compress (Homebrew: brew install woff2).
# Escribe sitio/public/fonts/*-web.woff2, sitio/public/fonts/fonts.css y el registro
# editorial/fonts-web.json con tamaño y huella. Los TTF siguen para el libro y las lecturas.
# Uso: output/tools/pc7-fonts/bin/python3 editorial/build-web-fonts.py
# (requiere fontTools, ver editorial/font-build-requirements.txt).
import hashlib
import json
import shutil
import subprocess
import tempfile
from pathlib import Path
import fontTools
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parents[1]
TARGET = ROOT / 'sitio/public/fonts'
# Latín básico y Latin-1 (incluye á é í ó ú ñ ü ¿ ¡ « »), puntuación general (rayas,
# comillas tipográficas, puntos suspensivos), flechas, euro, marca, menos y casillas.
UNICODES = ('U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,'
            'U+2000-206F,U+20AC,U+2122,U+2190-21FF,U+2212,U+2215,U+2713,U+2717,U+FEFF,U+FFFD')
# familia CSS, archivo variable de origen, límites de ejes, rango de peso declarado.
FAMILIES = [
    ('Manrope', 'Manrope-variable.ttf', {'wght': (400, 800)}, '400 800'),
    # Bricolage se fija en su tamaño óptico por omisión (96): el eje opsz casi duplica el
    # archivo (84 KB frente a 46 KB) y el sitio la usa en títulos grandes.
    ('Bricolage Grotesque', 'BricolageGrotesque-variable.ttf', {'wght': (400, 800), 'wdth': 100, 'opsz': 96}, '400 800'),
    ('COBRIA Mono', 'RobotoMono-variable.ttf', {'wght': (400, 700)}, '400 700'),
]

def build():
    if not shutil.which('woff2_compress'):
        raise SystemExit('Falta woff2_compress (brew install woff2).')
    records, faces = [], []
    with tempfile.TemporaryDirectory() as tmp:
        for family, source, axes, weights in FAMILIES:
            font = instantiateVariableFont(TTFont(ROOT / 'libro-cobria/fonts' / source), axes, inplace=False)
            # Se guarda y se vuelve a abrir: el subconjunto falla sobre tablas variables
            # que el instanciador dejó a medio cargar.
            instanced = Path(tmp) / 'instancia.ttf'
            font.recalcTimestamp = False
            font.save(instanced)
            font = TTFont(instanced)
            options = subset.Options()
            options.layout_features = ['*']
            options.name_IDs = ['*']
            options.notdef_outline = True
            options.recalc_timestamp = False
            subsetter = subset.Subsetter(options)
            subsetter.populate(unicodes=subset.parse_unicodes(UNICODES))
            subsetter.subset(font)
            font.recalcTimestamp = False
            name = source.replace('-variable.ttf', '-web')
            ttf = Path(tmp) / f'{name}.ttf'
            font.save(ttf)
            subprocess.run(['woff2_compress', str(ttf)], check=True, capture_output=True)
            data = (Path(tmp) / f'{name}.woff2').read_bytes()
            (TARGET / f'{name}.woff2').write_bytes(data)
            records.append({'file': f'{name}.woff2', 'family': family, 'origin': source, 'axes': {k: list(v) if isinstance(v, tuple) else v for k, v in axes.items()},
                            'unicodes': UNICODES, 'bytes': len(data), 'sha256': hashlib.sha256(data).hexdigest()})
            quoted = f"'{family}'" if ' ' in family else family
            faces.append(f"@font-face{{font-family:{quoted};src:url('/fonts/{name}.woff2') format('woff2');font-weight:{weights};font-display:swap;unicode-range:{UNICODES}}}")
    css = ('/* Generado por editorial/build-web-fonts.py: no editar a mano. Tipografías del propio sitio en WOFF2,\n'
           '   subconjunto latino y solo los pesos usados. Licencia SIL OFL junto a cada TTF de origen. */\n' + '\n'.join(faces) + '\n')
    (TARGET / 'fonts.css').write_text(css)
    (ROOT / 'editorial/fonts-web.json').write_text(json.dumps({'license': 'OFL-1.1', 'generator': f'fontTools {fontTools.__version__} + woff2_compress',
        'source': 'editorial/fonts.json', 'files': records}, indent=2, ensure_ascii=False) + '\n')
    for r in records:
        print(f"{r['file']}: {r['bytes']} bytes")

build()
