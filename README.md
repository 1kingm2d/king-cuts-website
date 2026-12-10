# King Cuts — Website V2 (AAA interactive build)

Zero backend, zero build step. Static files only — deploy the folder as-is
(Render, Vercel, Netlify, GitHub Pages all work).

## Live

- https://king-cuts.onrender.com (Render static site, auto-deploys from `main`)

## Edit your details

Everything editable lives in one block at the top of `index.html` (`<head>`):

```js
window.KC = {
  email: "kingcutsmedia@gmail.com",
  xUrl: "https://x.com/king_cutsmedia",
  instagramUrl: "https://www.instagram.com/king_cutsmedia/"
};
```

- **Email** — used in the contact card, copy button, and the brief form (mailto).
- **Socials** — X and Instagram links in Contact + Footer.
- **Testimonials** — the quotes in the marquee are placeholders. Swap the text
  inside `#quotesTrack` in `index.html` with real client quotes when you have them.
- **Stats** — the numbers (500+ clips, 40M+ views) in the stats band are
  placeholders. Edit the `data-count` values in the `#stats` section.

## What's interactive (no libraries, all vanilla)

- Preloader with animated logo + % counter
- Custom cursor (dot + ring, morphs into a gold "PLAY" badge over clips)
- Hero: canvas particle field with mouse parallax + per-letter title reveal
- Work grid: 6 procedurally animated "clip" canvases — hover to "play" (they speed up, zoom, progress bar runs)
- The Edit Bay: fake NLE timeline — playhead follows your cursor, waveform + timecode react live
- Magnetic buttons, 3D tilt cards, glow-follow pricing cards
- Count-up stats, scroll progress bar, scroll reveals, film grain + vignette
- FAQ accordion, mobile menu, mailto brief form, copy-email toast
- `prefers-reduced-motion` respected throughout

## Local preview

Open `index.html` directly, or:

```bash
npx serve .
```

## Deployment

Render static site: root directory = repo root, no build command, publish directory `./`.
