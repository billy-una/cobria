#!/usr/bin/env python3
# Validador. Fase 40 (lo que enseña la biblioteca de informática): los nueve contratos
# ENG-028 a ENG-036 están completos y su estado coincide con sus pruebas; cada contrato
# implementado tiene manual; la fase no sale de propuesta antes de tiempo ni se declara
# validada. Orden: make verificar-fase-40.
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BASE = ROOT / "specification/phase-40"
EXPECTED = [f"ENG-{n:03d}" for n in range(28, 37)]
STATES = {"propuesto", "implementado"}
MANUALS = {
    "ENG-028": "manuales/55-escrituras-simultaneas.md",
    "ENG-029": "manuales/56-identidad-y-sesiones.md",
    "ENG-030": "manuales/57-criptografia-aplicada.md",
    "ENG-031": "manuales/58-abuso-y-controles-internos.md",
    "ENG-032": "manuales/59-cache-http-y-red.md",
    "ENG-033": "manuales/60-probar-con-personas.md",
    "ENG-034": "manuales/62-buscador-y-evaluacion.md",
    "ENG-035": "manuales/63-presupuesto-de-un-modelo.md",
    "ENG-036": "manuales/64-decidir-y-asignar.md",
}

requirements = json.loads((BASE / "requirements.json").read_text(encoding="utf-8"))
status = json.loads((BASE / "status.json").read_text(encoding="utf-8"))
readme = (BASE / "README.md").read_text(encoding="utf-8")
detail = (BASE / "REQUISITOS.md").read_text(encoding="utf-8")
errors = []

ids = [item.get("id") for item in requirements["requirements"]]
if ids != EXPECTED:
    errors.append(f"contratos esperados {EXPECTED}, encontrados {ids}")

implemented = 0
for item in requirements["requirements"]:
    for field in ("owner", "acceptance", "test", "state"):
        if not item.get(field):
            errors.append(f"{item.get('id')}: falta {field}")
    if item.get("state") not in STATES:
        errors.append(f"{item.get('id')}: estado desconocido {item.get('state')}")
    exists = (ROOT / item.get("test", "")).is_file()
    if item.get("state") == "implementado":
        implemented += 1
        if not exists:
            errors.append(f"{item['id']}: implementado sin prueba {item['test']}")
        if not (ROOT / MANUALS[item["id"]]).is_file():
            errors.append(f"{item['id']}: falta {MANUALS[item['id']]}")
        if f"## {item['id']}" not in detail:
            errors.append(f"{item['id']}: implementado sin desarrollo en REQUISITOS.md")
    elif exists:
        errors.append(f"{item['id']}: la prueba existe pero el contrato sigue propuesto")
    if item.get("id") and item["id"] not in readme:
        errors.append(f"{item['id']}: no aparece en el README")

if status.get("coreImpact") != "none":
    errors.append("la fase no puede modificar COBRIA Core")
if status.get("contracts") != len(EXPECTED) or status.get("implemented") != implemented:
    errors.append("status.json no coincide con requirements.json")
if status.get("state") not in {"proposal", "implemented-local-not-operationally-validated"}:
    errors.append(f"estado de fase no admitido: {status.get('state')}")
if status.get("state") != "proposal" and implemented != len(EXPECTED):
    errors.append("la fase no puede salir de propuesta con contratos pendientes")
if not status.get("externalPending"):
    errors.append("faltan las evidencias externas pendientes")
if not (ROOT / status.get("plan", "")).is_file():
    errors.append("falta el plan de la fase")

if errors:
    print("Fase 40 inválida:")
    for error in errors:
        print(f"- {error}")
    sys.exit(1)
print(f"Fase 40 válida: {len(EXPECTED)} contratos, {implemented} implementados, sin impacto en Core.")
