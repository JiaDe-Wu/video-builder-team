---
title: "Recipe card · fx-03-tilt: 3D tilt"
date: 2026-11-01T01:59:28+08:00
lastmod: 2026-11-01T09:08:08+08:00
tags: [ai-dlc, reference]
status: draft
---

# fx-03-tilt: 3D tilt

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Updated for form-first v1.0: property table gets the "Applicable forms" and "Engine" rows; version table added |

| Property | Value |
|---|---|
| Name | fx-03-tilt (3D tilt) |
| One-liner | A card tilts gently toward a virtual cursor (affine skew plus a slight squash), and a pool of light follows the cursor |
| Applicable intents | I03 entrance (character cards, product-card close-ups), I09 roles (introducing role cards one by one) |
| Applicable worlds | launch-keynote, brand-beat (main use); flat-infographic usable, but keep information-dense cards frontal (Q6); cinematic-story, realistic-drama, whiteboard-doodle not used (there is no "cursor operating" context) |
| Applicable forms | launch-reveal (group D), ui-walkthrough (group C) |
| Engine | both (the skeleton is canvas-kit; layout, timing and parameters can be copied as they are; a HyperFrames-native film rewrites it in the sub-composition with HTML/CSS + GSAP from the parameter table) |
| Duration | The cursor makes 3–4 moves of 0.7–0.9 s each; hold ≥1 s after the last key point; whole shot 3.5–4.5 s |
| Energy | Low |
| Status | Sample-verified (sent back in round 1 by the text-height check; passed after the font size was changed) |
| Reference implementation | `sample-gallery/index.html` → `demos` segment 3 (comment `// 03 3D tilt`, the card uses `darkCard` from the same file); `video-dlc/kit/kit.js` → `K.fx.tilt`, `K.fx.cursorPath`, `K.fx.drawCursor` |
| Borrowed from | video-shotcraft `aesthetic-rules.md` Q6 (information-dense shots stay frontal; text-card close-ups use a side-on horizontal camera position), Q11 (effective text height is measured in final pixels, not by fontSize); `shots/opening/spotlight-hero-card.md` (lock after the push, no trailing drift at the end) (Apache-2.0) |

## Composition

- Far: world background + vignette.
- Middle: one card, default 600×400, top-left corner (660, 320), card center (960, 520). On the card: a pill label (26px), a title (44px) and three body bars. Keep the text on the card short; no lists.
- Near: the virtual cursor (`K.fx.drawCursor`) and a white pool of light that follows the cursor offset (the kit draws it automatically after `fn`).
- Focus: the card title. The cursor is only the "motive"; do not let it sit on top of the title.

## Timeline

| Time | What happens |
|---|---|
| S(1) − 0.3 | Shot fades in |
| S(1) + 0.1 | Card enters, moving up 24px (`K.fx.enter`) |
| S(1) + 0.25 | Cursor fades in over 0.3 s, starting at the top right (1500, 300) |
| S(1) + 0.3 → + 3.2 | Cursor makes 4 moves: (1320, 420) → (720, 720) → (1260, 760) → (1120, 560); the card tilts with it |
| S(1) + 3.2 | Cursor rests at the lower right of the card center; the card's tilt angle stops changing |
| 0.8 s after it stops, for 0.3 s | Cursor fades out (`K.fx.exit`); the card stays still at its final tilt angle for ≥1 s |

## Parameters

| Parameter | Default | How it feels when adjusted |
|---|---|---|
| `maxDeg` | 10 | Nominal angle. The actual skew is about `maxDeg × 0.35`: 10 → about 3.5°, text height squashed by at most 4.4%; for cards with text, no more than 12 |
| `k` (tilt strength multiplier) | 1 | 0.6 is more restrained; >1.2 squashes the text smaller |
| Cursor distance normalization | Maximum tilt is reached at 600px horizontally and 400px vertically (hard-coded in the kit) | When the cursor is closer than 200px to the card center there is almost no tilt, so spread the path out |
| Number of key points | 4–5 (including the start) | Every point is a stop (known pitfall 4); more looks robotic |
| Duration of each move | 0.7–0.9 s | <0.5 reads as a flick; R3: interactions follow a real person's operating speed |
| Minimum text size on the card | contract `min_px` ÷ 0.95 | After tilting, the text height the check measures gets smaller (known pitfall 1) |
| Light pool | Radius 360, `rgba(255,255,255,0.10)` (hard-coded in the kit) | Works on dark scenes; almost invisible on light backgrounds |

## Known pitfalls

1. **Tilting makes the text height measured by the check smaller.** The text height the kit records is `font size × |m.d|`; when tilted, `m.d = 1 − |ay| × d × 0.25` (d is maxDeg in radians), which squashes by at most 4.4% at maxDeg 10. The sample was sent back in round 1 because of exactly this: "Text to be read is too small (< 22px): 12.50s "Product" 22px". The font size sat right on the lower limit, and the squash from the tilt pushed it under. The pill label is now 26px; measured with a probe on the sample page every 0.3 s, the 26px pill is recorded as 25.4–25.9px and the 40px title as 39.0–39.8px. Rule: font sizes inside a tilted layer are "lower limit ÷ 0.95".
2. **It is a parallelogram, not perspective.** The kit uses `ctx.transform` for an affine skew plus squash; there is no near-large far-small effect. At maxDeg 10 the feel is "pulled gently askew by the cursor" (visible in the sample frames at 10.4 s and 11.1 s). For more depth, add the shadow of `K.fx.lift` and let the light position change; that is better than raising maxDeg to 20, where the text height is squashed by 8.7%.
3. **The light pool is drawn over everything.** It is drawn after `fn` and outside the transform; the white radial light of radius 360 also brightens the background outside the card a little. On light-background worlds it is almost invisible; on dark scenes it looks slightly "dirty". If you do not want it, lower `k`, and the light offset shrinks too (the kit has no parameter to turn the light off).
4. **The cursor stops at every key point.** `K.fx.cursorPath` applies `eIOC` to each move separately, so the speed goes to zero at each key point. Use few key points and do not use the cursor to draw curves.
5. **Do not let the cursor cover text.** Put the cursor end point in the empty area at the lower right of the card center, not on the title or the label.
6. The card follows the cursor in real time, so the card does not stop until the cursor stops. R1's "hold 1 s after settling" counts from the last key point.
7. Information-dense cards such as lists and tables are not tilted (Q6); tilt only one card per shot.

## Shot contract example

```json
{
  "id": "S04",
  "lines": [6],
  "owner": "motion-designer",
  "intent": "entrance",
  "recipe": "fx-03-tilt",
  "fallback_recipes": ["fx-15-lift"],
  "camera": {"move": "static"},
  "transition_out": "hard-cut",
  "energy": [1, 2],
  "must_show": [
    {"text": "Eval-driven Agent", "at_line": 6, "frac": 0.2, "within_s": 0.6, "min_px": 40}
  ],
  "hold_after_s": 1.0,
  "max_focus": 1,
  "rubric": ["Is the tilt restrained enough not to hurt reading", "Does the cursor sit on top of the title"]
}
```

The title is 44px; after tilting it is squashed to about 42px at most, still ≥ `min_px` 40.

## Implementation skeleton

```js
// fx-03 3D tilt: a product card tilts with a virtual cursor. Change L1 to the line id of this shot's narration
const L1 = 6;
const TI = { x: 660, y: 320, w: 600, h: 400, maxDeg: 10, chip: "Product", title: "Eval-driven Agent" };

SHOTS.push({
  id: "S04", s: S(L1) - 0.3, e: E(L1) + 1.2, fi: 0.4, fo: 0.35,
  draw: (t, a) => K.alpha(a, () => {
    K.vgrad([K.col("bg0", C.bg), C.bg, K.col("bg2", C.bg)]);
    K.vignette(0.45);
    const s = S(L1), cx = TI.x + TI.w / 2, cy = TI.y + TI.h / 2;
    const keys = [[1500, 300, s + 0.3], [1320, 420, s + 1.0], [720, 720, s + 1.9], [1260, 760, s + 2.7], [1120, 560, s + 3.2]];
    const cur = K.fx.cursorPath(t, keys);
    const en = Math.min(1, K.fx.enter(t, s + 0.1)), y = TI.y + (1 - en) * 24;
    K.fx.tilt(cx, cy, cur[0], cur[1], () => {
      K.ui.card(TI.x, y, TI.w, TI.h, { alpha: en, shadow: 1 });
      K.ui.chip(TI.x + 36, y + 52, TI.chip, { size: 26, alpha: en, fill: K.col("accent2", C.accent), color: C.bg });
      K.text(TI.title, TI.x + 36, y + 128, { size: 44, weight: 900, color: C.ink, align: "left", alpha: en });
      [0.9, 0.7, 0.8].forEach((bw, j) => K.rr(TI.x + 36, y + TI.h - 110 + j * 32, (TI.w - 72) * bw, 12, 6, C.line, { alpha: en }));
    }, { maxDeg: TI.maxDeg });
    const tLast = keys[keys.length - 1][2];
    const ca = Math.min(K.fx.enter(t, s + 0.25, 0.3), K.fx.exit(t, tLast + 0.8, 0.3));
    K.fx.drawCursor(cur[0], cur[1], { alpha: ca });
  }),
});
```
