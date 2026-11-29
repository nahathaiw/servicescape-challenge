# ✱ The Servicescape Challenge

**A live classroom quiz and poll game that turns a meta-analysis of 80 studies into six minutes of play. Phones in hand, results on the big screen.**

**[▶ Play it solo](https://nahathaiw.github.io/servicescape-challenge/solo.html)** · [Project page](https://nahathaiw.github.io/servicescape-challenge/) · [Slides](https://nahathaiw.github.io/servicescape-challenge/slides.html) · [Host a live game](https://nahathaiw.github.io/servicescape-challenge/host.html)

![Solo mode: the big screen and the phone side by side](docs/demo.gif)

We built this for a team article presentation in Cross-Cultural Marketing at National Tsing Hua University. Instead of a slide-based quiz, the class plays a real-time game built on the paper's findings: why signs matter most at airports, why staff matter most in restaurants, and why no single part of a service space wins everywhere.

| Big screen | Phone |
|---|---|
| ![Big screen during a question](docs/host-question.png) | ![Phone during a question](docs/phone-question.png) |
| ![Big screen after the reveal](docs/host-reveal.png) | ![Phone after the reveal](docs/phone-reveal.png) |

## How a game runs

1. **The host opens `host.html` on the projector.** A five-letter room code and a QR code appear.
2. **Everyone scans and picks a nickname.** No app, no accounts.
3. **Six minutes of play:**
   - 3 timed quiz questions (20 s each) with speed scoring
   - a top-3 leaderboard
   - 2 opinion polls with discussion prompts
   - a live word cloud the host can moderate by clicking words
   - a closing takeaway

Presenter keys: `→` / `Space` / clicker = next step, `←` = back, `F` = fullscreen. Add `?no3d` to any page to switch the 3D off.

## Features

- **Realtime rooms.** Firebase Realtime Database syncs the host and every phone, and each game gets its own room.
- **Fair speed scoring.** Answers carry server timestamps, so network lag doesn't cost points: 1,000 points for an instant correct answer, 500 at the buzzer.
- **Security rules** ([`database.rules.json`](database.rules.json)). Only the room's host can change slides or award points. A player can write only their own answer, only once, and only while that question's timer is open.
- **Three modes on one engine:**
  - live (Firebase)
  - offline demo across browser tabs (`localStorage` + `BroadcastChannel`)
  - solo, with 24 simulated classmates running in memory
- **Exploded 3D café.** A tiny 3D renderer written from scratch on `<canvas>` (no libraries). The café splits into five floating layers, one per servicescape dimension, follows the mouse on the big screen, and turns with the phone's tilt or a drag. At each reveal, the winning layer lifts out and lights up.
- **Poke the big screen.** While waiting, players tap **Poke** on their phones; the café jiggles and their name floats up on the projector. Pokes are stored outside the room data, so 30 tapping phones don't slow down anyone's quiz.
- **Hand-drawn animated SVG.** Nine line illustrations matching the presentation deck, animated with CSS and switched off for `prefers-reduced-motion` users.
- **No framework, no build step.** Vanilla JavaScript modules and CSS, hosted on GitHub Pages.

## Project structure

```
index.html            project page
solo.html             play alone against simulated classmates
slides.html           the team presentation (25 slides) the game was part of
host.html             big screen for the presenter
play.html             phone view for players
assets/
  content.js          every question, answer and finding (with sources)
  game.js             shared game engine: state, scoring, leaderboard, word cloud
  store.js            realtime store: Firebase, demo (tabs) and memory backends
  views.js            big-screen and phone rendering
  art.js              animated SVG illustrations
  cafe3d.js           the exploded 3D café (canvas renderer, tilt, pokes)
  host.js · play.js · solo.js   page controllers
  firebase-config.js  your Firebase web config goes here
database.rules.json   Realtime Database security rules
slides/               slide images (student IDs removed)
```

## Run it locally

```bash
python3 -m http.server 8000
```

- **Project page:** open `http://localhost:8000/`.
- **Solo mode:** open `http://localhost:8000/solo.html`.
- **Live game without Firebase:** open `host.html?demo`, then click **open a test phone** (bottom-left) to add players in other tabs on the same computer.

## Set up live play (Firebase, free)

1. **Create a project.** In the [Firebase console](https://console.firebase.google.com), add a project. Google Analytics can stay off.
2. **Turn on anonymous sign-in.** Go to **Build → Authentication → Get started → Sign-in method → Anonymous → Enable**.
3. **Create the database.** Go to **Build → Realtime Database → Create database**, pick **Singapore (asia-southeast1)** and start in **locked mode**.
4. **Paste the rules.** In the database's **Rules** tab, paste the contents of `database.rules.json` and click **Publish**.
5. **Add the web config.** Go to **Project settings → Your apps → Web (`</>`)**, register an app, and copy its config into `assets/firebase-config.js`. The config must include `databaseURL`.

Firebase web config values are public by design; the security rules are what protect the data. The free Spark plan allows 100 simultaneous connections, which is plenty for a class.

## The research

Wang, P., Wu, L., Gao, L., & Mattila, A. S. (2025). The servicescape and its impact on consumer satisfaction: A meta-analysis. *Psychology & Marketing, 42*(3), 799–816. https://doi.org/10.1002/mar.22152

All questions and numbers come from the paper's Tables 2–4. ρ values are corrected correlations: they show how strongly each dimension is linked to satisfaction, not proof of cause. In solo mode the other players, their answers and their words are simulated.

## Credits

Designed and built by [Nahathai Wonganawat](https://github.com/nahathaiw) and Poonsook Wattanakul. Code is released under the [MIT License](LICENSE).
