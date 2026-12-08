#!/usr/bin/env python3
# Validador. Fase 21: el piloto quedó retirado por PC-9 sin identificadores del tercer sistema.
# Orden: make verificar-fase-21.
"""Valida que el piloto de la fase 21 está retirado conforme a PC-9."""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BASE = ROOT / 'specification/phase-21'
sys.path.insert(0, str(ROOT / 'editorial/pc9'))
from check import hits  # noqa: E402

errors = []
status = json.loads((BASE / 'status.json').read_text(encoding='utf-8'))
if status.get('state') != 'retired-pc9' or status.get('operationallyValidated') != 0:
    errors.append('la fase 21 no consta como retirada por PC-9')
expected = {'README.md', 'RUBRICA-DE-ADOPCION.md', 'BRECHAS-Y-SIGUIENTE-PASO.md', 'status.json'}
present = {p.name for p in BASE.iterdir() if p.is_file()}
if present != expected:
    errors.append(f'archivos inesperados o ausentes: {sorted(present ^ expected)}')
wanted = set(json.loads((ROOT / 'editorial/pc9/huellas.json').read_text())['sha256'])
for name in sorted(present):
    if hits((BASE / name).read_text(encoding='utf-8'), wanted):
        errors.append(f'{name}: contiene identificadores del sistema retirado')
if 'retirado' not in (BASE / 'README.md').read_text(encoding='utf-8'):
    errors.append('README sin declaración de retiro')
if errors:
    print('Fase 21 inválida:'); print('\n'.join(f'- {e}' for e in errors)); sys.exit(1)
print('Fase 21 válida: piloto retirado por PC-9, rúbrica general conservada y sin identificadores del sistema retirado.')
