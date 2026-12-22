#!/usr/bin/env python3
# Validador. Fase 39 (medir, experimentar y predecir): los cinco contratos
# ENG-023 a ENG-027 están completos y su estado coincide con sus pruebas; cada contrato
# implementado tiene manual y práctica en el área de IA, y la procedencia nombra los
# libros; la fase no sale de propuesta antes de tiempo ni se declara
# validada. Orden: make verificar-fase-39.
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BASE = ROOT / "specification/phase-39"
EXPECTED = [f"ENG-{n:03d}" for n in range(23, 28)]
STATES = {"propuesto", "implementado"}
MANUALS = {
    "ENG-023": "manuales/49-medir-el-negocio.md",
    "ENG-024": "manuales/50-experimentos-de-producto.md",
    "ENG-025": "manuales/51-pronosticar-la-demanda.md",
    "ENG-026": "manuales/52-modelo-predictivo-de-punta-a-punta.md",
    "ENG-027": "manuales/53-vigilar-un-modelo.md",
}

requirements = json.loads((BASE / "requirements.json").read_text(encoding="utf-8"))
status = json.loads((BASE / "status.json").read_text(encoding="utf-8"))
readme = (BASE / "README.md").read_text(encoding="utf-8")
detail_path = BASE / "REQUISITOS.md"
detail = detail_path.read_text(encoding="utf-8") if detail_path.is_file() else ""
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

# Libro y sitio (decisión D6): una práctica por contrato dentro del área de analítica e IA,
# el manual 54 como práctica sin contrato y la procedencia que nombra los tres libros.
PRACTICES = {"ENG-023": "OP27", "ENG-024": "OP28", "ENG-025": "OP29", "ENG-026": "OP30", "ENG-027": "OP31"}
curriculum = json.loads((ROOT / "editorial/curriculum.json").read_text(encoding="utf-8"))
practices = {item["id"]: item for item in curriculum["practices"]}
if len(curriculum["modules"]) != 17:
    errors.append("el currículo debe conservar 17 áreas")
for item in requirements["requirements"]:
    if item.get("state") != "implementado":
        continue
    practice = practices.get(PRACTICES[item["id"]])
    if not practice or "ia" not in practice["modules"] or item["id"] not in practice["limit"]:
        errors.append(f"{item['id']}: falta su práctica {PRACTICES[item['id']]} en el área de IA citando el contrato")
    elif MANUALS[item["id"]] not in json.dumps(curriculum, ensure_ascii=False):
        errors.append(f"{item['id']}: {MANUALS[item['id']]} no está entre las fuentes del currículo")
scratch = practices.get("OP32")
if not scratch or "sin contrato" not in scratch["limit"] or "Manual 54" not in scratch["limit"]:
    errors.append("OP32: debe existir, declararse sin contrato y citar el manual 54")
provenance = BASE / "PROCEDENCIA.md"
text = provenance.read_text(encoding="utf-8") if provenance.is_file() else ""
for author in ("Grus", "Géron", "Gedeck"):
    if author not in text:
        errors.append(f"PROCEDENCIA.md no declara el libro de {author}")

if errors:
    print("Fase 39 inválida:")
    for error in errors:
        print(f"- {error}")
    sys.exit(1)
print(f"Fase 39 válida: {len(EXPECTED)} contratos, {implemented} implementados, prácticas OP27-OP32 "
      "y procedencia por libro; sin impacto en Core.")
