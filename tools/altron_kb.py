#!/usr/bin/env python3
"""Builds stg/altron-kb.js from docs/altron-kb.md + the latest release notes (git log),
so Altron learns every new feature automatically on each build (called by bump.py)."""
import json, os, subprocess, time, hashlib
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
kb = open("docs/altron-kb.md", encoding="utf-8").read()
try:
    log = subprocess.check_output(["git", "log", "-40", "--date=short", "--pretty=%ad|%s"], text=True).strip().splitlines()
except Exception:
    log = []
changes = []
for ln in log:
    d, _, s = ln.partition("|")
    if s and not s.lower().startswith("merge"):
        changes.append({"d": d, "s": s})
rel = [c for c in changes if c["s"].lower().startswith("release")]
if rel:
    changes = [{"d": c["d"], "s": c["s"].split(":", 1)[1].strip()} for c in rel]
ver = hashlib.sha1((kb + json.dumps(changes)).encode()).hexdigest()[:10]
js = "window.YQALT_KB = " + json.dumps({"v": ver, "built": time.strftime("%Y-%m-%d"), "kb": kb, "changes": changes}, ensure_ascii=False) + ";\n"
open("stg/altron-kb.js", "w", encoding="utf-8").write(js)
print("altron-kb", ver, len(kb), "chars,", len(changes), "changes")
