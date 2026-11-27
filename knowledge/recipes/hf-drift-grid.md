---
title: "Recipe card · hf-drift-grid: Drifting dot grid + state glow + vignette (background layer)"
date: 2026-11-01T20:30:00+08:00
lastmod: 2026-11-01T21:30:00+08:00
tags: [ai-dlc, reference]
status: draft
---

# hf-drift-grid: Drifting dot-grid background

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: `kit/hf/components/drift-grid`, numbers taken from claude-motion `Background`, light-background values changed to match measurements in vdlc-hf-flat; verified as the background of the whole film in `sample-hf-kit-demo` |

| Property | Value |
|---|---|
| Name | hf-drift-grid (drifting dot-grid background) |
| One-liner | A faint dot grid drifts slowly toward the upper left, solid in the middle and fading toward the edges; behind it, a glow in the accent color brightens and dims with the state of the film; a light vignette darkens the four corners |
| Applicable intents | All (background layer); the glow goes down at I16 breathing space, and up at I19 reveal and I15 end card |
| Applicable worlds | flat-infographic, launch-keynote, brand-beat (primary); cinematic-story keeps only the vignette and glow and drops the dot grid; not for realistic-drama (the background is a photo); not for whiteboard-doodle (paper surface) |
| Applicable forms | universal |
| Engine | hyperframes (`kit/hf/components/drift-grid`); canvas-layer counterparts: `K.dotGrid`, `K.vignette`, `K.radial` |
| Duration | One for the whole film, on the bottom layer of the root composition |
| Energy | Low (the glow's brightness follows the energy curve) |
| Status | Sample-verified (`sample-hf-kit-demo` root composition; glow 0.05 -> 0.35 -> 0.08 -> 0.5 -> 0.7) |
| Reference implementation | `video-dlc/kit/hf/components/drift-grid/drift-grid.js` -> `HF.driftGrid`; sample film `sample-hf-kit-demo/index.html` |
| Borrowed from | claude-motion `src/components/Background.tsx`, `.claude/skills/motion-design/SKILL.md` §6-7 (MIT) |

## Composition

Three layers from far to near; none carries text or receives pointer events:

1. **Glow**: an ellipse 62% × 55%, centered at (50%, 56%) (the sample film changes this to 52%), accent color, opacity = 0.04 + 0.16 × glow, transparent at 70%.
2. **Dot grid**: one cell every 36 px; on a dark background 1.15 px cream dots at 13%, on a light background 2.2 px ink dots at 16% (measured in vdlc-hf-flat). A radial mask on top: an ellipse 60% of the width and 60% of the height, 0.25 at 75%, 0 at the edge (claude-motion's gridFade).
3. **Vignette**: an 85% × 85% ellipse, transparent within 55%; on a dark background the edge is rgba(0,0,0,0.55), on a light background ink at 10%.

All sub-composition backgrounds are transparent; the background exists once, in the root composition, and runs across scenes without a break.

## Timeline

| Moment | What happens |
|---|---|
| 0 -> end of film | The grid drifts at constant speed: x −4 px per second, y −7 px per second (continuous motion may be constant-speed; it wraps modulo the cell size, so it never drifts out of the edge) |
| M(state change) | The glow eases to its new brightness over 0.5-1.2 s (`HF.ease.inOut`): the light tells the story, it is not decoration |

The glow in the sample film: 0.05 at the opening; rises to 0.35 0.1 s before the end-card text "Measure first"; back to 0.08 when the UI fades in; 0.5 when the score lands; 0.7 at the end of the film.

## Parameters

| Parameter | Default | Feel when adjusting |
|---|---|---|
| `vx` / `vy` | 4 / 7 px/s | > 15 px/s and viewers notice the background moving, which steals focus |
| `spacing` | 36 | 32-48 are all fine on a 1920-wide frame |
| `r` | dark 1.15 / light 2.2 | On a light background, below 1.8 the dots disappear at draft quality |
| `dot` | by dark/light | When customizing, use only token colors plus opacity |
| `glow` | 0 | 0-1; above 0.7 a light background turns pink and text contrast drops |
| `glowX` / `glowY` / `glowW` / `glowH` | 50 / 56 / 62 / 55 | Put the glow behind the focus; if the focus is on the left, change X to 35 |
| `vignette` | 1 | 0-1; > 1 looks dirty on a light background |

## Known pitfalls

1. **8-bit gradients band.** On a light background, the edges of the glow and of the dot-grid mask show up as rings in the contact sheet (JPEG). The grain layer (`hf-grain-boil`, 0.05) breaks some of this up; do not push the glow above 0.7.
2. **The glow is a GSAP-tweened opacity, the grid is a driver-written transform.** They are on two separate elements and do not conflict; do not add a GSAP tween to the grid layer as well.
3. **A full-screen shader transition composites the background along with the scenes**; when using a shader, put the background inside each scene's wrapper (as vdlc-hf-flat does), not just once in the root composition.
4. The vignette in a light-background world must be very light, ink at 10% or less; otherwise the corners turn grey and look dirty.

## Shot contract example

The background layer is not a shot of its own and does not appear in any shot's contract; in the color script in `docs/2.2-world.md`, write which marks the glow changes on:

```json
{
  "id": "S00-bg",
  "lines": [],
  "owner": "motion-designer",
  "intent": "chapter",
  "recipe": "hf-drift-grid",
  "camera": {"move": "static"},
  "energy": [0, 1],
  "rubric": ["The background moves but nobody notices it moving", "Do the glow's brightening moments land on the film's high points?"]
}
```

## Implementation skeleton

```html
<div id="bg" class="clip" data-start="0" data-duration="26.1" data-track-index="0" style="position:absolute; inset:0; z-index:0;"></div>
<script>
  (function () {
    var DUR = 26.1, tl = gsap.timeline({ paused: true }), sc = HF.scene(tl, DUR);
    var bg = HF.driftGrid(sc, document.getElementById("bg"), { glow: 0.05, glowY: 52 });
    bg.glow(tl, 0.35, M("w4") - 0.1, 0.5, HF.ease.out);
    bg.glow(tl, 0.08, M("console"), 0.8);
    bg.glow(tl, 0.5, M("score"), 1.0);
    bg.glow(tl, 0.7, M("title"), 1.2);
    sc.done();
    tl.set({}, {}, DUR);
    window.__timelines["main"] = tl;
  })();
</script>
```
