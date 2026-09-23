#!/usr/bin/env python3
"""Comprueba que el manifiesto de réplica describe exactamente sus archivos."""

from pathlib import Path
import hashlib
import json

ROOT = Path(__file__).resolve().parents[2]
REPLICATION = ROOT / "replication"
MANIFEST = REPLICATION / "RELEASE-MANIFEST.json"
CANONICAL = json.loads((ROOT / "editorial/canonical.json").read_text(encoding="utf-8"))
data = json.loads(MANIFEST.read_text(encoding="utf-8"))
errors = []

if data.get("version") != CANONICAL["identity"]["ecosystemVersion"]:
    errors.append("la versión del manifiesto no coincide con la identidad canónica")
if data.get("release") != CANONICAL["release"]["tag"]:
    errors.append("la etiqueta del manifiesto no coincide con la identidad canónica")
if data.get("status") != CANONICAL["release"]["status"]:
    errors.append("el estado del manifiesto no coincide con la identidad canónica")

paths = set()
for entry in data.get("files", []):
    relative = entry.get("path", "")
    path = (REPLICATION / relative).resolve()
    try:
        path.relative_to(REPLICATION.resolve())
    except ValueError:
        errors.append(f"ruta fuera de replication: {relative}")
        continue
    if relative in paths:
        errors.append(f"ruta duplicada: {relative}")
        continue
    paths.add(relative)
    if not path.is_file():
        errors.append(f"archivo ausente: {relative}")
        continue
    content = path.read_bytes()
    if len(content) != entry.get("bytes"):
        errors.append(f"tamaño distinto: {relative}")
    if hashlib.sha256(content).hexdigest() != entry.get("sha256"):
        errors.append(f"huella distinta: {relative}")

if errors:
    raise SystemExit("Manifiesto de réplica inválido:\n" + "\n".join(f"- {error}" for error in errors))
print(f"Manifiesto de réplica válido: {len(paths)} archivos, versión {data['version']}.")
