#!/usr/bin/env python3
"""Compara el despliegue público RC2 con el paquete local preparado."""

from __future__ import annotations

import hashlib
import json
from pathlib import Path
import sys
from urllib.error import URLError
from urllib.request import Request, urlopen


ROOT = Path(__file__).resolve().parents[2]
BASE_URL = "https://cobria-atlas.sectagpt.chatgpt.site"
LOCAL = ROOT / "output/release/ecosistema-1.0.0-rc2/COBRIA-Ecosistema-1.0.0-rc2"
ERRORS: list[str] = []


def fetch(path: str) -> tuple[bytes, object]:
    request = Request(f"{BASE_URL}{path}", headers={"User-Agent": "COBRIA-R9-public-gate/1.0"})
    response = urlopen(request, timeout=30)
    return response.read(), response.headers


for route in ("/", "/fundamentos", "/explorar", "/laboratorio", "/recursos", "/evidencia"):
    try:
        body, _ = fetch(route)
        if not body or b"COBRIA" not in body:
            ERRORS.append(f"ruta pública incompleta: {route}")
    except (URLError, TimeoutError) as error:
        ERRORS.append(f"ruta pública inaccesible {route}: {error}")

try:
    body, headers = fetch("/")
    for name in ("content-security-policy", "strict-transport-security", "x-content-type-options", "x-frame-options"):
        if not headers.get(name):
            ERRORS.append(f"falta encabezado público {name}")
except (URLError, TimeoutError):
    pass

try:
    remote_bytes, _ = fetch("/downloads/manifest.json")
    remote = json.loads(remote_bytes)
    if remote.get("release") != "ecosistema-1.0.0-rc2":
        ERRORS.append(f"el sitio publica {remote.get('release')!r}, no RC2")
    if len(remote.get("items", [])) != 6:
        ERRORS.append("el manifiesto público no contiene seis PDF")
    for item in remote.get("items", []):
        data, _ = fetch(item["href"])
        digest = hashlib.sha256(data).hexdigest()
        if digest != item.get("sha256"):
            ERRORS.append(f"huella pública incorrecta: {item.get('id')}")
        local_candidates = list(LOCAL.glob(f"*{Path(item['source']).name}"))
        if not local_candidates:
            local_candidates = [LOCAL / Path(item["source"]).name]
        if local_candidates[0].is_file() and hashlib.sha256(local_candidates[0].read_bytes()).hexdigest() != item.get("sourceSha256"):
            ERRORS.append(f"la fuente local no coincide con el manifiesto público: {item.get('id')}")
except (URLError, TimeoutError, json.JSONDecodeError, KeyError) as error:
    ERRORS.append(f"no se pudo auditar el manifiesto público: {error}")

report = {
    "schemaVersion": "1.0.0",
    "release": "ecosistema-1.0.0-rc2",
    "url": BASE_URL,
    "decision": "pass" if not ERRORS else "blocked",
    "automaticBlockers": ERRORS,
    "officialPublicationAsserted": False,
}
output = ROOT / "output/release/ecosistema-1.0.0-rc2/PUBLIC-GATE.json"
output.parent.mkdir(parents=True, exist_ok=True)
output.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(json.dumps(report, ensure_ascii=False, indent=2))
if ERRORS:
    sys.exit(1)
