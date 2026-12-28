#!/usr/bin/env python3
"""Stops a deploy when the repository is missing files the live site needs.

Unlike verify_site.py this checks the shipped files only, not the older core/ sources.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
errors = []


def need(path, why):
    target = ROOT / path.lstrip("/")
    if path.endswith("/"):
        target /= "index.html"
    if not target.is_file():
        errors.append(f"{path} ({why})")


for path in re.findall(r"<loc>https://zivozone\.com(/[^<]*)</loc>", (ROOT / "sitemap.xml").read_text("utf8")):
    need(path, "sitemap.xml")

for page in ("index.html", "en/index.html"):
    html = re.sub(r"<!--.*?-->", "", (ROOT / page).read_text("utf8"), flags=re.S)
    for path in re.findall(r'(?:src|href)="/?((?:assets|dist)/[\w./-]+)', html):
        if re.search(r"\.\w+$", path):  # skips the runtime-built 'dist/app.' prefix
            need(path, page)

versions = set()
for name in ("app.bundle.js", "app.ar.js", "app.en.js"):
    code = (ROOT / "dist" / name).read_text("utf8")
    versions.update(re.findall(r'APP_VERSION:"([\d.]+)"', code))
    for path in set(re.findall(r'"(dist/(?:lazy|styles)/[\w.-]+)"', code)):
        need(path, name)
versions.update(re.findall(r"\?v=(1230\.\d+)", (ROOT / "index.html").read_text("utf8")))
if len(versions) != 1:
    errors.append(f"version mismatch: {sorted(versions)}")

for path in ("dist/i18n/ar.js", "dist/i18n/en.js", "assets/og-image.jpg", "sw.js", "404.html", "ads.txt"):
    need(path, "required")
ignored = json.loads((ROOT / "firebase.json").read_text("utf8"))["hosting"]["ignore"]
for private in (".git/**", "**/gha-creds-*.json", ".github/**", "core/**", "docs/**", "functions/**", "scripts/**", "firestore.rules"):
    if private not in ignored:
        errors.append(f"firebase.json would publish {private}")

if errors:
    print("DEPLOY BLOCKED\n" + "\n".join(errors))
    sys.exit(1)
print(f"READY TO DEPLOY {versions.pop()}")
