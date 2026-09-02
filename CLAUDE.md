# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Bilingual (PT/EN) marketing site for a Portuguese clinical psychologist, at
`www.carolinasantos-psicologia.com`. Static HTML/CSS/JS — **no build step, no package manager, no
tests, no linter**. Files are served exactly as they sit in the repo root.

## Commands

There is nothing to build. Serve locally over HTTP (not `file://` — the pages `fetch()`
`translations.json` and `footer.html`, which CORS blocks on the file protocol):

```bash
python3 -m http.server 8000     # then open http://localhost:8000
```

Validate the translations file after every edit — it is 38KB of hand-maintained JSON and a syntax
error blanks every string on every page at runtime with no build-time warning:

```bash
python3 -m json.tool translations.json > /dev/null
```

Deployment is GitHub Pages from `main`. A push to `main` is a production deploy; there is no staging
environment and no CI.

## Architecture

### Page ↔ script pairing

Each content page owns exactly one script, named after it, loaded at the bottom of the page:

| Page | Script |
|---|---|
| `index.html` | `script_index.js` |
| `aboutMe.html` | `script_aboutMe.js` |
| `consultas.html` | `script_consultations.js` |
| `faqs.html` | `script_faqs.js` |
| `contact.html` | `script_contact.js` |

Note the naming is inconsistent (`consultas.html` → `script_consultations.js`). The scripts do not
share a module; each one re-implements the same lifecycle independently.

Standalone pages with no paired script: `afterContact.html` (form thank-you, reads `?lang=` from the
query string), `cookie-policy.html` / `politica-de-cookies.html` (per-language cookie policy),
`google613b5af9478d82e5.html` (Search Console verification).

### Translation system — the main thing to understand

All copy lives in `translations.json` under a `pt` and an `en` root key, which must stay structurally
identical. Nothing is templated: each script hand-assigns every string to a DOM node, e.g.

```js
document.getElementById("menu-home").innerText = translations[lang].menu.home;
```

`script_faqs.js` alone has ~46 of these. Adding or changing any user-visible text therefore takes
**four coordinated edits**:

1. the `pt` key in `translations.json`
2. the matching `en` key
3. an element with a stable `id` in the page HTML
4. the assignment line in that page's `script_*.js`

Miss any one and the text silently renders empty or stale — the only symptom is a console error.
The selected language persists in `localStorage` under `lang` (default `pt`) and is applied by each
page's local `setLanguage()` on `DOMContentLoaded` and on `change` of the language `<select>`.

Some content is generated rather than assigned: `terms.items` and `privacy.items` are arrays that get
split on `:` or `\n` to build `<li>`/`<div>` markup, and email addresses and the site URL are
regex-replaced into `<a>` tags. Changing punctuation in those strings changes the rendered structure.

Language-dependent **images** are not in `translations.json`; they live in an `imageMappings` object
inside the page script (see `script_index.js`, `missionImage`). Bilingual image assets follow the
`N.png` / `N_EN.png` convention in `images/`.

### Shared chrome, duplicated by hand

- **Header/nav** is copy-pasted verbatim into all five content pages, in two variants — a desktop
  `<nav>` and a `#mobileMenu` — each with its own set of ids (`menu-home` and `menu-home-mobile`,
  `lang-switch` and `lang-switch-mobile`). Both switchers are kept in sync manually in JS. Any nav
  change must be applied to all five pages, in both variants.
- **Footer** is the one genuinely shared fragment: `footer.html` is `fetch()`ed into
  `#footer-placeholder` by each page script, which then wires up the terms and privacy modals. Those
  two modals live in `footer.html`, so the elements `setLanguage()` writes into (`#terms-title`,
  `#privacy-list`, `#last-review`, …) do not exist until that fetch resolves — the two are racing,
  and modal text can come out untranslated.
- `footer.html:105` loads `script_footer.js`, **which does not exist in the repo** — a stray 404.
- **Cookie consent + Google Analytics** is a ~200-line block (`<style>` + markup + `<script>`)
  duplicated inline near the bottom of each content page, with its own private `translations` object
  shadowing the JSON-based one. Analytics (`G-XJK0P10XGP`) is loaded *only* after explicit consent;
  consent is stored in `localStorage` under `cookies_consent` with an expiry — 365 days if accepted,
  1 day if declined. Edits here must be replicated across all five pages.

### Forms and external services

- Contact form posts to **web3forms** (`contact.html`). Before submit, an inline script fills two
  hidden fields: `lang` (read from whichever language `<select>` is currently visible) and `redirect`,
  an absolute URL to `afterContact.html?lang=…`. The redirect is hard-coded to the production domain,
  so submitting from localhost bounces to the live site.
- Booking goes to an external Google Form (`https://forms.gle/BuqVzcLLwpvBvoFv8`), referenced from
  `index.html`, `consultas.html` and `faqs.html`.

### SEO

The site is client-acquisition driven and the SEO surface is maintained by hand: per-page `<title>`
and `meta description`, JSON-LD `Person` markup in `index.html`, `robots.txt`, and `sitemap.xml`.
**A new page is not indexed until it is added to `sitemap.xml` manually.** Note that `index.html`
declares `<html lang="en">` while defaulting to Portuguese content.

### Styling

One global `style.css` for all pages, plus page-local `<style>` blocks for the cookie modal and
one-off tweaks. No CSS variables — the palette is repeated as literals: `#a35d5d` (primary rose),
`#8b5e5a` / `#b57e79` (accents), `#faf4ef` / `#F2E9DE` (backgrounds), `#4b3832` / `#3a3a3a` (text).
Breakpoints in use are 900px (nav switches to hamburger), 768px, 600px and 480px — the mobile layout
is the fragile part of this codebase and most recent commits are corrections to it, so verify
responsive changes at a real viewport rather than reasoning about them.
