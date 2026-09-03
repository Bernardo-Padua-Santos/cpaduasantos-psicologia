#!/usr/bin/env python3
"""
Consistency check for this site's hand-wired PT/EN translation system.

There is no build step here, so nothing else catches a missing key, a renamed
element id, or a PT list that gained an item the EN list did not. Every one of
those fails silently in the browser: the text renders empty and only a console
error is left behind.

Checks, in order of how badly they break the site:
  1. translations.json parses
  2. pt and en have identical key structure (recursively)
  3. paired arrays have equal length
  4. every translations[lang].<path> used in a script resolves in BOTH languages
  5. every getElementById("x") in a script has a matching id in its page
     (or in footer.html, which every page injects)
  6. every <img> has an alt attribute

Exit status 0 = clean, 1 = problems found.
"""
import json
import os
import re
import sys

ROOT = os.environ.get("CLAUDE_PROJECT_DIR") or os.getcwd()

# Which script drives which page. Naming is inconsistent (consultas -> consultations),
# so this cannot be derived and has to be stated.
PAIRS = {
    "script_index.js": "index.html",
    "script_aboutMe.js": "aboutMe.html",
    "script_consultations.js": "consultas.html",
    "script_contact.js": "contact.html",
    "script_faqs.js": "faqs.html",
    "script_marcacao.js": "marcacao.html",
}

# Trailing JS method calls that are not part of the translation key path.
JS_METHODS = {
    "split", "forEach", "join", "slice", "map", "length", "replace",
    "trim", "toString", "filter", "concat", "indexOf", "includes",
}

problems = []
notes = []


def p(path):
    return os.path.join(ROOT, path)


def read(path):
    with open(p(path), encoding="utf-8") as f:
        return f.read()


# --- 1. valid JSON -----------------------------------------------------------
try:
    tr = json.loads(read("translations.json"))
except FileNotFoundError:
    print("translations.json not found — run this from the project root.")
    sys.exit(1)
except json.JSONDecodeError as e:
    print(f"FAIL  translations.json is not valid JSON: line {e.lineno}, column {e.colno}: {e.msg}")
    print("\nEvery string on every page loads from this file. A syntax error here")
    print("blanks the entire site, and there is no build step to catch it.")
    sys.exit(1)

for lang in ("pt", "en"):
    if lang not in tr:
        problems.append(f"translations.json has no '{lang}' root key")
if problems:
    print("\n".join(f"FAIL  {x}" for x in problems))
    sys.exit(1)


# --- 2 & 3. structural parity between pt and en ------------------------------
def compare(a, b, path=""):
    if isinstance(a, dict) and isinstance(b, dict):
        for k in sorted(set(a) - set(b)):
            problems.append(f"key exists in pt but not en: {path}.{k}".lstrip("."))
        for k in sorted(set(b) - set(a)):
            problems.append(f"key exists in en but not pt: {path}.{k}".lstrip("."))
        for k in sorted(set(a) & set(b)):
            compare(a[k], b[k], f"{path}.{k}")
    elif isinstance(a, list) and isinstance(b, list):
        if len(a) != len(b):
            problems.append(
                f"list length differs at {path.lstrip('.')}: pt has {len(a)}, en has {len(b)}"
            )
        for i in range(min(len(a), len(b))):
            compare(a[i], b[i], f"{path}[{i}]")
    elif type(a) is not type(b):
        problems.append(
            f"type differs at {path.lstrip('.')}: pt is {type(a).__name__}, en is {type(b).__name__}"
        )


compare(tr["pt"], tr["en"])


# --- 4. every key a script reads actually exists ------------------------------
key_re = re.compile(r"translations\[lang\]((?:\.[A-Za-z_]\w*)+)")
checked_paths = 0

for js in sorted(PAIRS):
    if not os.path.exists(p(js)):
        problems.append(f"{js} is missing")
        continue
    src = read(js)
    for raw in sorted(set(key_re.findall(src))):
        keys = raw.strip(".").split(".")
        while keys and keys[-1] in JS_METHODS:
            keys.pop()
        if not keys:
            continue
        checked_paths += 1
        for lang in ("pt", "en"):
            cur = tr[lang]
            for k in keys:
                if isinstance(cur, dict) and k in cur:
                    cur = cur[k]
                else:
                    problems.append(
                        f"{js} reads translations[{lang}].{'.'.join(keys)} — that key does not exist"
                    )
                    break


# --- 5. every element a script writes into actually exists --------------------
id_re = re.compile(r'id="([^"]+)"')
get_re = re.compile(r'getElementById\("([^"]+)"\)')

footer_ids = set(id_re.findall(read("footer.html"))) if os.path.exists(p("footer.html")) else set()

for js, page in sorted(PAIRS.items()):
    if not (os.path.exists(p(js)) and os.path.exists(p(page))):
        continue
    page_ids = set(id_re.findall(read(page))) | footer_ids
    for used in sorted(set(get_re.findall(read(js)))):
        if used not in page_ids:
            problems.append(f'{js} writes to id "{used}" — not present in {page} or footer.html')


# --- 6. images need alt text --------------------------------------------------
img_re = re.compile(r"<img\b[^>]*>", re.I)
for page in sorted(set(PAIRS.values()) | {"footer.html"}):
    if not os.path.exists(p(page)):
        continue
    for tag in img_re.findall(read(page)):
        if "alt=" not in tag:
            src = re.search(r'src="([^"]*)"', tag)
            problems.append(
                f"{page}: <img> without alt ({src.group(1) if src else 'unknown src'})"
            )


# --- report -------------------------------------------------------------------
if problems:
    print(f"{len(problems)} problem(s) found:\n")
    for x in problems:
        print(f"  FAIL  {x}")
    print("\nEach of these fails silently in the browser — the text renders empty")
    print("and the only trace is a console error.")
    sys.exit(1)

print("i18n check passed")
print(f"  {checked_paths} translation key paths resolve in both pt and en")
print(f"  {len(PAIRS)} page/script pairs have no missing element ids")
print("  pt and en key structure and list lengths match")
print("  every <img> has alt text")
for n in notes:
    print(f"  note: {n}")
sys.exit(0)
