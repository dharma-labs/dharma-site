# DHARMA

Two Android apps, two pages, one developer.

- `/` — the gate. Two doors.
- `/aham/` — AHAM, a video player. The story is a glowing butterfly crossing a night meadow; the scroll draws its flight path.
- `/aham-music/` — AHAM Music, a local-file player. The story is a seed of light travelling a river past lotus, under a warm sky.

## How it is built

Plain HTML, CSS and two small scripts. No build step, no framework, no dependencies, nothing bundled — Vercel serves the directory as it is.

- `styles.css` — the shared system: bone ink on a page-owned dark, Inter for UI, Tiro Devanagari Hindi (the type the apps themselves ship) for voice, JetBrains Mono for data. Corner brackets and mono readouts are the only "HUD" gestures; each page gets exactly one accent.
- `aham.css` / `music.css` — the two worlds. Cold moth-light for AHAM, ember for AHAM Music, because those are the colours in the real screenshots.
- `site.js` — reveals, the night sky and the drifting motes, download press feedback.
- `flight.js` — the one dramatic moment on each page: a creature tracks an SVG path as you scroll, the trail draws behind it, and the story text arrives at its waypoints.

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
