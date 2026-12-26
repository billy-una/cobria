"""Busca identificadores del tercer sistema retirado (PC-9) por su huella.

Compara la huella SHA-256 de cada palabra y de cada par de palabras consecutivas del
texto con editorial/pc9/huellas.json, sin escribir los identificadores. Recorre los
archivos rastreados por Git, salvo los registros históricos que PC-9 conserva.
"""
import hashlib, json, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
# Registros históricos sellados que PC-9 conserva por decisión de Billy (1-12-2026).
KEEP = ('editorial/historico/', 'editorial/ep10/evidencia/', 'editorial/ep12/evidencia/', 'editorial/pc9/huellas.json')
# C0 y el registro RC2 se redactaron el 26-12-2026, también por decisión de Billy: ya se revisan.
TOKEN = re.compile(r"[0-9a-záéíóúñü][0-9a-záéíóúñü._/-]*", re.I)


# Devuelve los prefijos de huella de cada palabra, parte de ruta o par de palabras
# cuya SHA-256 figura en `wanted`; así se detectan sin escribirlos.
def hits(text, wanted):
    words = [w.lower().strip('./-_') for w in TOKEN.findall(text)]
    found = set()
    for i, word in enumerate(words):
        for candidate in [word, *word.split('/'), (word + ' ' + words[i + 1]) if i + 1 < len(words) else '']:
            if candidate and hashlib.sha256(candidate.encode()).hexdigest() in wanted:
                found.add(hashlib.sha256(candidate.encode()).hexdigest()[:12])
    return found


# Recorre los archivos rastreados y no ignorados (salvo KEEP) y cuenta coincidencias.
# Con --strict sale con 1 si encuentra alguna.
def main():
    wanted = set(json.loads((ROOT / 'editorial/pc9/huellas.json').read_text())['sha256'])
    names = subprocess.check_output(['git', 'ls-files', '-z', '--cached', '--others', '--exclude-standard'], cwd=ROOT).decode().split('\0')
    report = {}
    for name in names:
        if not name or name.startswith(KEEP) or not (ROOT / name).is_file():
            continue
        found = hits(name, wanted)
        try:
            found |= hits((ROOT / name).read_text(encoding='utf-8'), wanted)
        except (UnicodeDecodeError, OSError):
            pass
        if found:
            report[name] = sorted(found)
    for name, found in sorted(report.items()):
        print(f'{name}: {len(found)}')
    print(f'PC-9: {len(report)} archivos con identificadores del tercer sistema.')
    return 1 if report and '--strict' in sys.argv else 0


if __name__ == '__main__':
    sys.exit(main())
