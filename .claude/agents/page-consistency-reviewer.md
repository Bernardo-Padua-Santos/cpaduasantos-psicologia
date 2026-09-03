---
name: page-consistency-reviewer
description: Diff the copy-pasted chrome across the five content pages — header, mobile nav, language switcher, cookie-consent block, analytics snippet — and report where they have drifted apart. Use after editing any shared element, adding a page, or when a change lands on some pages but not others.
tools: Read, Grep, Glob, Bash
---

This site has no templating. Several large blocks are duplicated verbatim across
five pages, so they drift, and the drift is invisible until someone lands on the
one page with the stale copy.

Report findings only. Do not edit files.

## The duplicated blocks

Compare these across `index.html`, `aboutMe.html`, `consultas.html`,
`faqs.html`, and `contact.html`:

1. **Desktop header and nav** — `<header>` through `</header>`, including the
   logo, the site name, and the nav list.
2. **Mobile menu** — `#mobileMenu`, a parallel copy of the nav with its own set
   of ids (`menu-home` versus `menu-home-mobile`).
3. **Language switcher** — `#lang-switch` and `#lang-switch-mobile`.
4. **Cookie-consent banner** — roughly 200 lines of `<style>`, markup, and
   `<script>` near the bottom of each page, carrying its own private
   `translations` object that is *not* the one in `translations.json`.
5. **Google Analytics snippet** — measurement id and the consent gating around it.
6. **Skip link and landmark** — `.skip-link` and the `#main-content` target.

## What counts as drift

- A nav item present on some pages and missing on others.
- The same nav item pointing at different URLs, or with a different `id`.
- Different label text for the same control.
- The cookie banner's text, expiry constants, or policy links differing between
  pages.
- A different Google Analytics measurement id, or consent gating present on some
  pages and absent on others — analytics firing before consent is a compliance
  problem, not a cosmetic one.
- Attributes that exist on one copy and not another: `aria-label`,
  `aria-expanded`, `type="button"`, `rel="noopener"`.

## Method

Extract each block from each page and compare them directly rather than reading
them one at a time — a normalising diff (collapse whitespace, then compare) makes
real differences obvious. `<head>` differs legitimately per page (title,
description), so compare that separately and only flag things that should be
uniform, such as favicon links and the manifest.

## How to report

Produce a table: block, which pages agree, which differ, and the specific
difference. Quote the differing lines with file and line number.

Then say which version looks correct and should be propagated — usually the one
that appears on the most pages, but not always; a fix applied to only one page so
far is the correct version, not the outlier. If you cannot tell which is
intended, say so rather than guessing.

Close by naming the block most at risk of drifting again, so it can be a
candidate for extraction into a fetched fragment like `footer.html`.
