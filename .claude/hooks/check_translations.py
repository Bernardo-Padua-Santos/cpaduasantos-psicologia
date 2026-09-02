#!/usr/bin/env python3
"""
PostToolUse hook: when translations.json is edited, verify the PT/EN wiring.

translations.json is 38KB of hand-maintained JSON that every page fetches at
runtime. A syntax error there blanks every string on every page, and this
project has no build step to catch it.

Exit 2 reports the failure back to Claude so it is fixed immediately rather
than committed. Any other outcome is silent.
"""
import json
import os
import subprocess
import sys

try:
    payload = json.load(sys.stdin)
except Exception:
    sys.exit(0)

ti = payload.get("tool_input") or {}
tr = payload.get("tool_response") or {}
path = ti.get("file_path") or (tr.get("filePath") if isinstance(tr, dict) else None) or ""

if os.path.basename(path) != "translations.json":
    sys.exit(0)

root = os.environ.get("CLAUDE_PROJECT_DIR") or os.path.dirname(path) or os.getcwd()
check = os.path.join(root, ".claude", "skills", "i18n-check", "check.py")
if not os.path.isfile(check):
    sys.exit(0)

r = subprocess.run(
    [sys.executable, check],
    cwd=root,
    capture_output=True,
    text=True,
    env={**os.environ, "CLAUDE_PROJECT_DIR": root},
)
if r.returncode != 0:
    sys.stderr.write("translations.json check failed:\n" + (r.stdout or "") + (r.stderr or ""))
    sys.exit(2)
sys.exit(0)
