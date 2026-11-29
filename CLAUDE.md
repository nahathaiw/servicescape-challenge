# The Servicescape Challenge: project notes for Claude Code

## What this is
A live classroom quiz/poll game (Kahoot-style) for a Cross-Cultural Marketing team presentation at NTHU,
built on Wang, Wu, Gao & Mattila (2025), "The servicescape and its impact on consumer satisfaction: A meta-analysis",
Psychology & Marketing 42(3), 799–816. It replaces Part 3 of the team's slide deck (~6 minutes) and doubles as a
portfolio piece for Nahathai Wonganawat (github.com/nahathaiw).

Live site: https://nahathaiw.github.io/servicescape-challenge/ (GitHub Pages, repo `nahathaiw/servicescape-challenge`, branch `main`, root).
Her separate portfolio site is the `nahathaiw.github.io` repo. Don't touch it from here.

## Pages
- `index.html`: portfolio/landing page (hero, how it works, slides preview, research, how it's built)
- `solo.html`: play alone against 24 simulated classmates (in-memory store, no Firebase)
- `host.html`: projector screen. Creates a 5-letter room, shows QR + code. Keys: → / Space / clicker = next, ← = back, F = fullscreen
- `play.html`: phone view (`?room=CODE`)
- `slides.html`: viewer for the 25-slide team deck (images in `slides/`, student IDs already painted out)

## Game flow (assets/content.js → SLIDES)
lobby → Q1 airport → Q2 restaurant → Q3 "What's the big lesson?" → leaderboard (top 3) → poll 1 → poll 2 → word cloud → closing.
- Q1 and Q2 answers are the five dimension names exactly as on slide 5 of the deck, in this order (A–E):
  Ambient conditions · Spatial layout & functionality · Signs, symbols & artifacts · Employees · Other customers.
  Q1 correct = C (ρ 0.76), Q2 correct = D (ρ 0.80). Q3 keeps its own statement options (correct: "It depends on customers' goals and context").
- Quiz phases: `ready` → `question` (20 s timer) → `reveal`. Polls: `question` → `reveal`. Scoring: 1000 → 500 by speed (server timestamps).
- Every number must come from the paper (Tables 2–4) / the deck. Never invent findings. ρ = corrected correlation, not causation.

## Code layout (vanilla ES modules, no framework, no build step)
- `assets/store.js`: one API, three backends: Firebase RTDB (live), demo (`?demo`, localStorage + BroadcastChannel across tabs), memory (solo).
  Pokes are stored at `pokes/{room}/{uid}`, outside `rooms/{room}`, so phones never download them.
- `assets/game.js`: shared engine: `derive()` state, `makeHost()` (next/prev/reveal/auto-reveal), scoring, leaderboard, word cloud.
- `assets/views.js`: renders big screen (1600×900 stage, scaled) and phone. Views rebuild only when a key changes; live bits are patched so animations don't restart.
- `assets/cafe3d.js`: hand-written canvas 3D "exploded café" (5 layers = 5 dimensions): mouse on stage, tilt/drag on phones, pokes jiggle it.
  Canvas is absolutely positioned and sized from its parent (prevents a resize feedback loop). `?no3d` turns 3D off.
- `assets/art.js`: animated SVG line illustrations. `assets/style.css`: deck theme (cream #F4F1E9, black #111, yellow #FFD600; Archivo Narrow / Inter / JetBrains Mono).
- `assets/firebase-config.js`: public web config for project `servicescape-challenge-2026` (asia-southeast1). Safe to commit.
- `database.rules.json`: Realtime Database rules. After changing it, the rules must be pasted into Firebase console → Realtime Database → Rules → Publish (not deployed by git).

## Cache busting (important)
GitHub Pages caches CSS/JS for ~10 minutes. Every `assets/*.css|js` reference in the HTML files and every
`import ... from './x.js?v=N'` inside `assets/` carries `?v=N`. **Bump N everywhere whenever you change any asset**, e.g.:
```bash
V=6; sed -i -E "s/\?v=[0-9]+/?v=$V/g" *.html assets/*.js
```

## Testing
```bash
python3 -m http.server 8000
# solo:  http://localhost:8000/solo.html
# live without Firebase: http://localhost:8000/host.html?demo  (then "open a test phone" bottom-left)
```
Check the browser console for errors; test phone layout at ~390px wide.

## Owner preferences
- Plain, easy English on screen; deck look and feel everywhere.
- Keep it working on the free Firebase Spark plan (100 simultaneous connections).
- Don't commit secrets; don't add paid services; ask before changing the question content.
