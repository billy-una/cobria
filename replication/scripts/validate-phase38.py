#!/usr/bin/env python3
# Validador. Fase 38 (operación de negocio): los ocho contratos ENG-015 a ENG-022 están
# completos y su estado coincide con sus pruebas; cada contrato implementado tiene manual,
# práctica OP en el currículo y módulo en el taller negocio-c11; el trabajo con git tiene
# manual y práctica sin contrato (D2); los tres casos de dominio están en el libro (D7), y
# la procedencia nombra dominios, no sistemas. Orden: make verificar-fase-38.
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BASE = ROOT / "specification/phase-38"
EXPECTED = [f"ENG-{n:03d}" for n in range(15, 23)]
STATES = {"propuesto", "implementado"}
# Manual, práctica y módulos del taller de cada contrato; la práctica es el caso que libro y
# sitio muestran dentro de las áreas existentes (decisión D3: se conservan las 17).
MANUALS = {
    "ENG-015": ("manuales/41-dinero-y-pagos.md", "OP19", ["dinero.mjs"]),
    "ENG-016": ("manuales/41-dinero-y-pagos.md", "OP19", ["pagos.mjs"]),
    "ENG-017": ("manuales/42-migrar-datos-en-produccion.md", "OP20", ["migracion.mjs"]),
    "ENG-018": ("manuales/43-proveedores-externos.md", "OP21", ["proveedor.mjs"]),
    "ENG-019": ("manuales/44-trabajo-en-segundo-plano.md", "OP22", ["trabajos.mjs"]),
    "ENG-020": ("manuales/45-salir-a-produccion.md", "OP23", ["salida.mjs"]),
    "ENG-021": ("manuales/46-notificaciones.md", "OP24", ["notificaciones.mjs"]),
    "ENG-022": ("manuales/47-costo-por-cliente.md", "OP25", ["costo.mjs"]),
}
# Tema H: práctica sin contrato (decisión D2).
GIT = ("manuales/48-trabajo-en-equipo-con-git.md", "OP26")
WORKSHOP = ROOT / "replication/examples/negocio-c11"
# Tema I: tres casos de dominio del libro, sin contrato (decisión D7).
CASES = {"punto-de-venta", "multimedia", "reservas"}
DOMAINS = ("Eventos y multimedia", "Operación comercial", "Operación hotelera")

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

# Manual, práctica en un área existente y módulo con prueba para cada contrato implementado.
curriculum = json.loads((ROOT / "editorial/curriculum.json").read_text(encoding="utf-8"))
practices = {item["id"]: item for item in curriculum["practices"]}
module_keys = {module["key"] for module in curriculum["modules"]}
if len(module_keys) != 17:
    errors.append(f"el currículo debe conservar 17 áreas, tiene {len(module_keys)}")
for item in requirements["requirements"]:
    if item.get("state") != "implementado" or item.get("id") not in MANUALS:
        continue
    manual, practice_id, modules = MANUALS[item["id"]]
    if not (ROOT / manual).is_file():
        errors.append(f"{item['id']}: falta {manual}")
    for module in modules:
        test = WORKSHOP / "test" / module.replace(".mjs", ".test.mjs")
        if not (WORKSHOP / module).is_file() or not test.is_file():
            errors.append(f"{item['id']}: falta {module} o su prueba en negocio-c11")
    practice = practices.get(practice_id)
    if not practice:
        errors.append(f"{item['id']}: falta la práctica {practice_id} en el currículo")
    elif not set(practice["modules"]) <= module_keys or item["id"] not in practice["limit"]:
        errors.append(f"{practice_id}: debe usar áreas existentes y citar {item['id']}")

# El trabajo con git: manual y práctica que declaran no tener contrato.
manual, practice_id = GIT
practice = practices.get(practice_id)
if not (ROOT / manual).is_file():
    errors.append(f"falta {manual}")
if not practice or "sin contrato" not in practice["limit"] or "Manual 48" not in practice["limit"]:
    errors.append(f"{practice_id}: debe existir, declararse sin contrato y citar el manual 48")
# Las fases posteriores añaden prácticas; OP19-OP26 deben seguir presentes.
if curriculum["practiceCount"] < 26 or not all(f"OP{n}" in practices for n in range(19, 27)):
    errors.append(f"el currículo debe conservar OP19-OP26, tiene {curriculum['practiceCount']} prácticas")

# Los casos de dominio: fuente editorial, prácticas existentes, límite escrito y libro.
cases = json.loads((ROOT / "editorial/casos-dominio.json").read_text(encoding="utf-8"))
if {case["id"] for case in cases["cases"]} != CASES:
    errors.append(f"los casos de dominio deben ser {sorted(CASES)}")
book = ROOT / "libro-cobria/index.html"
book_text = book.read_text(encoding="utf-8") if book.is_file() else ""
for case in cases["cases"]:
    for field in ("lead", "decisions", "failures", "notDemonstrated", "exercise", "solution"):
        if not case.get(field):
            errors.append(f"caso {case['id']}: falta {field}")
    for practice_id in case.get("practiceIds", []):
        if practice_id not in practices:
            errors.append(f"caso {case['id']}: la práctica {practice_id} no existe")
    # Cada fallo dice cómo se comprueba: con una prueba del taller o como contrato orientativo.
    for failure in case.get("failures", []):
        if len(failure) != 3 or not ("Prueba del taller" in failure[2] or "orientativo" in failure[2] or "Regla de" in failure[2]):
            errors.append(f"caso {case['id']}: el fallo «{failure[0]}» no declara su comprobación")
        for module in (word for word in failure[2].replace(",", " ").split() if word.endswith(".mjs")):
            if not (WORKSHOP / module).is_file():
                errors.append(f"caso {case['id']}: {module} no existe en negocio-c11")
    if f'id="caso-{case["id"]}"' not in book_text:
        errors.append(f"caso {case['id']}: no aparece en libro-cobria/index.html; regenere el libro")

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
    print("Fase 38 inválida:\n- " + "\n- ".join(errors))
    sys.exit(1)
print(f"Fase 38 válida: {len(EXPECTED)} contratos, {implemented} implementados, prácticas OP19-OP26, "
      f"{len(cases['cases'])} casos de dominio y procedencia por dominio; sin impacto en Core.")
