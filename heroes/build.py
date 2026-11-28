#!/usr/bin/env python3
"""Wrap each parts/hero-N.html (its <style>, markup and <script>) in the shared page: head, nav, the section after the
hero and the scripts. Run: python3 build.py"""
import pathlib, re
here = pathlib.Path(__file__).parent
TITLES = {1: "The statement"}
nav = '''<header class="hx-nav"><a class="hx-logo" href="../index.html"><i></i>Steele Software</a>
<nav class="hx-links"><a href="../training.html">Training</a><a href="../resources.html">Resources</a><a href="../about.html">About</a></nav>
<div class="nav__actions"><a class="hx-book" href="../index.html#book">Book a free session</a></div></header>'''
after = '''<section class="hx-after">
<h2>Plain-English AI training for the people who run the business.</h2>
<div class="hx-after__grid">
<a href="../blog/what-is-an-llm.html"><b>What is an LLM?</b><span>How ChatGPT and Claude write, one word at a time.</span></a>
<a href="../blog/listing-descriptions-with-ai.html"><b>Listing descriptions with AI</b><span>A brief that gets specific copy, not “stunning.”</span></a>
<a href="../blog/daily-ai-routine-for-agents.html"><b>A daily AI routine</b><span>Five short AI habits that save real time.</span></a>
</div></section>'''
for n, title in TITLES.items():
    src = (here / "parts" / f"hero-{n}.html")
    if not src.exists(): continue
    part = src.read_text()
    styles = "\n".join(re.findall(r"<style>.*?</style>", part, re.S))
    scripts = "\n".join(re.findall(r"<script>.*?</script>", part, re.S))
    body = re.sub(r"<style>.*?</style>|<script>.*?</script>", "", part, flags=re.S).strip()
    # anything after <!--after--> in a part goes below the shared section instead of above it
    body, _, tail = body.partition("<!--after-->")
    page = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Hero {n}: {title} | Steele Software</title>
<meta name="robots" content="noindex">
<link rel="icon" href="../favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@300..700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="shared.css">
<script src="../assets/ui/theme.js"></script>
{styles}
</head>
<body data-hero="{n}">
{nav}
<main>
{body}
{after}
{tail}
</main>
<script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js"></script>
<script src="../assets/fx/lenis.min.js"></script>
<script>
// smooth scrolling, tied to GSAP so scroll-driven animations stay in step
gsap.registerPlugin(ScrollTrigger);
if (!matchMedia('(prefers-reduced-motion: reduce)').matches && window.Lenis) {{
  const lenis = new Lenis({{ lerp: 0.09, autoRaf: false }});
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
}}
</script>
<script src="shared.js"></script>
{scripts}
</body>
</html>'''
    (here / f"hero-{n}.html").write_text(page)
    print("built", f"hero-{n}.html")
