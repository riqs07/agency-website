#!/usr/bin/env python3
"""Rebuild the guide grids on resources.html and real-estate.html from tools/posts.json.

  python3 tools/build-indexes.py

Everything between <!-- guides:start --> and <!-- guides:end --> on each page is replaced: topics on the left and a
two-column grid of guides with liquid covers (assets/ui/blog.css and blog.js). To add a post, add it to "posts" and to a
section in posts.json, then run this. "hook" is the short line on its cover; "video": true adds the play button.
"""
import json, html, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
cat = json.load(open(root / "tools" / "posts.json"))

import re
kinds = [("data-nextword", "Try the demo"), ("data-tokens", "Try the demo"), ("data-checkit", "Quiz"), ("data-picker", "Quiz"),
         ("data-steps", "Walkthrough"), ("data-fill", "Prompt builder"), ("data-scan", "Phrase checker"), ("data-compare", "Before and after")]

def items(slug):
    """Video, the interactive (from the page itself) and the read time, as (kind, label) pairs."""
    page = (root / "blog" / f"{slug}.html").read_text()
    body = page[page.index("<article"):page.index("</article>")]
    body = re.sub(r"<!-- (cover|more):start -->.*?<!-- \1:end -->", " ", body, flags=re.S)   # the filled-in cards aren't reading
    words = len(re.sub(r"<script.*?</script>|<[^>]+>", " ", body, flags=re.S).split())
    out = [("video", "Video")] if cat["posts"][slug].get("video") else []
    for attr, label in kinds:
        if attr in body:
            out.append((attr[5:], label)); break
    out.append(("time", f"{max(2, round(words / 230))} min read"))
    return out


# a topic list on the left and a two-column grid of guides, each with a liquid cover (assets/ui/blog.js)
icons = {
    "video": '<path d="M7 5.5v13l11-6.5z" fill="currentColor" stroke="none"/>',
    "checkit": '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="m8.5 12.2 2.4 2.4 4.6-5"/>',
    "picker": '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="m8.5 12.2 2.4 2.4 4.6-5"/>',
    "nextword": '<path d="M5 4l6 15 2-6.5L19.5 10.5z"/>', "tokens": '<path d="M5 4l6 15 2-6.5L19.5 10.5z"/>',
    "steps": '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
    "fill": '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
    "scan": '<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>',
    "compare": '<rect x="3.5" y="5" width="17" height="14" rx="3"/><path d="M12 5v14"/>',
    "time": '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
}

def svg(kind):
    return f'<svg viewBox="0 0 24 24" aria-hidden="true">{icons[kind]}</svg>'

def blog_card(slug, topic, label, n, base="blog/"):
    p = cat["posts"][slug]
    assert (root / "blog" / f"{slug}.html").exists(), f"missing blog/{slug}.html"
    t, d = html.escape(p["title"], quote=False), html.escape(p["card"], quote=False)
    word = html.escape(p.get("hook") or p.get("cover") or p["title"], quote=False)
    play = f'<span class="bc__play" role="img" aria-label="Has a video">{svg("video")}</span>' if p.get("video") else ""
    chips = "".join(f'<span class="bc__i bc__i--{k}">{svg(k)}{html.escape(l)}</span>' for k, l in items(slug) if k != "video")
    return f'''        <a class="bc" href="{base}{slug}.html" data-topic="{topic}" data-slug="{slug}">
          <span class="bc__cover" data-tint="{topic}" data-seed="{n}"><canvas aria-hidden="true"></canvas><span class="bc__chips">{chips}</span><span class="bc__word" aria-hidden="true">{word}</span>{play}</span>
          <span class="bc__t">{t}</span>
          <span class="bc__d">{d}</span>
        </a>'''

def build_blog(sections):
    total = sum(len(s["posts"]) for s in sections)
    topics = [f'          <button type="button" data-topic="all" aria-pressed="true">All guides<span>{total}</span></button>',
              '          <button type="button" data-topic="picks" aria-pressed="false" hidden>Picked for you<span></span></button>']
    topics += [f'          <button type="button" data-topic="{s["id"]}" aria-pressed="false">{html.escape(s["heading"], quote=False)}<span>{len(s["posts"])}</span></button>' for s in sections]
    more = "".join(f'\n        <a class="bl__more" href="{s["more"]["href"]}">{s["more"]["label"]} →</a>' for s in sections if s.get("more"))
    cards, n = [], 0
    for s in sections:
        for x in s["posts"]:
            n += 1
            cards.append(blog_card(x, s["id"], s["heading"], n))
    return f'''      <div class="bl">
        <nav class="bl__nav" aria-label="Topics">
{chr(10).join(topics)}{more}
        </nav>
        <div class="bl__grid" aria-live="polite">
{chr(10).join(cards)}
        </div>
      </div>'''

for page, key in (("resources.html", "resources"), ("real-estate.html", "real-estate")):
    f = root / page
    s = f.read_text()
    a, b = s.index("<!-- guides:start -->"), s.index("<!-- guides:end -->")
    s = s[:a] + "<!-- guides:start -->\n" + build_blog(cat[key]) + "\n      " + s[b:]
    f.write_text(s)
    print("updated", page)

# each guide page: its liquid (the same as its card) behind the title, and "Keep reading" as cards. The cards to show are
# the slugs in data-slugs on the <section class="gp-more">.
sections_all = cat["resources"] + cat["real-estate"]
topic_of = {}
for s_ in sections_all:
    for x in s_["posts"]:
        topic_of.setdefault(x, (s_["id"], s_["heading"]))
order = {x: i + 1 for i, x in enumerate(cat["posts"])}

def cover(slug):
    """The liquid behind the guide's title (same tint and patch as its card), and the chips for what's inside."""
    topic, _ = topic_of.get(slug, ("prompting", ""))
    p = cat["posts"][slug]
    chips = "".join(f'<span class="bc__i bc__i--{k}">{svg(k)}{html.escape(l)}</span>' for k, l in items(slug))
    return (f'<div class="gp-hero__bg" data-tint="{topic}" data-seed="{order[slug] * 3}"><canvas aria-hidden="true"></canvas></div>'
            f'<div class="gp-hero__chips">{chips}</div>')

for slug in cat["posts"]:
    f = root / "blog" / f"{slug}.html"
    s = f.read_text()
    if "<!-- cover:start -->" not in s:
        continue
    a, b = s.index("<!-- cover:start -->"), s.index("<!-- cover:end -->")
    s = s[:a] + "<!-- cover:start -->" + cover(slug) + s[b:]
    m = re.search(r'data-slugs="([^"]*)"', s)
    if m and "<!-- more:start -->" in s:
        cards = [blog_card(x, *topic_of.get(x, ("prompting", "")), order[x] * 3 + 1, base="") for x in m.group(1).split() if x in cat["posts"]]
        a, b = s.index("<!-- more:start -->"), s.index("<!-- more:end -->")
        s = s[:a] + "<!-- more:start -->\n" + "\n".join(cards) + "\n" + s[b:]
    f.write_text(s)
print("updated the guide pages")
