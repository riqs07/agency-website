#!/usr/bin/env python3
"""Rebuild the guide grids on resources.html and real-estate.html from tools/posts.json.

  python3 tools/build-indexes.py

Everything between <!-- guides:start --> and <!-- guides:end --> on each page is replaced. To add a post, add it to
"posts" and to a section in posts.json, then run this. Posts with "video": true get the small Video label.
"""
import json, html, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
cat = json.load(open(root / "tools" / "posts.json"))
play = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>'

import re
kinds = [("data-nextword", "Try the demo"), ("data-tokens", "Try the demo"), ("data-checkit", "Quiz"), ("data-picker", "Quiz"),
         ("data-steps", "Walkthrough"), ("data-fill", "Prompt builder"), ("data-scan", "Phrase checker"), ("data-compare", "Before and after")]
arrow = '<svg class="gx__ar" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5"/></svg>'

def details(slug):
    """Video, the interactive (from the page itself) and the read time, for the line at the foot of a card."""
    page = (root / "blog" / f"{slug}.html").read_text()
    body = page[page.index("<article"):page.index("</article>")]
    words = len(re.sub(r"<script.*?</script>|<[^>]+>", " ", body, flags=re.S).split())
    out = ["Video"] if cat["posts"][slug].get("video") else []
    for attr, label in kinds:
        if attr in body and label not in out:
            out.append(label); break
    out.append(f"{max(2, round(words / 230))} min read")
    return " · ".join(out)

def card(slug, featured=False, extra=""):
    p = cat["posts"][slug]
    assert (root / "blog" / f"{slug}.html").exists(), f"missing blog/{slug}.html"
    t, d = html.escape(p["title"], quote=False), html.escape(p["card"], quote=False)
    if featured:
        thumb = f'<span class="gx__thumb"><span class="gx__play">{play}</span></span>' if p.get("video") else ""
        return f'''          <a class="gx gx--feat{extra}" href="blog/{slug}.html">{thumb}
            <span class="gx__t">{t}</span><span class="gx__d">{d}</span>
            <span class="gx__f"><span>{details(slug)}</span>{arrow}</span>
          </a>'''
    badge = f'<span class="gx__v" aria-label="Has a video">{play}</span>' if p.get("video") else arrow
    return f'''          <a class="gx{extra}" href="blog/{slug}.html">
            <span class="gx__t">{t}</span><span class="gx__d">{d}</span>
            <span class="gx__f"><span>{details(slug)}</span>{badge}</span>
          </a>'''

def build(sections):
    out = []
    for i, s in enumerate(sections):
        style = '' if i == 0 else ' style="margin-top: var(--s-9)"'
        more = f'\n        <a class="link" href="{s["more"]["href"]}">{s["more"]["label"]}</a>' if s.get("more") else ""
        # the featured card fills two columns and two rows of three; the last card widens so no row is left part-empty
        n = len(s["posts"])
        widen = {1: " gx--w3", 2: " gx--w2"}.get((n - 3) % 3, "") if n > 3 else ""
        feat = " gx--short" if n < 3 else ""
        cards = [card(s["posts"][0], featured=True, extra=feat)]
        cards += [card(x, extra=widen if j == n - 1 else "") for j, x in enumerate(s["posts"][1:], 1)]
        out.append(f'''      <div class="section-head guides-head"{style} id="{s["id"]}">
        <h2 data-fx-line>{html.escape(s["heading"], quote=False)}</h2>{more}
      </div>
      <div class="gx-grid">
{chr(10).join(cards)}
      </div>''')
    return "\n".join(out)

for page, key in (("resources.html", "resources"), ("real-estate.html", "real-estate")):
    f = root / page
    s = f.read_text()
    a, b = s.index("<!-- guides:start -->"), s.index("<!-- guides:end -->")
    s = s[:a] + "<!-- guides:start -->\n" + build(cat[key]) + "\n      " + s[b:]
    f.write_text(s)
    print("updated", page)
