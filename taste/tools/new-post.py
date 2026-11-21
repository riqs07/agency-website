#!/usr/bin/env python3
"""Make a blog post page from a body fragment.

  python3 tools/new-post.py meta.json body.html

meta.json: {"slug": "what-is-rag", "h1": "What is RAG?", "title": "What is RAG? …(SEO title)",
            "description": "…", "date": "2026-11-21", "section": "general" or "real-estate",
            "video": null or {"title": "What is RAG? in 4 minutes", "minutes": 4}}
body.html: everything after the byline: lead paragraph, sections, Common questions, Keep reading.
Writes blog/<slug>.html with the head, nav, structured data (Article, FAQ from "Common questions"), the video slot
right after the lead paragraph, and the footer. After that, the page itself is the thing to edit.
"""
import json, re, sys, html, pathlib
from datetime import date as _d

root = pathlib.Path(__file__).resolve().parent.parent
meta = json.load(open(sys.argv[1]))
body = open(sys.argv[2]).read().strip()
slug, h1, title, desc = meta["slug"], meta["h1"], meta["title"], meta["description"]
day = meta.get("date", "2026-11-21")
nice = _d.fromisoformat(day).strftime("%B %-d, %Y")
re_section = meta.get("section") == "real-estate"
crumb = '<a class="link" href="../real-estate.html">Real estate guides</a>' if re_section else '<a class="link" href="../resources.html">Free guides</a>'

video = meta.get("video")
if video:
    slot = f'''<figure class="vid" data-video="">
<button class="vid__frame" type="button" aria-label="Play video: {html.escape(video["title"])}"><span class="vid__play"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg></span><span class="vid__soon">Video coming soon</span></button>
<figcaption><span class="vid__title">{html.escape(video["title"])}</span><span>{video["minutes"]} min</span></figcaption>
</figure>'''
    body = re.sub(r'(<p class="lead">.*?</p>)', lambda m: m.group(1) + "\n" + slot, body, count=1, flags=re.S)

strip = lambda t: html.unescape(re.sub(r"<[^>]+>", "", t)).strip()
faq = []
if "<h2>Common questions</h2>" in body:
    part = body.split("<h2>Common questions</h2>", 1)[1].split("<h2>", 1)[0]
    faq = re.findall(r"<h3>(.*?)</h3>\s*<p>(.*?)</p>", part, flags=re.S)

article = {"@context": "https://schema.org", "@type": "Article", "headline": title, "description": desc,
           "datePublished": day, "dateModified": day, "inLanguage": "en",
           "author": {"@type": "Person", "name": "T"}, "publisher": {"@type": "Organization", "name": "Steele Software"}}
ld = f'<script type="application/ld+json">{json.dumps(article, ensure_ascii=False)}</script>'
if faq:
    f = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": strip(q), "acceptedAnswer": {"@type": "Answer", "text": strip(a)}} for q, a in faq]}
    ld += f'\n<script type="application/ld+json">{json.dumps(f, ensure_ascii=False)}</script>'

shell = (root / "blog" / "what-is-an-llm.html").read_text()
head_end = shell.index('<script type="application/ld+json">')
head = shell[:head_end]
head = re.sub(r"<title>.*?</title>", f"<title>{html.escape(title, quote=False)} | Steele Software</title>", head)
for prop in ('name="description"', 'property="og:description"'):
    head = re.sub(rf'({prop} content=")[^"]*', lambda m: m.group(1) + html.escape(desc), head)
head = re.sub(r'(property="og:title" content=")[^"]*', lambda m: m.group(1) + html.escape(title), head)
head = re.sub(r'(article:published_time" content=")[^"]*', lambda m: m.group(1) + day, head)
head = re.sub(r'blog/[a-z0-9-]+\.html">', f'blog/{slug}.html">', head)

after_ld = shell[shell.index("</head>"):]
nav = after_ld[:after_ld.index('<div class="wrap">') + len('<div class="wrap">')]
tail = after_ld[after_ld.index('<p class="note">'):]
if re_section:  # agents go to the real estate landing page to book
    tail = re.sub(r'<p class="note">.*?</p>\n<p class="cta">.*?</p>',
        '<p class="note">Want this set up in your own accounts? The 30-minute AI Workflow Audit for agents is free, in person across the Triangle or on Zoom.</p>\n'
        '<p class="cta"><a class="btn btn--primary" href="../../index.html#book">Book a free audit</a></p>', tail, count=1, flags=re.S)

byline = f'<p class="meta">{crumb}</p>\n<h1>{h1}</h1>\n<p class="meta">By T, Steele Software, Raleigh. Updated <time datetime="{day}">{nice}</time>.</p>\n'
out = head + ld + "\n" + nav + "\n" + byline + body + "\n" + tail
(root / "blog" / f"{slug}.html").write_text(out)
print(f"wrote blog/{slug}.html ({len(faq)} FAQ, video: {'yes' if video else 'no'})")
