---
name: add-translation
description: Add or change any user-visible text on the site. Walks the four coordinated edits the PT/EN system requires — pt key, en key, element id, script wiring — so the text does not silently render empty. Use whenever copy is added, reworded, or removed on any page.
---

# Add or change site copy

Nothing on this site is templated. Every visible string is assigned to a DOM node
by hand, in a per-page script:

```js
document.getElementById("menu-home").innerText = translations[lang].menu.home;
```

`script_faqs.js` alone has 46 of these. So a single piece of copy needs **four
coordinated edits**. Miss one and the text renders empty — no build error, no
runtime crash, just a blank element and a console message.

## The four edits

1. **`translations.json` → `pt`** — add the key.
2. **`translations.json` → `en`** — add the matching key. Same path, same shape.
   If the value is an array, both languages need the same number of items.
3. **The page HTML** — add an element with a stable `id`, and put the Portuguese
   text in it as the default. The site ships PT in the markup and swaps to EN in
   JavaScript, so an empty element means a broken page for anyone whose JS fails.
4. **That page's `script_*.js`** — inside `setLanguage()`, assign the value.

Then run the check:

```bash
python3 .claude/skills/i18n-check/check.py
```

## Which script drives which page

| Page | Script |
|---|---|
| `index.html` | `script_index.js` |
| `aboutMe.html` | `script_aboutMe.js` |
| `consultas.html` | `script_consultations.js` |
| `faqs.html` | `script_faqs.js` |
| `contact.html` | `script_contact.js` |

Note `consultas.html` → `script_consultations.js`. The naming is inconsistent.

## Choosing innerText or innerHTML

Use `innerText` for plain strings. Use `innerHTML` only when the copy contains
markup — the site does this for `<strong>` runs inside the booking steps and for
`<br><small>` in testimonials. Key names carrying markup end in `_html` by
convention, so the distinction is visible in `translations.json`.

## Lists and repeated structures

Arrays (`consultations.areas`, `terms.items`, `privacy.items`, `testimonials`)
are rendered by looping and building elements. Add to both languages' arrays and
keep the lengths equal.

Some legacy arrays are split on punctuation to build markup — `terms.items` splits
on the first `:` to bold the lead-in, and `privacy.items` splits on `\n`. Changing
the punctuation in those strings changes the rendered structure, so keep the
existing shape.

## Text inside images

`consultas.html` used to be five PNGs of text, which no search engine or screen
reader could read. That content is now real HTML. **Do not add copy as an image.**
If a design calls for styled text, build it in HTML and CSS — the palette
(`#a35d5d` rose, `#f8f3f3` card surface, `#3a3a3a` body) and Poppins are already
in `style.css`.

## Things that are not in translations.json

- **Language-dependent images** live in an `imageMappings` object inside the page
  script (see `script_index.js`, `missionImage`).
- **The cookie-consent banner** has its own private `translations` object, inlined
  in each page near the bottom. It is duplicated across all five pages, so a
  change there must be made five times.

See [[i18n-check]] for the verification step.
