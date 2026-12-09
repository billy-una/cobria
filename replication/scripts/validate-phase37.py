#!/usr/bin/env python3
# Validador. Fase 37 (COBRIA Engineering ampliado): los seis contratos ENG-009 a ENG-014
# están completos y su estado coincide con sus pruebas; cada contrato implementado tiene
# manual y práctica OP en el currículo, y la procedencia nombra dominios, no sistemas.
# Orden: make verificar-fase-37.
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BASE = ROOT / "specification/phase-37"
EXPECTED = [f"ENG-{n:03d}" for n in range(9, 15)]
STATES = {"propuesto", "implementado"}
# Manual y práctica de cada contrato; la práctica es el caso que libro y sitio muestran
# dentro de las áreas existentes (decisión D2).
MANUALS = {
    "ENG-009": ("manuales/36-capacidad-y-escala.md", "OP13"),
    "ENG-010": ("manuales/36-capacidad-y-escala.md", "OP14"),
    "ENG-011": ("manuales/37-usuarios-en-todo-el-mundo.md", "OP15"),
    "ENG-012": ("manuales/38-seguridad-web-aplicada.md", "OP16"),
    "ENG-013": ("manuales/39-rendimiento-del-cliente.md", "OP17"),
    "ENG-014": ("manuales/40-crear-un-roadmap.md", "OP18"),
}
AREAS = {"seguridad", "calidad", "operaciones", "construir"}
DOMAINS = ("Eventos y multimedia", "Operación hotelera")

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

# Manual, práctica en el currículo y área existente para cada contrato implementado.
curriculum = json.loads((ROOT / "editorial/curriculum.json").read_text(encoding="utf-8"))
practices = {item["id"]: item for item in curriculum["practices"]}
module_keys = {module["key"] for module in curriculum["modules"]}
if len(module_keys) != 17:
    errors.append(f"el currículo debe conservar 17 áreas, tiene {len(module_keys)}")
for item in requirements["requirements"]:
    if item.get("state") != "implementado" or item.get("id") not in MANUALS:
        continue
    manual, practice_id = MANUALS[item["id"]]
    if not (ROOT / manual).is_file():
        errors.append(f"{item['id']}: falta {manual}")
    practice = practices.get(practice_id)
    if not practice:
        errors.append(f"{item['id']}: falta la práctica {practice_id} en el currículo")
    elif not set(practice["modules"]) & AREAS or item["id"] not in practice["limit"]:
        errors.append(f"{practice_id}: debe estar en seguridad, calidad, operaciones o construir y citar {item['id']}")

# La procedencia designa los sistemas revisados por su dominio.
provenance = BASE / "PROCEDENCIA.md"
if not provenance.is_file():
    errors.append("falta PROCEDENCIA.md")
else:
    text = provenance.read_text(encoding="utf-8")
    for domain in DOMAINS:
        if domain not in text:
            errors.append(f"PROCEDENCIA.md no declara el dominio {domain}")
    if "http" in text:
        errors.append("PROCEDENCIA.md no debe enlazar a los sistemas revisados")

if errors:
    print("Fase 37 inválida:\n- " + "\n- ".join(errors))
    sys.exit(1)
print(f"Fase 37 válida: {len(EXPECTED)} contratos, {implemented} implementados, sin impacto en Core.")
