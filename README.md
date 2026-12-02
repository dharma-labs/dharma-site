# DHARMA

Two Android apps, two pages, one developer.

- `/` — the gate. Two doors.
- `/aham/` — AHAM, a video player. The story is a glowing butterfly crossing a night meadow; the scroll draws its flight path.
- `/aham-music/` — AHAM Music, a local-file player. The story is a seed of light travelling a river past lotus, under a warm sky.

## How it is built

Plain HTML, CSS and three small scripts. No build step, no framework, no dependencies, nothing bundled — Vercel serves the directory as it is.

- `styles.css` — the shared system: bone ink on a page-owned dark, and a three-voice type stack. Body copy rides on the **system face** (same move Galib makes — no font tax, no generic web-font tell). **Bricolage Grotesque** carries every headline, set narrow and heavy on line one, wide and light on line two, the way a compositor would. **Newsreader italic** is the personal voice, and it only ever gets a screen of its own. **JetBrains Mono** is only ever data. Corner brackets and mono readouts are the only "HUD" gestures; each page gets exactly one accent.
- `aham.css` / `music.css` — the two worlds. Cold moth-light for AHAM, ember for AHAM Music, because those are the colours in the real screenshots.
- `site.js` — reveals, the night sky and the drifting motes, download press feedback, and the pointer-driven width axis on the display type.
- `flight.js` — the one dramatic moment on each page: a creature tracks an SVG path as you scroll, the trail draws behind it, and the story text arrives at its waypoints.
- `carousel.js` — the app preview. One screen in focus, its neighbours leaning in at the edges, stepped by arrow, key, dot, drag or a tap on the neighbour itself.

## Four blocks, never seven

Every opening screen is cut to the same shape — a label, a headline, one sentence, one press. Nothing else is allowed in the fold:

- The version, the size and the licence are said once each, by the button, the HUD and the spec sheet. They are not repeated under the headline.
- The personal note is not a footnote beside the copy. It is its own section between the story and the download, given a whole screen of air.
- The two doors on `/` carry a name, one line, and a download. The card itself is the link, so there is no second "enter" line. The screenshot stands upright inside the card instead of bleeding off the corner.

## Two behaviours, not one layout

A desktop reader and a phone flicker want different things, so they get them:

- **Desktop** keeps the download pinned in the HUD, the headline loosens its width as the pointer nears, the insect follows the cursor, story acts sit in the corners, and the preview answers to arrow keys and drag.
- **Phones** get the download in a glass bar under the thumb (always, on every screen), a shorter story to push through, swipe instead of drag, arrows removed, and the door artwork pushed behind the text at low opacity so the type stays readable.

Everything degrades with `prefers-reduced-motion`: the acts all appear, the trail is drawn, nothing moves.

## Where the content comes from

- Screenshots in `assets/` are the apps as they actually ship.
- The butterfly is the path data from `ic_aham_mark.xml`; the lotus is drawn for this page.
- Download buttons point straight at the release assets, so one press starts the APK:
  `dharma-labs/ahamm` v0.8 and `dharma-labs/ahamusic` v1.0.0.
- AHAM v0.8 is debug-signed; the page says so instead of hiding it.

## Privacy

No analytics, no fonts-of-the-day service, no third-party script, no cookies. `vercel.json` adds `Permissions-Policy` opting out of `camera`, `microphone`, `geolocation`, `interest-cohort` and `browsing-topics`, plus `nosniff`, `SAMEORIGIN` and a strict referrer policy. Google Fonts is the only external request the pages make.

## Deploy

```sh
cd site && vercel deploy --prod --yes
```

Live at https://dharma-labs-apps.vercel.app
