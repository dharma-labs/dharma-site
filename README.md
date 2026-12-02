# DHARMA

Two Android apps, two pages, one developer.

- `/` — the gate. Two doors.
- `/aham/` — AHAM, a video player. The story is a glowing butterfly crossing a night meadow; the scroll draws its flight path.
- `/aham-music/` — AHAM Music, a local-file player. The story is a seed of light travelling a river past lotus, under a warm sky.

## How it is built

Plain HTML, CSS and three small scripts. No build step, no framework, no dependencies, nothing bundled — Vercel serves the directory as it is.

- `styles.css` — the shared system: bone ink on a page-owned dark, and a five-voice type stack. Body copy rides on the **system face** (same move Galib makes — no font tax, no generic web-font tell). **Doto** is the masthead and the brand mark: it only ever spells DHARMA, AHAM, or the name in a download bar, and it is the one dotted, machine-cut thing on the site, so it can never be mistaken for a word. Anything set beside it in the **system sans** (`.plain`) is deliberately *not* dotted — "AHAM Music" is two faces, because one is the fork and the other says what it forks. **Bricolage Grotesque** carries every headline, set narrow and heavy on line one, wide and light on line two, the way a compositor would. **Newsreader italic** is the personal voice, and it only ever gets a screen of its own. **JetBrains Mono** is only ever data.
- Surfaces are glass and radius, not boxes: 14/22/30px corners and full pills, `saturate(180%) blur(20px)` on anything that floats, and a `0 0 0 1px` hairline ring instead of a border, so nothing has a hard edge to sit on. Each page owns exactly one accent, and every glow is composed from its `--accent-rgb` triple so the same rule works in both skies.
- `aham.css` / `music.css` — the two worlds. Cold moth-light for AHAM, ember for AHAM Music, because those are the colours in the real screenshots.
- `theme.css` — the light theme, loaded last. It is not an inversion: it restates every ambient surface, so each page gets its own daytime scene rather than a washed-out night. See *Two skies* below.
- `site.js` — reveals, the night sky and the drifting motes, download press feedback, and the pointer-driven width axis on the display type.
- `flight.js` — the one dramatic moment on each page: a creature tracks an SVG path as you scroll, the trail draws behind it, and the story text arrives at its waypoints.
- `carousel.js` — the app preview. One screen in focus, its neighbours leaning in at the edges, stepped by arrow, key, dot, drag or a tap on the neighbour itself. It opens on the middle screen, not the first, because two neighbours leaning in is what tells the reader the strip keeps going.

## Four blocks, never seven

Every opening screen is one vertical axis, centred, and nothing else is allowed in the fold: the mark, a label, a headline, one sentence, one press, then the horizon. The version, the size and the licence are said once each, by the button, the HUD and the spec sheet — never under the headline. The personal note is not a footnote beside the copy; it is its own section between the story and the download, given a whole screen of air.

The app preview comes **first**, immediately under the hero, because "what does it look like" is the second question a reader asks and the flight story is the third. `/` is the same idea at a smaller scale: one rounded sheet of glass lying on a black desk, lit from two corners, with the dot-matrix nameplate, both downloads in the first screen, and two doors under them. Each door carries a name, one line, and a download in its own colour — the card itself is the link, so there is no second "enter" line, and the screenshot stands upright inside the card instead of bleeding off the corner.

## Two skies

`data-theme` on `<html>` is set by a two-line script in each `<head>` before the first paint — `localStorage` if you have pressed the dial, otherwise your OS. The dial in the HUD flips it and remembers.

Dark is the default and the whole site is written for it first. Light is a separate art pass in `theme.css`: AHAM becomes a dawn meadow (stars gone, ridges re-lit from below, mist and motes turned to white, the insect read as shade rather than silhouette, the flight trail re-inked); AHAM Music becomes a pond at morning (the universe behind the trees turns to sun haze, the water to a pale mirror, the lotus banks to line drawings with a shadow); `/` becomes near-white paper lying on a grey-blue desk, with the desk darkened so the sheet still separates from it. The gate's accent moves from moth-blue to ink-blue, and Doto goes to its heaviest weight because dot-matrix needs mass or the dots merge into grey on paper. Text halos, shadows, grain blend mode and the screenshot dimming are all restated, because a glow that works on black is a smudge on cream.

## Two behaviours, not one layout

A desktop reader and a phone flicker want different things, so they get them:

- **Desktop** keeps the download pinned in the HUD, the headline loosens its width as the pointer nears, the insect follows the cursor, story acts sit in the corners, and the preview answers to arrow keys and drag.
- **Phones** get both gate downloads in the first screen as full-width bars, the download in a glass bar under the thumb (always, on every page), the two hero buttons stacked one per row so a thumb has something to hit, the cross-link dropped out of the HUD below 560px, a shorter story to push through, swipe instead of drag, arrows removed, and the door artwork pushed behind the text at low opacity so the type stays readable.

Everything degrades with `prefers-reduced-motion`: the acts all appear, the trail is drawn, nothing moves.

## Where the content comes from

- Screenshots in `assets/` are the apps as they actually ship.
- The butterfly is the path data from `ic_aham_mark.xml`; the lotus banks on the water are drawn for this page. Both doors carry the app's own mark: the butterfly for AHAM, the Devanagari अ for AHAM Music.
- Download buttons point straight at the release assets, so one press starts the APK:
  `dharma-labs/ahamm` v0.8 and `dharma-labs/ahamusic` v1.0.0.
- AHAM v0.8 is debug-signed. It is not hidden and it is not a paragraph — the file is called `AHAM-0.8-debug.apk`, and that is what the spec sheet prints.
- `favicon.svg` is the same insect as the hero, drawn as four filled wings at a side angle rather than a top-down silhouette, so it still reads as one creature at 16px.

## Privacy

No analytics, no fonts-of-the-day service, no third-party script, no cookies. `vercel.json` adds `Permissions-Policy` opting out of `camera`, `microphone`, `geolocation`, `interest-cohort` and `browsing-topics`, plus `nosniff`, `SAMEORIGIN` and a strict referrer policy. Google Fonts is the only external request the pages make.

## Deploy

```sh
cd site && vercel deploy --prod --yes
```

Live at https://dharma-labs-apps.vercel.app
