#!/usr/bin/env python3
"""
PostToolUse hook: a new top-level .html page is invisible to search until it is
listed in sitemap.xml, which is maintained by hand in this project.

Emits a reminder as additional context rather than blocking — some pages are
intentionally unlisted (afterContact.html, the Search Console verification file).
"""
import json
import os
import sys

# Fragments and pages that should never be in the sitemap.
SKIP = {"footer.html", "afterContact.html"}

try:
    payload = json.load(sys.stdin)
except Exception:
    sys.exit(0)

ti = payload.get("tool_input") or {}
tr = payload.get("tool_response") or {}
path = ti.get("file_path") or (tr.get("filePath") if isinstance(tr, dict) else None) or ""

if not path.endswith(".html"):
    sys.exit(0)

name = os.path.basename(path)
if name in SKIP or name.startswith("google"):
    sys.exit(0)

root = os.environ.get("CLAUDE_PROJECT_DIR") or os.getcwd()

# Only top-level pages are part of the published site.
try:
    if os.path.realpath(os.path.dirname(path)) != os.path.realpath(root):
        sys.exit(0)
except Exception:
    sys.exit(0)

sitemap = os.path.join(root, "sitemap.xml")
if not os.path.isfile(sitemap):
    sys.exit(0)

with open(sitemap, encoding="utf-8") as f:
    if name in f.read():
        sys.exit(0)

print(json.dumps({
    "hookSpecificOutput": {
        "hookEventName": "PostToolUse",
        "additionalContext": (
            f"{name} is not listed in sitemap.xml. This project maintains the "
            "sitemap by hand, and an unlisted page will not be indexed by search "
            "engines. Add a <url> entry for it, or confirm it is intentionally "
            "unlisted."
        ),
    }
}))
sys.exit(0)
