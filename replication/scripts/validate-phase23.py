#!/usr/bin/env python3
# Validador. Fase 23: comparación de transferencia en dos proyectos con informes deterministas y
# sin afirmaciones operacionales.
# Orden: make verificar-fase-23.
"""Valida la comparación de transferencia Engineering en dos proyectos (PC-9 retiró el tercero)."""
import json, subprocess, tempfile, sys
from pathlib import Path
from frozen_project import frozen_project
ROOT=Path(__file__).resolve().parents[2]; BASE=ROOT/'specification/phase-23'
projects={'crmhotel':ROOT.parent/'CRMHOTEL_NUEVO','bshandball':ROOT.parent/'BSHandball'}
errors=[]; expected={f'ENG-{i:03d}' for i in range(1,9)}
status=json.loads((BASE/'status.json').read_text()); comparison=json.loads((BASE/'comparison.json').read_text())
if status.get('state')!='implemented-and-executed-local': errors.append('estado incorrecto')
if comparison.get('summary')!={'projects':2,'contracts':8,'operationallyValidated':0}: errors.append('resumen inesperado')
if len({item.get('commit') for item in comparison.get('projects',[])})!=2: errors.append('commits no distintos')
if {item.get('id') for item in comparison.get('contracts',[])}!=expected: errors.append('faltan contratos')
with tempfile.TemporaryDirectory() as directory:
  fresh=[]
  for name,repo in projects.items():
    manifest=BASE/f'adoption-manifest.{name}.json'; report=BASE/f'report.{name}.json'; target=Path(directory)/f'{name}.json'
    data=json.loads(manifest.read_text())
    if len(data.get('project',{}).get('expectedCommit',''))!=40: errors.append(f'commit no congelado: {name}')
    if {item.get('id') for item in data.get('contracts',[])}!=expected: errors.append(f'manifiesto incompleto: {name}')
    try:
      with frozen_project(repo, data['project']['repository'], data['project']['expectedCommit']) as source:
        run=subprocess.run(['node','replication/scripts/assess-engineering-manifest.mjs','--project',str(source),'--manifest',str(manifest),'--output',str(target)],cwd=ROOT,capture_output=True,text=True)
    except RuntimeError as error:
      errors.append(str(error)); continue
    if run.returncode: errors.append(run.stderr or run.stdout); continue
    regenerated=json.loads(target.read_text()); fresh.append(target)
    if regenerated!=json.loads(report.read_text()): errors.append(f'informe no reproducible: {name}')
    if regenerated.get('summary',{}).get('operationallyValidated')!=0: errors.append(f'afirmación operacional: {name}')
  if len(fresh)==2:
    target=Path(directory)/'comparison.json'
    run=subprocess.run(['node','replication/scripts/compare-engineering-transfer.mjs','--reports',','.join(map(str,fresh)),'--output',str(target)],cwd=ROOT,capture_output=True,text=True)
    if run.returncode: errors.append(run.stderr or run.stdout)
    elif json.loads(target.read_text())!=comparison: errors.append('comparación no reproducible')
tests=subprocess.run(['node','--test','tests/phase23-engineering-transfer.test.mjs'],cwd=ROOT/'replication',capture_output=True,text=True)
if tests.returncode: errors.append(tests.stdout+tests.stderr)
roadmap=(ROOT/'manuales/11-estado-y-roadmap-integral.md').read_text(); site=(ROOT/'editorial/pedagogy.json').read_text(); book=(ROOT/'libro-cobria/build-book.mjs').read_text()
if 'Fase 23 — Comparación de transferencia' not in roadmap: errors.append('roadmap sin fase 23')
if 'Dos proyectos, una misma rúbrica' not in site: errors.append('sitio sin fase 23')
if 'Comparar sin clasificar' not in book: errors.append('libro sin fase 23')
if errors: print('Fase 23 inválida:\n'+'\n'.join(f'- {e}' for e in errors)); sys.exit(1)
print('Fase 23 válida: 2 repositorios, 8 contratos, informes deterministas y 0 afirmaciones operacionales.')
