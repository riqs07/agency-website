# Steele Software website

AI training for Triangle small businesses and real estate agents. A static site with no build
step and no dependencies.

- `index.html` is the home page: the quote intro, the "AI, made simple." hero, the opening photo window
  and the liquid "Ready when you are" band.
- `training.html`, `resources.html`, `about.html` and `real-estate.html` (the hub for agents) are the other pages.
- `blog/` holds the free guides (styled by `assets/ui/post.css`). `tools/posts.json` lists them; run
  `python3 tools/build-indexes.py` to rebuild the guide grids on Resources and the agent hub and each guide's cover and
  "Keep reading" cards, and `python3 tools/new-post.py` to start a new guide.
  `tools/WIDGETS.md` has the interactive widgets, and `CONTENT.md` tracks the guides, video outlines and facts to check.
- `assets/system.css` and `assets/system.js` are the design system (off-white and deep navy, Hedvig Letters). `assets/ui/hero.*` runs the home hero and closing band, `assets/ui/learn.*` the guide widgets,
  `assets/ui/starter.*` the "Not sure where to start?" card on Resources.
- `assets/fx/` adds scroll effects: smooth scrolling (Lenis, MIT, vendored), headline reveals and a wind warp on
  photographs. Each one switches off with `data-fx` on `<html>`; see the top of
  `assets/fx/fx.js`.
- Stand-in photos come from Wikimedia Commons, with credits in `credits.html`. `fonts.html`, `lab.html` and
  `heroes/` are design test pages.
- `wireframes/` keeps the first structure wireframes for reference.

## Run locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. Any static server works, for example `npx serve .`.

## Before launch

- **Copy:** text is a working draft.
- **Form:** the booking form on the home page doesn't send anything yet. Set `data-endpoint` on the form to a
  form service (Formspree, Basin, a Vercel function).
- **Photos:** replace the stand-in photos and the About page placeholder.

## Deploy

Any static host works. On Vercel, import the repo with no framework preset and no build command.
