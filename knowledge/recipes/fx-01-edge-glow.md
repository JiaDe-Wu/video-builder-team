---
title: "Recipe card · fx-01-edge-glow: Edge glow"
date: 2026-11-01T01:45:09+08:00
lastmod: 2026-11-01T09:08:08+08:00
tags: [ai-dlc, reference]
status: draft
---

# fx-01-edge-glow: Edge glow

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Updated for form-first v1.0: property table gets the "Applicable forms" and "Engine" rows; version table added |

| Property | Value |
|---|---|
| Name | fx-01-edge-glow (edge glow) |
| One-liner | A bright segment runs one or two laps along the rounded border of a card, pointing out "this is the one that matters" |
| Applicable intents | I04 contrast (the winning side, main), I06 list (the recommended item), I15 cta (the main button) |
| Applicable worlds | launch-keynote, brand-beat (main use); flat-infographic (usable, with the glow color changed to `accent`); use cinematic-story and realistic-drama with care (the light effect does not match their realistic, narrative character); whiteboard-doodle not used (the whiteboard uses a drawn circle, see doodle-draw-on) |
| Applicable forms | launch-reveal (group D), ui-walkthrough (group C), before-after (group B) |
| Engine | both (the skeleton is canvas-kit; layout, timing and parameters can be copied as they are; a HyperFrames-native film rewrites it in the sub-composition with HTML/CSS + GSAP from the parameter table); similar HyperFrames block: `lt-neon-border` |
| Duration | 1.3 seconds per lap, running 1–2 laps; with the card entrance and the hold after settling, 3–5 seconds for the whole shot |
| Energy | Medium |
| Status | Sample-verified |
| Reference implementation | `sample-gallery/index.html` → `demos` segment 1 (comment `// 01 edge glow`, the card uses `darkCard` from the same file); `video-dlc/kit/kit.js` → `K.fx.edgeGlow` |
| Borrowed from | video-shotcraft `shots/opening/spotlight-hero-card.md`, "outline light beam for two laps, with different fast and slow speeds", and `shots/ui-entrance/draw-svg-trace.md`, "the stroke corner radius must equal the card corner radius" (Apache-2.0) |

## Composition

- Far: the world background (LK uses a graphite gradient + top light `K.radial` + vignette; BB uses a cream background).
- Middle: 2–3 cards of equal size side by side, the recommended one in the middle or on the right ("new / proposed" on the right, `craft-playbook.md` 4.1 contrast). By default three cards of 480×320 each, 60 apart, the whole group centered horizontally, y = 360.
- Near: the edge glow on the recommended card. The light runs only on this one card, and the other cards are dimmed to 50% opacity when the light starts.
- Focus: the recommended card. Inside the card put only a capsule tag + title + 2–3 body bars, with a title text height >=40px.

## Timeline

| Time | What happens |
|---|---|
| S(1) − 0.3 | The shot fades in (`fi` of `K.run`) |
| From S(1) + 0.15, 0.15 apart | The three cards enter in turn (`K.fx.enter`, rising 24px) |
| S(1) + D(1) × 0.4 (the word in the narration where the name of the recommended item is said) | The glow starts; at the same time the other two cards are dimmed to 50% within 0.4 seconds |
| Start + 1.3 × loops | The glow finishes running |
| >=1.0 seconds after it finishes | The recommended card holds still (R1), and only then may the shot cut |

## Parameters

| Parameter | Default | How it feels when adjusted |
|---|---|---|
| `dur` (seconds per lap) | 1.3 | <1.0 reads as flicker; >2.0 reads as loading |
| `loops` | 2 | 1 lap is a "blink"; only 2 laps read as "tracing it"; >2 laps drags |
| `len` (share of the perimeter that is lit) | 0.22 | <0.12 the lit segment is too short to see its direction on the horizontal edges; >0.35 looks like a full outline |
| `lw` (line width) | 3 | 3–4 when the card is >=480 wide; use 2 for a small card (<300) |
| `color` | `K.col("accent2")` (LK champagne gold `#E4C58A`, BB orange `#FF9900`) | On the light background of FI `accent2` is too pale; use `K.col("accent")` and raise `lw` to 4 |
| `r` (corner radius) | `K.T.radius` (same as the default corner radius of `K.ui.card`) | Must equal the actual corner radius of the card, otherwise the light leaves the border at the corners |
| Dimming the other cards | 50%, 0.4 seconds | Without dimming the three cards have equal weight and the light is only decoration |

## Known pitfalls

1. **The opacity envelope in kit.js has a bug, and the light is invisible for the middle half of the time.** In `K.fx.edgeGlow` it is `Math.sin(Math.PI * Math.min(1, p * 4, (1 - p) * 4))`, and for p between 0.25 and 0.75 `sin(π) = 0`. Measured: in the sample film `sample-gallery.mp4` at 3.33 seconds (p ≈ 0.11) the light is there, and at 4.3 seconds (p = 0.5) there is no light at all. The actual look is "runs half a lap, vanishes for 1.3 seconds, runs another half lap". The fix is to change `Math.PI` to `Math.PI / 2`, which is a change to kit.js and needs a component request to the coordinator; until the kit is fixed, use the `edgeRun` in the skeleton (drawn the same way, with a correct envelope) if you want the light visible the whole time.
2. The light is not clipped inside the card; it is a stroke drawn on the border, with `shadowBlur` fixed at 18, so it spills out for a ring. On light backgrounds (FI, BB) the spill is almost invisible and color and line width carry it; on dark fields the spill is the halo and needs nothing more.
3. The start point is fixed at the end of the upper-left rounded corner, and the glow runs clockwise (the path direction of `roundRect`). If you want the light to start at the upper right you cannot change the start point; you can only move the card or accept it.
4. Call it after the card and the text inside the card are drawn, otherwise the card's fill covers the inner half of the stroke. When the card pops with `K.scaled` or rises with `K.fx.lift`, call the glow inside the same transform, otherwise the light and the card are misaligned.
5. One per shot, on one card only (Q4). If two cards run a glow on the same screen, the viewer does not know which to look at.
6. The perimeter is computed as `2(w + h − 4r) + 2πr`, and the formula does not hold when `r` is larger than half the short side (the light breaks). Capsule-shaped buttons (`r = h/2`) work.

## Shot contract example

```json
{
  "id": "S07",
  "lines": [12, 13],
  "owner": "motion-designer",
  "intent": "contrast",
  "recipe": "fx-01-edge-glow",
  "fallback_recipes": ["fx-15-lift"],
  "camera": {"move": "static"},
  "transition_out": "hard-cut",
  "energy": [2, 3],
  "must_show": [
    {"text": "Plan B", "at_line": 12, "frac": 0.4, "within_s": 0.6, "min_px": 40}
  ],
  "hold_after_s": 1.0,
  "max_focus": 2,
  "rubric": ["After the glow has run, does the first look land on the recommended card", "Does the light spill beyond the rounded corners or drift out of alignment with the card"]
}
```

The sample moment of `must_show` is 40% into line 12 plus 0.6 seconds, which is just after the glow starts and long after the cards have settled.

## Implementation skeleton

```js
// fx-01 edge glow: three cards, the 2nd is the recommended one. Change L1 and L2 to the line ids of this shot's narration in timeline.json
const L1 = 12, L2 = 13;
const EG = {
  cards: [["Plan A", "Current"], ["Plan B", "Recommended"], ["Plan C", "Alternative"]],
  pick: 1, w: 480, h: 320, gap: 60, y: 360,
  dur: 1.3, loops: 2, len: 0.22, lw: 3,
};

// Replacement until the kit's envelope is fixed: same dashed-line drawing, opacity fades only over the first and last 15%
function edgeRun(x, y, w, h, r, t, t0, o = {}) {
  const { dur = 1.3, loops = 2, len = 0.22, lw = 3, color = K.col("accent2") } = o;
  const p = K.inv(t0, t0 + dur * loops, t);
  if (p <= 0 || p >= 1) return;
  const per = 2 * (w + h - 4 * r) + K.TAU * r, L = per * len;
  ctx.save();
  ctx.globalAlpha *= Math.min(1, p / 0.15, (1 - p) / 0.15);
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  ctx.setLineDash([L, per - L]); ctx.lineDashOffset = -((p * loops) % 1) * per; ctx.lineCap = "round";
  ctx.shadowColor = color; ctx.shadowBlur = 18; ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.stroke();
  ctx.restore();
}

SHOTS.push({
  id: "S07", s: S(L1) - 0.3, e: E(L2) + 1.2, fi: 0.4, fo: 0.35,
  draw: (t, a) => K.alpha(a, () => {
    K.vgrad([K.col("bg0", C.bg), C.bg, K.col("bg2", C.bg)]);
    K.radial(960, -200, 1300, "rgba(200,204,214,0.10)", 1);
    K.vignette(0.45);
    const r = K.T.radius || 22, n = EG.cards.length;
    const x0 = 960 - (n * EG.w + (n - 1) * EG.gap) / 2;
    const tGlow = S(L1) + D(L1) * 0.4;                         // the narration says "Plan B"
    const dim = 1 - 0.5 * K.ease.eOC(K.inv(tGlow, tGlow + 0.4, t));
    EG.cards.forEach(([title, tag], k) => {
      const x = x0 + k * (EG.w + EG.gap), en = K.fx.enter(t, S(L1) + 0.15 + k * 0.15);
      const y = EG.y + (1 - en) * 24, al = Math.min(1, en) * (k === EG.pick ? 1 : dim);
      K.ui.card(x, y, EG.w, EG.h, { alpha: al, r });
      K.ui.chip(x + 36, y + 56, tag, { size: 26, alpha: al, fill: k === EG.pick ? C.accent : C.faint });
      K.text(title, x + 36, y + 130, { size: 44, weight: 900, color: C.ink, align: "left", alpha: al });
      [0.8, 0.62, 0.7].forEach((bw, j) => K.rr(x + 36, y + EG.h - 100 + j * 28, (EG.w - 72) * bw, 12, 6, C.line, { alpha: al }));
      if (k === EG.pick) {
        // Uses the kit by default; to have the light visible the whole time, replace the next line with edgeRun(x, y, EG.w, EG.h, r, t, tGlow, EG)
        K.fx.edgeGlow(x, y, EG.w, EG.h, r, t, tGlow, { dur: EG.dur, loops: EG.loops, len: EG.len, lw: EG.lw });
      }
    });
  }),
});
```
