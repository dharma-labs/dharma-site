# DHARMA

Two Android apps, two pages, one developer.

- `/` — the gate. Two doors, and who we are at the bottom.
- `/aham/` — AHAM, a video player. A night meadow in cold moth-light; the insect is the only living thing on the page.
- `/aham-music/` — AHAM Music, a local-file player. A pond at rest under a warm sky, with the Devanagari अ breathing on it.

## How it is built

Plain HTML, CSS and two small scripts. No build step, no framework, no dependencies, nothing bundled — Vercel serves the directory as it is.

- `styles.css` — the shared system: bone ink on a page-owned dark, and a five-voice type stack. Body copy rides on the **system face** (same move Galib makes — no font tax, no generic web-font tell). **Doto** is the masthead and the brand mark: it only ever spells DHARMA, AHAM, or the name in a download bar, and it is the one dotted, machine-cut thing on the site, so it can never be mistaken for a word. It also needs 34px or more before the dots resolve — below that it reads as a struck-through smudge, which is why it appears at the wordmark and the door names and nowhere else. Anything set beside it in the **system sans** (`.plain`) is deliberately *not* dotted — "AHAM Music" is two faces, because one is the fork and the other says what it forks. **Bricolage Grotesque** carries every headline, set narrow and heavy on line one, wide and light on line two, the way a compositor would. **Newsreader** does two jobs: italic for the personal voice, which only ever gets a screen of its own, and roman for the manifesto, because a belief reads as boilerplate in a UI face. **JetBrains Mono** is only ever data.
- Surfaces are glass and radius, not boxes: 14/22/30px corners and full pills, `saturate(180%) blur(20px)` on anything that floats, and a `0 0 0 1px` hairline ring instead of a border, so nothing has a hard edge to sit on. Each page owns exactly one accent, and every glow is composed from its `--accent-rgb` triple so the same rule works in both skies.
- `aham.css` / `music.css` — the two worlds. Cold moth-light for AHAM, ember for AHAM Music, because those are the colours in the real screenshots.
- `theme.css` — the light theme, loaded last. It is not an inversion: it restates every ambient surface, so each page gets its own daytime scene rather than a washed-out night. See *Two skies* below.
- `site.js` — reveals, the night sky and the drifting motes, download press feedback, and the pointer-driven width axis on the display type.
- `carousel.js` — the app preview. One screen in focus, its neighbours leaning in at the edges, stepped by arrow, key, dot, drag or a tap on the neighbour itself. It opens on the middle screen, not the first, because two neighbours leaning in is what tells the reader the strip keeps going.

## Four blocks, never seven

Every opening screen is one vertical axis, centred, and nothing else is allowed in the fold: the mark, a label, a headline, one sentence, one press, then the horizon. The version, the size and the licence are said once each, by the button, the HUD and the spec sheet — never under the headline. The personal note is not a footnote beside the copy; it is its own section between the preview and the download, given a whole screen of air.

The app preview comes **first**, immediately under the hero, because "what does it look like" is the second question a reader asks and what it costs them is the third. `/` is the same idea at a smaller scale: one sheet of glass lying on a black desk, floating with a visible gap on all four sides and starting below the HUD, so the desk is still legible as a surface and not just a background. It is lit from the top edge (a lamp above the sheet) and from two corners, and the top edge carries a 1px inset highlight so the paper has a rim. On a phone the gap narrows to 10px but never closes — edge-to-edge would erase the only metaphor the page has. Under the sheet sit the dot-matrix nameplate, both downloads in the first screen, and two doors. Each door carries a name, one line, and a download in its own colour — the card itself is the link, so there is no second "enter" line, and the screenshot stands upright inside the card instead of bleeding off the corner.

The last block is the only one that argues rather than describes, so it is the only one in a book face. English on the left states the position; the Hindi poem on the right makes the same argument in the voice it was actually written in. The seam between them is a 1px gradient thread, vertical on a desk and turned horizontal on a phone, so the two halves still meet at a join instead of becoming two cards.

## Two skies

`data-theme` on `<html>` is set by a two-line script in each `<head>` before the first paint — `localStorage` if you have pressed the dial, otherwise your OS. The dial in the HUD flips it and remembers.

Dark is the default and the whole site is written for it first. Light is a separate art pass in `theme.css`: AHAM becomes a dawn meadow (stars gone, ridges re-lit from below, mist and motes turned to white, the insect read as shade rather than silhouette); AHAM Music becomes a pond at morning (the universe behind the trees turns to sun haze, the water to a pale mirror, the lotus banks to line drawings with a shadow); `/` becomes near-white paper lying on a grey-blue desk, with the desk darkened so the sheet still separates from it and the lamp highlight on its top edge replaced by a white rim, as if the paper is catching a window rather than a bulb. In the manifesto the Hindi closing couplet drops from moth-blue to ink-blue, because a pale glow that carries a line on black is invisible on cream. The gate's accent moves from moth-blue to ink-blue, and Doto goes to its heaviest weight because dot-matrix needs mass or the dots merge into grey on paper. Text halos, shadows, grain blend mode and the screenshot dimming are all restated, because a glow that works on black is a smudge on cream.

## Two behaviours, not one layout

A desktop reader and a phone flicker want different things, so they get them:

- **Desktop** keeps the download pinned in the HUD, the headline loosens its width as the pointer nears, the insect follows the cursor, and the preview answers to arrow keys and drag.
- **Phones** get both gate downloads in the first screen as full-width bars, the download in a glass bar under the thumb (always, on every page), the two hero buttons stacked one per row so a thumb has something to hit, the nav dropped to a second row of the HUD rather than shrunk, swipe instead of drag, arrows removed, and the door artwork pushed behind the text at low opacity so the type stays readable.

Everything degrades with `prefers-reduced-motion`: nothing moves, nothing is drawn, every surface simply sits there.

## The chrome

The HUD is the same on all three pages: the insect and DHARMA at the left, the three destinations in a glass pill held dead centre, and the dial at the right. The pill is absolutely centred rather than flex-spaced, because the gate's right hand is one button and the app pages' is a button plus a download, and flex would park the nav off the middle of the screen depending on which page you are on. The page you are standing on keeps the accent colour. There is no back arrow and no version tag up here — the version is said by the download bar and the spec sheet, and the way back is the mark itself.

## Where the content comes from

- Screenshots in `assets/` are the apps as they actually ship.
- The butterfly is traced once from the artwork that ships as the app icon, into `assets/butterfly-solid.png` for the masks and `assets/butterfly.png` for the full drawing, and `butterfly.js` flies that same outline in the AHAM hero. Every mark on the site — the HUD, both doors, the music page's breathing insect, the favicon and the share card — is the one creature.
- Download buttons point straight at the release assets, so one press starts the APK:
  `dharma-labs/ahamm` v0.9.0 and `dharma-labs/ahamusic` v1.1.0.
- AHAM v0.9.0 is debug-signed. It is not hidden and it is not a paragraph — the file is called `AHAM-0.9.0-debug.apk`, and that is what the spec sheet prints.
- `favicon.png` and `assets/apple-touch-icon.png` are cut from the same trace, so the tab, the home screen and the hero agree.

## Privacy

No analytics, no fonts-of-the-day service, no third-party script, no cookies. `vercel.json` adds `Permissions-Policy` opting out of `camera`, `microphone`, `geolocation`, `interest-cohort` and `browsing-topics`, plus `nosniff`, `SAMEORIGIN` and a strict referrer policy. Google Fonts is the only external request the pages make.

## Deploy

```sh
cd site && vercel deploy --prod --yes
```

Live at https://dharma-labs-apps.vercel.app
