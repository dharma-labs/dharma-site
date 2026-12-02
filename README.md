# DHARMA

One page for two Android apps: [AHAM](https://github.com/dharma-labs/ahamm) and
[AHAM Music](https://github.com/dharma-labs/ahamusic). Direct APK links, no analytics,
no cookies, no third-party requests beyond Google Fonts.

## The idea

The page is bisected. The left half is AHAM's ivory world, the right half is AHAM
Music's near-black world. Anything that crosses the seam — the wordmark, the hairlines,
the scroll marker — is painted white with `mix-blend-mode: difference`, so it re-inks
itself against whichever side it is standing on. One word, two inks.

Below 880px the seam turns: the split becomes horizontal and the two worlds stack.

## Assets

`assets/aham-launcher.png` and `assets/ahamusic-launcher.png` are the real launcher
icons pulled from each repository. The AHAM butterfly mark is `ic_aham_mark.xml`; the
AHAM Music mark is the 69-dot Devanagari अ from `splash_logo.xml`, parsed into circles so
it can draw itself in on load. The phone screens are built from the two published design
systems, not screenshots — neither fork ships branded screenshots yet.

## Run it

Static files, no build step.

```bash
python -m http.server --directory site 4601
```

## Deploy

```bash
cd site && vercel --prod --yes
```
