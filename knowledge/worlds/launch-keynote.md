---
title: "World: launch keynote"
date: 2026-11-01T01:39:58+08:00
lastmod: 2026-11-01T09:19:21+08:00
tags: [ai-dlc, reference]
status: draft
---

# Launch keynote (launch-keynote)

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Added "usual forms", pointing to `../forms/` (this file never had a "default skeleton"); sample film `vdlc-hf-keynote` added |

Tokens: `kit/worlds/launch-keynote.json` (the colors come from the graphite and midnight of video-shotcraft `demos/_fixtures/Look.tsx`, Apache-2.0). Sample films: `sample-gallery` (16 motion effects); `vdlc-hf-keynote` (HyperFrames native, in progress, the form is first-person monologue).

**What it suits**: launching a capability, product or methodology; a reveal; it should feel grand and premium.

**Mood and pace**: start low -> a single protagonist stands up -> features appear one by one -> close on a peak (the promo-energy-arc of video-shotcraft). A brand wordmark holds for >= 1 second once it lands.

**Art**: a graphite dark scene (a vertical gradient `bg0` -> `bg` -> `bg2`), nearly monochrome, white for emphasis and champagne gold `#E4C58A` as a touch; there is also a midnight variant (electric blue). Grain 0.03, vignette.

**Character of motion**: a full motion arc for the single protagonist (spotlight -> push in -> float up -> settle back); batches of elements enter by motion, without glowing one by one; a shimmer sweep at most once per shot and clipped inside the rounded corners.

**Default camera moves**: give the opening subject's action a full 3 seconds; face information-dense shots straight on, do not tilt.

**Transitions**: a push-through into white, a whip pan, a mask through a window (shotcraft shot-transitions); at the end the logo closes into a wordmark.

**Score**: an electronic bed with a strong kick (tech-house, about 124 BPM), licensed tracks preferred (asset library `music.*`); sound effects use whoosh / impact / riser / sparkle, no game timbres.

**Usual forms** (the form is chosen in 1.2; the skeleton follows the form card):
- `launch-reveal` (launch reveal): start low -> a single protagonist stands up -> features appear one by one -> close on a peak is exactly its order of segments, see `../forms/launch-reveal.md`.
- `kinetic-manifesto` (manifesto / kinetic type): dark background, high contrast.
- `data-story` (data story, a big number on a dark scene), `before-after` (before and after).
- `scale-journey` (scale journey), the terminal segment of `screen-story` (story inside a screen), `ui-walkthrough` (UI walkthrough): none of the existing worlds fits them specifically, so the dark scene can be borrowed.
- `first-person-monologue` (first-person monologue): `vdlc-hf-keynote` is in progress (the same monologue script with this picture).

**Recommended recipe cards**: `fx-02-spotlight`, `fx-01-edge-glow`, `fx-05-scramble`, `fx-11-digit-roll`, `fx-15-lift`, `fx-10-shimmer`.

**Taboos**: no handheld shake on bright-scene UI; one technique is the star only once in the whole film; the pace of a first version is almost always too fast, so slow it down one notch by default.
