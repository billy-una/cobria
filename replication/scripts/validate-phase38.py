#!/usr/bin/env python3
# Validador. Fase 38 (operación de negocio): los ocho contratos ENG-015 a ENG-022 están
# completos y su estado coincide con sus pruebas. Orden: make verificar-fase-38.
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BASE = ROOT / "specification/phase-38"
EXPECTED = [f"ENG-{n:03d}" for n in range(15, 23)]
STATES = {"propuesto", "implementado"}

requirements = json.loads((BASE / "requirements.json").read_text(encoding="utf-8"))
status = json.loads((BASE / "status.json").read_text(encoding="utf-8"))
readme = (BASE / "README.md").read_text(encoding="utf-8")
errors = []

ids = [item.get("id") for item in requirements["requirements"]]
if ids != EXPECTED:
    errors.append(f"contratos esperados {EXPECTED}, encontrados {ids}")

implemented = 0
for item in requirements["requirements"]:
    # Cada contrato necesita responsable, aceptación, prueba prevista y un estado conocido.
    for field in ("owner", "acceptance", "test", "state"):
        if not item.get(field):
            errors.append(f"{item.get('id')}: falta {field}")
    if item.get("state") not in STATES:
        errors.append(f"{item.get('id')}: estado desconocido {item.get('state')}")
    exists = (ROOT / item.get("test", "")).is_file()
    # Un contrato implementado exige su prueba; uno propuesto no puede tenerla sin declararlo.
    if item.get("state") == "implementado":
        implemented += 1
        if not exists:
            errors.append(f"{item['id']}: implementado sin prueba {item['test']}")
    elif exists:
        errors.append(f"{item['id']}: la prueba existe pero el contrato sigue propuesto")
    if item.get("id") and item["id"] not in readme:
        errors.append(f"{item['id']}: no aparece en el README")

if status.get("coreImpact") != "none":
    errors.append("la fase no puede modificar COBRIA Core")
if status.get("contracts") != len(EXPECTED) or status.get("implemented") != implemented:
    errors.append("status.json no coincide con requirements.json")
# La fase solo deja de ser propuesta cuando todos los contratos están implementados,
# y nunca se declara validada en operación: eso exige evidencia externa.
if status.get("state") not in {"proposal", "implemented-local-not-operationally-validated"}:
    errors.append(f"estado de fase no admitido: {status.get('state')}")
if status.get("state") != "proposal" and implemented != len(EXPECTED):
    errors.append("la fase no puede salir de propuesta con contratos pendientes")
if not status.get("externalPending"):
    errors.append("faltan las evidencias externas pendientes")
if not (ROOT / status.get("plan", "")).is_file():
    errors.append("falta el plan de la fase")
# Decisión de Billy (8-12-2026): la facturación electrónica de Costa Rica queda fuera.
if not any("facturación electrónica" in item for item in status.get("excluded", [])):
    errors.append("status.json debe declarar la exclusión de la facturación electrónica")

if errors:
    print("Fase 38 inválida:\n- " + "\n- ".join(errors))
    sys.exit(1)
print(f"Fase 38 válida: {len(EXPECTED)} contratos, {implemented} implementados, sin impacto en Core.")
