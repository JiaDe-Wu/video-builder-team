---
title: "Recipe card · fx-13-elastic: Elastic"
date: 2026-11-01T01:56:42+08:00
lastmod: 2026-11-01T09:08:08+08:00
tags: [ai-dlc, reference]
status: draft
---

# fx-13-elastic: Elastic

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Updated for form-first v1.0: property table gets the "Applicable forms" and "Engine" rows; version table added |

| Property | Value |
|---|---|
| Name | fx-13-elastic (Elastic) |
| One-liner | A small shape without text (a check mark, a round seal, a heart) arrives like a spring: it overshoots, falls back, and sways once more lightly; used at the moment something is "decided" |
| Applicable intents | I06 list (a check mark for each verdict; main), I15 cta (confirm, approve) |
| Applicable worlds | flat-infographic, brand-beat, whiteboard-doodle (main use); launch-keynote usable but with restraint (the quality of a launch comes from being slow, not from bouncing); cinematic-story, realistic-drama not used |
| Applicable forms | universal |
| Engine | both (the skeleton is canvas-kit; layout, timing and parameters can be copied as they are; a HyperFrames-native film rewrites it in the sub-composition with HTML/CSS + GSAP from the parameter table) |
| Duration | the motion takes 0.7–0.8 s; hold >=1 s after it settles; takes only one beat of the shot |
| Energy | Medium |
| Status | Sample-verified |
| Reference implementation | `sample-gallery/index.html` → `demos` segment 13 (comment `// 13 elastic`); `video-dlc/kit/kit.js` → `K.fx.elastic`, `K.ease.elastic` |
| Borrowed from | video-shotcraft `shots/effects/slam-entrance-moves.md` (the "slap" is in the overshoot and rebound, not at the end of the displacement; after settling be truly still for >=45 frames), `shots/effects/icon-performance-moves.md` (the performer must hold the center position; without squash there is no weight) (Apache-2.0) |

## Composition

- Far: the world background.
- Middle: the card that carries the verdict (sample film: 600×420, x 660, y 320, with the card title "Script lock" at 40px and three body bars).
- Near: a solid round seal at the top right of the card, diameter 140 (center x 1140, y 420), with a check mark inside (line width 12). The seal is what bounces, not the card.
- Below the seal, one line with the verdict word "Approved" (34px, 900, accent color); it fades in only after the seal has settled and does not bounce.
- Focus: the seal. The card has been still for >=0.5 s before the seal pops out.

## Timeline

| Time | What happens |
|---|---|
| S(1) − 0.2 | The shot fades in; the card enters at S(1) + 0.1 (`K.fx.enter`) |
| S(1) + D(1) × 0.3 (about 0.2 s before the narration says a word like "passed" or "approved") | The seal starts to bounce: opacity reaches 1 within 0.12 s, scale rushes from `from` to the maximum |
| start + 0.11 | Scale reaches the maximum (about 1.25 times with `from` 0.4) |
| start + 0.23 | Falls back to the minimum (about 0.90 times) |
| start + 0.8 | Settles at 1.0 |
| start + 0.4 | The verdict word fades in over 0.4 s (no bounce) |
| >=1.0 s after it settles | Hold still (R1) |

Sound: a short pop or stamp sound on the frame of maximum overshoot, 0–1 frames late, never earlier than the picture (`craft-playbook.md` section 2, "sound sync").

## Parameters

| Parameter | Default | How it feels when adjusted |
|---|---|---|
| `dur` | 0.8 (sample film; kit default 0.7) | <0.5 the swings crowd into one shake; >1.0 reads as jelly |
| `from` (start scale) | 0.4 (kit default; sample film 0.3) | the smaller it is, the larger the overshoot (known pitfall 1); for anything with text always >=0.85 |
| Seal diameter | 140 | <80 nobody sees it bounce; the performer has to hold the frame |
| Verdict word delay | start + 0.4 | appearing together with the seal, or bouncing with it, makes the text blurry |
| Uses per film | use it for every "confirm" action of the same kind, at most 3 places per film | if every element bounces there is no emphasis (do not make the whole film bounce) |

## Known pitfalls

1. **The overshoot is large, far beyond the default of "rebound <= 10% of the change".** The maximum of `K.ease.elastic` is 1.41 (p ≈ 0.136), then a minimum of 0.84 (p ≈ 0.29), then 1.04 (p = 0.4), computed by sampling every 0.001. Converting to scale `s = from + (1 − from) × elastic(p)`: with `from` 0.4 the maximum is 1.25 and the minimum 0.90; the sample film's `from` 0.3 gives a maximum of 1.29 and a minimum of 0.89. Whatever `from` is, the overshoot is 41% of the change. The default in `craft-playbook.md` section 2 is "rebound overshoot <= 10% of the change". Elasticity is therefore for small shapes without text only; if you violate the default on purpose, write it into this film's notes (format in `craft-playbook.md` 12.1).
2. **Do not use `fx.elastic` on elements with text.** The text first grows by about 25% and then shrinks to 90%, which is hard to read; the text height in the frame log changes with it, and if `must_show` happens to sample during those falling-back frames, it is sent back for insufficient text height. For cards and buttons with text that need "weight when they land", use `K.pop` (`eOB`, from 0.75 to a maximum of 1.018), or `fx.elastic` with `from: 0.85` (maximum about 1.06).
3. Opacity reaches 1 in 0.12 s while the scale peaks at 0.11 s: what the viewer sees is "something suddenly appears a size larger than its final size, then shrinks back". For a "growing out of small" feel, raise `from`, stretch `dur` to 0.9, or first appear with `K.pop` and then add a small elastic at the settling moment (suggested, to be measured).
4. The scale center of the elastic must be the shape's own center (`K.scaled(cx, cy, e.s, …)`); if you use the card center as the scale center, the seal flies away and back.
5. The seal is drawn with `ctx` (`arc`, `fill`) and the check with `K.seg`; neither writes the frame log. What you write in the contract is the verdict word, not the seal.
6. The `a` returned by `fx.elastic` is 0 before the start, and `s` is `from`; to test "not started yet" use `e.a <= 0`, not `s`.

## Shot contract example

```json
{
  "id": "S06",
  "lines": [11],
  "owner": "motion-designer",
  "intent": "list",
  "recipe": "fx-13-elastic",
  "fallback_recipes": ["checklist-verdicts"],
  "camera": {"move": "static"},
  "transition_out": "hard-cut",
  "energy": [2, 3],
  "must_show": [
    {"text": "Script lock", "at_line": 11, "frac": 0.1, "within_s": 0.6, "min_px": 40},
    {"text": "Approved", "at_line": 11, "frac": 0.3, "within_s": 1.0, "min_px": 32}
  ],
  "hold_after_s": 1.0,
  "max_focus": 1,
  "rubric": ["Does the seal coming down have the weight of 'decided'?", "Does it bounce too much, like a toy?"]
}
```

The second sample is taken 1.0 s after the seal's start (30% into line 11), later than start + 0.8 when the verdict word has finished fading in.

## Implementation skeleton

```js
// fx-13 elastic: card + a seal at the top right bounces into place + verdict word. Change L1 to the line id of this shot's narration in timeline.json
const L1 = 11;
const EL = { title: "Script lock", verdict: "Approved", card: { x: 660, y: 320, w: 600, h: 420 }, badge: { x: 1140, y: 420, r: 70 }, dur: 0.8, from: 0.4, at: 0.3 };

SHOTS.push({
  id: "S06", s: S(L1) - 0.2, e: E(L1) + 1.4, fi: 0.3, fo: 0.3,
  draw: (t, a) => K.alpha(a, () => {
    K.fill(C.bg);
    if (K.T.id === "flat-infographic") K.dotGrid(28, 1.4, "rgba(55,66,75,0.10)");
    const { x, y, w, h } = EL.card, b = EL.badge, r = K.T.radius || 22;
    const ca = Math.min(1, K.fx.enter(t, S(L1) + 0.1));
    K.ui.card(x, y + (1 - ca) * 20, w, h, { alpha: ca, r });
    K.text(EL.title, x + 48, y + 80, { size: 40, weight: 900, color: C.ink, align: "left", alpha: ca });
    [0.8, 0.62, 0.7].forEach((bw, j) => K.rr(x + 48, y + h - 110 + j * 30, (w - 96) * bw, 12, 6, C.line, { alpha: ca }));
    const t0 = S(L1) + D(L1) * EL.at, e = K.fx.elastic(t, t0, { dur: EL.dur, from: EL.from });
    if (e.a > 0) K.scaled(b.x, b.y, e.s, () => K.alpha(e.a, () => {
      ctx.fillStyle = C.accent; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, K.TAU); ctx.fill();
      const ink = K.col("cream", "#FFFFFF");
      K.seg(b.x - 32, b.y + 2, b.x - 8, b.y + 28, ink, 12);
      K.seg(b.x - 8, b.y + 28, b.x + 38, b.y - 26, ink, 12);
    }));
    K.text(EL.verdict, b.x, b.y + b.r + 40, { size: 34, weight: 900, color: C.accent, alpha: K.ease.eOC(K.inv(t0 + 0.4, t0 + 0.8, t)) });
  }),
});
```
