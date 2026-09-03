---
name: i18n-check
description: Verify the PT/EN translation wiring is intact — key parity, list lengths, that every translations[lang].X path resolves in both languages, that every getElementById target exists in its page, and that every image has alt text. Use after editing translations.json, any script_*.js, or any page's markup, and before committing.
---

# i18n check

This site has no build step, so a broken translation reference produces no error
until a visitor loads the page — and then it renders as empty text with only a
console message. This script catches those before they ship.

## Run it

```bash
python3 .claude/skills/i18n-check/check.py
```

Exit 0 means clean. Exit 1 prints one `FAIL` line per problem.

## What it checks

1. `translations.json` parses as JSON. A stray comma here blanks every string on
   every page.
2. `pt` and `en` have identical key structure, recursively.
3. Paired arrays are the same length — a PT list that gained an item the EN list
   did not will render a short list in English, silently.
4. Every `translations[lang].<path>` read by a script resolves in **both**
   languages.
5. Every `getElementById("x")` in a script has a matching `id` in its page or in
   `footer.html` (which every page injects at runtime).
6. Every `<img>` has an `alt` attribute.

## Interpreting failures

| Failure | Usual cause |
|---|---|
| `key exists in pt but not en` | Copy added in one language only. Add the counterpart. |
| `list length differs` | An item was appended to one language's array. |
| `writes to id "x" — not present` | An `id` was renamed in the HTML but not in the script, or vice versa. |
| `<img> without alt` | New image added without alt text. |
| `not valid JSON` | Fix the syntax error at the reported line before anything else. |

## Adding a new page

`check.py` maps scripts to pages in the `PAIRS` dict at the top. The naming is
inconsistent (`consultas.html` is driven by `script_consultations.js`), so a new
page must be added there by hand or it will not be checked.

See [[add-translation]] for the workflow this verifies.
