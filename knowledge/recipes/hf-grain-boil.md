---
title: "Recipe card · hf-grain-boil: Film grain + hand-drawn line jitter"
date: 2026-11-01T20:30:00+08:00
lastmod: 2026-11-01T21:30:00+08:00
tags: [ai-dlc, reference]
status: draft
---

# hf-grain-boil: Film grain + hand-drawn line jitter

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: `kit/hf/components/grain-boil` (`HF.grain`, `HF.boil`), numbers taken from claude-motion `Grain` and `WobbleFilter`; verified with grain over the whole film and the jitter on "By gut feel?" in `sample-hf-kit-demo` s1 |

| Property | Value |
|---|---|
| Name | hf-grain-boil (film grain + hand-drawn line jitter) |
| One-liner | A fine grain that changes every frame covers the whole film so the picture never goes dead; text or lines in a "draft" state jitter lightly, and the jitter fades out when quality comes up |
| Applicable intents | Grain: all. Jitter: I12 metaphor ("by gut feel", "not thought through yet"), I04 contrast (draft vs final), I13 turn (jitter stops = it is thought through) |
| Applicable worlds | Grain: cinematic-story, brand-beat, launch-keynote 0.06-0.09; flat-infographic 0.04-0.05; realistic-drama 0.05; no grain for whiteboard-doodle. Jitter: whiteboard-doodle can use it throughout the film; in other worlds, use it only once, for the "draft state" |
| Applicable forms | Grain: universal; jitter: character-fable, concept-explainer, before-after (primary), can be borrowed for kinetic-manifesto |
| Engine | hyperframes (`kit/hf/components/grain-boil`); canvas-layer counterpart: `K.grain` |
| Duration | One grain layer for the whole film; the jitter follows its state, and fades out over 0.5 s |
| Energy | Low (it does not change the energy; it only keeps the picture "alive") |
| Status | Sample-verified (`sample-hf-kit-demo`: grain 0.05 over the whole film; s1 2.5-3.5 s "By gut feel?" jitters with amount 1) |
| Reference implementation | `video-dlc/kit/hf/components/grain-boil/grain-boil.js`; sample film `sample-hf-kit-demo/index.html` (grain), `compositions/s1-hook.html` (jitter) |
| Borrowed from | claude-motion `src/components/primitives.tsx` `Grain` (fractalNoise 0.85, 2 octaves, opacity 0.09, overlay, seed changed every other frame), `WobbleFilter` (baseFrequency 0.022, 2 octaves, seed changed every 5 frames, displacement amount × 9), motion-design §7 (MIT); explainer-high-energy "pre-generate a few seeded grain tiles at load and cycle them" (MIT) |

## Composition

- **Grain**: the top layer of the root composition, full screen, `mix-blend-mode: overlay`. It does not compute SVG noise per frame; at start-up it generates 8 small 160 px grey-noise tiles from a seeded random number generator and cycles through them frame by frame, tiled with offsets (screenshots are fast, and the result is deterministic).
- **Jitter**: an SVG filter (`feTurbulence` + `feDisplacementMap`) attached to the element that should look "rough"; the edges of the whole element deform lightly with the noise, like a hand-drawn line "boiling". Attach it to one element only, never to the whole screen.

## Timeline

| Moment | What happens |
|---|---|
| Every 1/30 s | The grain switches to another tile and another offset (claude-motion: every 2 frames at 60 fps = 30 Hz; at our 30 fps that is every frame) |
| Every 1/12 s | The jitter changes its seed (claude-motion: every 5 frames at 60 fps = 12 Hz) |
| M(draft) -> M(final) | Jitter amount 1 -> 0 (`HF.kf` or `HF.track`); at 0, remove the filter (it saves render time and does not blur) |

## Parameters

| Parameter | Default | Feel when adjusting |
|---|---|---|
| Grain `opacity` | 0.09 (dark background); 0.04-0.06 suggested for light | On light, > 0.07 looks like a dirty screen; on dark, < 0.05 cannot be seen |
| Grain `hz` | 30 | 15 looks more like film and "slower"; > 30 is pointless |
| Grain `size` / `tiles` / `seed` | 160 / 8 / 7 | If the tile is too small (< 96) the tiling repeat becomes visible |
| Grain `blend` | overlay | soft-light is fainter |
| Jitter `amount` | 1 | A number or f(t), 0..1; displacement in pixels = amount × `scale` |
| Jitter `scale` | 9 | Up to 12 for type of 160 px and above; body text > 6 becomes hard to read |
| Jitter `freq` | 0.022 | The larger, the finer the jitter; 0.01 is a big wave |
| Jitter `hz` | 12 | Hand-drawn animation's "shooting on twos"; 24 feels tense |

## Known pitfalls

1. **Jittering text passes the checks, but viewers may not be able to read it.** A displacement of 9 px is fine for 160 px type and too much for 40 px body text. Do not put jitter on body text that has to be read.
2. **When the filter is on an element that GSAP scales, the filter region is computed on the scaled box**; `x / y / width / height` leave a 4% margin (-4% / 108%); a larger displacement will be clipped at the edge.
3. **The grain layer must be above all sub-compositions** (z-index 90 in the sample film); otherwise the white cards of the sub-compositions block the grain, and the texture differs between scenes.
4. **Grain on a light background strengthens banding**: 0.05 is the upper limit measured in the sample film; any higher and the rings at the glow edges become more obvious.
5. The grain is a data URL generated with canvas and does not need recomputing when the world changes; to get a different grain feel, change `contrast` (default 1).

## Shot contract example

```json
{
  "id": "S01",
  "lines": [],
  "owner": "motion-designer",
  "intent": "question",
  "recipe": "hf-beat-type",
  "camera": {"move": "static"},
  "energy": [3, 4],
  "must_show": [{"text": "By gut feel?", "at_mark": "w3", "within_s": 0.3, "min_px": 140}],
  "rubric": ["On the \"by gut feel\" beat is the text jittering, and on the next beat is \"Measure first\" clean?"]
}
```

## Implementation skeleton

```js
// Root composition: one grain layer for the whole film
var sc = HF.scene(tl, DUR);
HF.grain(sc, document.getElementById("grain"), { opacity: HF.isDark() ? 0.09 : 0.05 });

// In a sub-composition: draft-state text jitters and the jitter fades out when it is final
var amt = HF.kf([[L("sketch"), 1], [L("final") - 0.5, 1], [L("final"), 0]]);
HF.boil(sc, "#sketchy", { amount: amt, scale: 9 });
sc.done();
```
