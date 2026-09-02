#!/usr/bin/env python3
"""
Generate the standalone privacy / terms pages from translations.json.

Those two documents previously existed only inside JavaScript-built modals in
footer.html, so they had no URL: they could not be linked from the contact form's
consent checkbox, cited in a data-access request, bookmarked, or indexed.

The generated pages are static HTML so they work with JavaScript disabled and are
crawlable. translations.json stays the single source of truth — rerun this script
after changing terms.* or privacy.* there, or the pages go stale.

    python3 .claude/skills/i18n-check/build_policy_pages.py
"""
import html
import json
import os
import re
import sys

ROOT = os.environ.get("CLAUDE_PROJECT_DIR") or os.getcwd()

PAGES = [
    # (lang, section, filename, sibling filename, sibling label, back label)
    ("pt", "privacy", "politica-de-privacidade.html", "termos-de-utilizacao.html",
     "Termos de Utilização", "Voltar ao site"),
    ("pt", "terms", "termos-de-utilizacao.html", "politica-de-privacidade.html",
     "Política de Privacidade", "Voltar ao site"),
    ("en", "privacy", "privacy-policy.html", "terms-of-use.html",
     "Terms of Use", "Return to website"),
    ("en", "terms", "terms-of-use.html", "privacy-policy.html",
     "Privacy Policy", "Return to website"),
]

EMAIL = "psi.carolinapaduasantos@gmail.com"
SITE = "www.carolinasantos-psicologia.com"

# Matches the existing cookie-policy.html / politica-de-cookies.html styling.
TEMPLATE = """<!DOCTYPE html>
<html lang="{lang}">
<head>
  <meta charset="UTF-8">
  <title>{title} | Carolina Pádua Santos</title>
  <meta name="description" content="{desc}">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link rel="canonical" href="https://{site}/{filename}">
  <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600&display=swap" rel="stylesheet">
  <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
  <style>
    body {{
      font-family: 'Poppins', sans-serif;
      background-color: #faf4ef;
      color: #3a3a3a;
      padding: 40px 20px 60px;
      max-width: 800px;
      margin: auto;
      line-height: 1.7;
    }}
    h1 {{
      color: #a35d5d;
      margin-bottom: 20px;
    }}
    .intro {{
      margin-bottom: 30px;
    }}
    section {{
      margin-top: 26px;
    }}
    section strong {{
      color: #804848;
      display: block;
      margin-bottom: 6px;
    }}
    ol {{
      padding-left: 20px;
    }}
    ol li {{
      margin-bottom: 16px;
    }}
    ol li strong {{
      color: #804848;
    }}
    .meta {{
      margin-top: 40px;
      padding-top: 18px;
      border-top: 1px solid #e0d5c8;
      font-size: 0.9rem;
      color: #6b5b53;
    }}
    .nav {{
      margin-top: 24px;
      font-size: 0.92rem;
    }}
    .nav a {{
      color: #a35d5d;
      margin-right: 18px;
    }}
    a:focus-visible {{
      outline: 3px solid #a35d5d;
      outline-offset: 2px;
    }}
  </style>
</head>
<body>
  <h1>{title}</h1>
  <p class="intro">{intro}</p>
{body}
  <p class="meta">{meta}</p>
  <p class="nav">
    <a href="{sibling}">{sibling_label}</a>
    <a href="index.html">{back}</a>
  </p>
</body>
</html>
"""


def linkify(text):
    """Turn the email address and site URL into real links, as the modals do."""
    text = text.replace(EMAIL, f'<a href="mailto:{EMAIL}">{EMAIL}</a>')
    text = re.sub(re.escape(SITE), f'<a href="https://{SITE}">{SITE}</a>', text)
    return text


def render_terms(items):
    """terms.items: 'Lead-in: body' — the lead-in is bolded, as in the modal."""
    out = ["  <ol>"]
    for item in items:
        head, _, rest = item.partition(":")
        out.append(f"    <li><strong>{html.escape(head)}:</strong>{linkify(html.escape(rest))}</li>")
    out.append("  </ol>")
    return "\n".join(out)


def render_privacy(items):
    """privacy.items: first line is the heading, the rest is the body."""
    out = []
    for item in items:
        lines = item.split("\n")
        head, body = lines[0], lines[1:]
        out.append("  <section>")
        out.append(f"    <strong>{html.escape(head)}</strong>")
        out.append(f"    <p>{linkify(html.escape('<br>'.join(body))).replace('&lt;br&gt;', '<br>')}</p>")
        out.append("  </section>")
    return "\n".join(out)


def main():
    with open(os.path.join(ROOT, "translations.json"), encoding="utf-8") as f:
        tr = json.load(f)

    written = []
    for lang, section, filename, sibling, sibling_label, back in PAGES:
        data = tr[lang][section]
        body = render_terms(data["items"]) if section == "terms" else render_privacy(data["items"])
        meta = data.get("last_update") or data.get("last_review", "")
        head, _, rest = meta.partition(":")
        meta_html = f"<strong>{html.escape(head)}:</strong>{html.escape(rest)}" if rest else html.escape(meta)

        page = TEMPLATE.format(
            lang=lang,
            title=html.escape(data["title"]),
            desc=html.escape(data["intro"][:155].rsplit(" ", 1)[0]),
            intro=linkify(html.escape(data["intro"])),
            body=body,
            meta=meta_html,
            sibling=sibling,
            sibling_label=html.escape(sibling_label),
            back=html.escape(back),
            filename=filename,
            site=SITE,
        )
        path = os.path.join(ROOT, filename)
        with open(path, "w", encoding="utf-8", newline="\r\n") as f:
            f.write(page)
        written.append((filename, len(page)))

    for name, size in written:
        print(f"  wrote {name} ({size} bytes)")
    print(f"{len(written)} policy pages generated from translations.json")


if __name__ == "__main__":
    main()
