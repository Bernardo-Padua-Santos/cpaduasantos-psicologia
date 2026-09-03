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
| `marcacao.html` | `script_marcacao.js` |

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

**Never publish copy as an image.** `consultas.html` was once five PNGs of text and the homepage
mission/languages/values block was one PNG per language — invisible to search and to screen readers,
and needing a language swap in JS to work at all. Both are real HTML now, and no `imageMappings`
object survives. There are no text-in-image cases left; do not reintroduce one.

### Shared chrome, duplicated by hand

- **Header/nav** is copy-pasted verbatim into all six content pages, in two variants — a desktop
  `<nav>` and a `#mobileMenu` — each with its own set of ids (`menu-home` and `menu-home-mobile`,
  `lang-switch` and `lang-switch-mobile`). Both switchers are kept in sync manually in JS. Any nav
  change must be applied to all six pages, in both variants. Note `marcacao.html` is deliberately
  *not* in the nav — a sixth item risks the 900px breakpoint, and three CTAs already point to it.
- **Footer** is the one genuinely shared fragment: `footer.html` is `fetch()`ed into
  `#footer-placeholder` by each page script, which then wires up the terms and privacy modals. Those
  modals live in `footer.html`, so each script exposes the fetch as `footerReady` and waits on
  `Promise.all([translations, footerReady])` before calling `setLanguage()`. Keep that ordering:
  calling `setLanguage()` earlier writes into elements that do not exist yet.
- **Cookie consent + Google Analytics** is a ~200-line block (`<style>` + markup + `<script>`)
  duplicated inline near the bottom of each content page, with its own private `translations` object
  shadowing the JSON-based one. Analytics (`G-XJK0P10XGP`) is loaded *only* after explicit consent;
  consent is stored in `localStorage` under `cookies_consent` as `{value, expires}` — 365 days if
  accepted, 1 day if declined. Edits here must be replicated across all six pages: the script half
  is byte-identical on every page and should stay that way (verify with a hash, not by eye).

  Two bugs lived here and must not come back. `index.html` used `cookies_consent` while the other
  five used a bare `cookies_accepted` flag, so consent never carried between pages and the banner
  reappeared on nearly every navigation. And no page called `loadAnalytics()` for a visitor whose
  consent was already stored, so the tag fired only in the session where Accept was clicked and
  every return visit went uncounted. The current block reads consent through `readConsent()`, which
  swallows a corrupt value instead of throwing, and loads analytics on the stored-consent path.

### Forms and external services

- Contact form posts to **web3forms** (`contact.html`). Before submit, an inline script fills two
  hidden fields: `lang` (read from whichever language `<select>` is currently visible) and `redirect`,
  an absolute URL to `afterContact.html?lang=…`. The redirect is hard-coded to the production domain,
  so `?lang=` matters there too. web3forms enforces this on its free tier: cross-domain redirects
  need a paid plan, so submitting from `localhost` does **not** bounce to the live site — the
  submitting origin and the redirect target are different domains, and web3forms silently falls
  back to its own generic success page instead. Confirmed by testing both `contact.html` and
  `marcacao.html` from localhost. On the real domain the two match, which is the case web3forms
  documents as supported on the free tier — but that means this redirect can only be verified
  from the live site, never from localhost.
- Booking is `marcacao.html`, linked from `index.html`, `consultas.html` and `faqs.html`. It posts to
  the same web3forms key as the contact form — deliberately, so the site does not gain a second
  processor — and redirects to `afterContact.html?lang=…&type=booking`, which switches the thank-you
  copy between an enquiry and a booking request. It replaced an external Google Form, which had been
  handing Google a referrer identifying everyone who was booking a psychology appointment.
- The booking form does **not** ask the reason for the appointment. That was the one field collecting
  health data by content; it is discussed in the first session instead. Do not add it back without
  reading the privacy policy's processor position first.
- An age under 18 reveals a required guardian field. `required` is toggled with visibility — a hidden
  required control blocks submission and cannot be focused to explain why.

### SEO

The site is client-acquisition driven and the SEO surface is maintained by hand.

- Each content page carries a canonical URL, three `hreflang` alternates, Open Graph and Twitter
  tags. The share image is `images/og-card.jpg` (1200x630).
- Translation is client-side, so English is reachable only via `?lang=en` — the scripts read that
  parameter ahead of `localStorage`. **If you change how `lang` is resolved, the English site stops
  being indexable.**
- `index.html` holds the one authoritative `Psychologist` entity at `@id` `…/#practice`; other pages
  carry a `WebPage` node referencing it. `faqs.html` also has `FAQPage`.
- **A new page is not indexed until it is added to `sitemap.xml` manually.** A hook warns about this.
- Exactly one `<h1>` per page, naming that page's topic. The site name in the header is
  `<p class="site-name">`, not a heading.

### Styling

One global `style.css` for all pages, plus page-local `<style>` blocks for the cookie modal and
one-off tweaks. No CSS variables — the palette is repeated as literals: `#a35d5d` (primary rose),
`#8b5e5a` / `#b57e79` (accents), `#faf4ef` / `#F2E9DE` (backgrounds), `#4b3832` / `#3a3a3a` (text),
`#f8f3f3` (card surface), `#b98585` (Consultas section headings).

Two contrast traps: `#d8a7a2` fails WCAG AA on white (2.11:1) so it is background-only, and
`#b57e79` is large-text-only (3.37:1). Note `#contact-form input` uses an id selector, so a class
selector will not override its `width: 100%` — the consent checkbox needed `#contact-form` in front.
Breakpoints in use are 900px (nav switches to hamburger), 768px, 600px and 480px — the mobile layout
is the fragile part of this codebase and most recent commits are corrections to it, so verify
responsive changes at a real viewport rather than reasoning about them.

## Project tooling

Not part of the site, but checked in and worth knowing:

- `python3 .claude/skills/i18n-check/check.py` — verifies PT/EN key parity, list lengths, that every
  `translations[lang].X` resolves in both languages, that every `getElementById` target exists, and
  that every image has `alt`. Run it before committing. A `PostToolUse` hook runs it automatically
  whenever `translations.json` is edited and fails the edit if it breaks.
- `python3 .claude/skills/i18n-check/build_policy_pages.py` — regenerates the four privacy/terms
  pages from `translations.json`. **Rerun it after changing `terms.*` or `privacy.*`**, or the
  standalone pages drift from the modals.
- Playwright MCP is configured in `.mcp.json`, pinned to the bundled chromium build. The mobile
  layout is the fragile part of this codebase — check responsive changes at a real viewport rather
  than reasoning about them.
