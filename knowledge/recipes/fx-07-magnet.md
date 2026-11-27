---
title: "Recipe card · fx-07-magnet: Magnet"
date: 2026-11-01T02:01:20+08:00
lastmod: 2026-11-01T09:08:08+08:00
tags: [ai-dlc, reference]
status: draft
---

# fx-07-magnet: Magnet

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Updated for form-first v1.0: property table gets the "Applicable forms" and "Engine" rows; version table added |

| Property | Value |
|---|---|
| Name | fx-07-magnet (magnet) |
| One-liner | A virtual cursor glides toward the main button; the button is pulled over a little and enlarges a little; the cursor presses, and a ring of ripple spreads |
| Applicable intents | I15 cta (handoff and call to action, main) |
| Applicable worlds | launch-keynote, brand-beat (main use); flat-infographic usable; cinematic-story, realistic-drama, whiteboard-doodle not used (there is no "click the button" context) |
| Applicable forms | ui-walkthrough (group C), launch-reveal (group D) |
| Engine | both (the skeleton is canvas-kit; layout, timing and parameters can be copied as they are; a HyperFrames-native film rewrites it in the sub-composition with HTML/CSS + GSAP from the parameter table) |
| Duration | 2.3–2.8 s from the cursor entering to the press, hold ≥1.5 s after the press; when placed at the end, merge it into the ending still frame (≥3 s) |
| Energy | Medium |
| Status | Sample-verified |
| Reference implementation | `sample-gallery/index.html` → `demos` segment 7 (comment `// 07 magnet`); `video-dlc/kit/kit.js` → `K.fx.magnet`, `K.fx.cursorPath`, `K.fx.drawCursor` |
| Borrowed from | video-shotcraft `shots/camera/cursor-flyover.md` (click ripple 18f, scale 0.3→1.5, paired with a click sound), `shots/interaction/collab-cursor-moves.md` (the cursor must never cover the main content being read), `aesthetic-rules.md` R3 (interactions follow a real person's operating speed) (Apache-2.0) |

## Composition

- Far: world background + vignette; there is only one button on screen (pill shape, default 400×120, center (960, 600)).
- Middle: one line of call to action on the button (46px / 900), ≤ 5 words. There may be one line of main copy of 56–72px above the button, but no second button.
- Near: the virtual cursor enters from the lower right and ends at the lower right of the button text (not covering it). A ripple spreads on the press.
- Focus: the text on the button.

## Timeline

| Time | What happens |
|---|---|
| S(1) − 0.3 | Shot fades in, button enters |
| S(1) + 0.2 | Cursor fades in over 0.3 s, starting at (1560, 900) |
| S(1) + 0.2 → + 1.9 | Cursor approaches the button in two moves; within 300px the button starts to be pulled, with the largest offset at about 190px |
| S(1) + 1.9 → + 2.3 | The last move slows down; the cursor glides to the end point |
| S(1) + 2.3 (the narration says the action word) | Press: cursor shrinks 12%, button shrinks 5%, 0.12 s down and 0.2 s back up; ripple 0.6 s |
| ≥1.5 s after the press | Hold still |

## Parameters

| Parameter | Default | How it feels when adjusted |
|---|---|---|
| `radius` (attraction range) | 300 | 250–350 for a 400-wide button; too large and the button moves as soon as the cursor appears |
| `strength` | 0.32 | Maximum offset about `strength × 0.47 × radius` (300, 0.32 → 45px); >0.45 reads as the button chasing the cursor |
| Button enlargement | `1 + 0.06 × k` (about 2% at most) | The sample value; raise to 0.15 for a more obvious effect |
| Press | 0.12 s down, 0.25–0.45 s back up; button shrinks 5% | On the same frame as the click sound (S4) |
| Ripple | Radius 12→60px, 0.6 s, opacity 0.6→0 | Not in the kit; draw it with `ctx.arc` |
| Cursor end point | Button center + (150, 30) | Lands in the empty area at the lower right of the text. The button is pulled over by about 40px, so include that displacement in the end point; otherwise, after the button moves over, the text ends up under the cursor again |
| Cursor key points | 4, the last move ≥0.4 s | Every move stops (known pitfall 3) |

## Known pitfalls

1. **When the cursor actually reaches the button, the button is already moving back.** `k = eOC(1 − d/radius) × strength = (1 − (d/radius)³) × strength`, offset = distance × k. The largest offset occurs at `d ≈ 0.63 × radius`: scanned on the sample page, with radius 300 and strength 0.32 the offset is 45.4px at d = 189px; with the cursor stopped about 30px from the button center only about 10px remains. The feel is that the button "comes out to meet it, then goes back". This is the normal feel of a web magnet button; for "pulled in and held", put the cursor end point on the button edge 120–190px from the center, or freeze the offset after the press moment.
2. **Do not let the cursor cover text.** In the sample the cursor end point (990, 610) sat right on top of the last characters of the button label (the frame at 24.9 s of the sample). Put the end point in the empty area at the lower right of the button text; the call to action is the line of the whole film that should be blocked least (Q11).
3. **The cursor stops on every move.** `K.fx.cursorPath` applies `eIOC` to each move separately, so the speed goes to zero at each key point; use 3–4 key points and do not fit a curve with many points. Slow down the last move (≥0.4 s), like a person aiming.
4. **The press feedback is weak.** The kit has only cursor scaling (`press`); button scaling, ripple and sound all have to be added yourself. A press without sound reads as a stutter.
5. Use it only once per film.
6. The cursor is logged as `kind: "cursor"` and does not enter the text checks; the text on the button is drawn with `K.text` and goes into `must_show`. When the button color is very light use dark text (`#141414` in the sample); on the orange button of BB also use dark text.

## Shot contract example

```json
{
  "id": "S12",
  "lines": [20],
  "owner": "motion-designer",
  "intent": "cta",
  "recipe": "fx-07-magnet",
  "fallback_recipes": ["final-two-dots-card"],
  "camera": {"move": "static"},
  "transition_out": "dip-to-dark",
  "energy": [2, 3],
  "must_show": [
    {"text": "Start now", "at_line": 20, "frac": 0.1, "within_s": 0.6, "min_px": 44}
  ],
  "hold_after_s": 1.5,
  "max_focus": 1,
  "rubric": ["Does the moment the cursor presses line up with the action word in the narration", "Is the text on the button covered by the cursor"]
}
```

## Implementation skeleton

```js
// fx-07 magnet: the cursor glides to the main button and presses. Change L1 to the line id of this shot's narration
const L1 = 20;
const MG = { x: 960, y: 600, w: 400, h: 120, label: "Start now", radius: 300, strength: 0.32, ink: "#141414" };

SHOTS.push({
  id: "S12", s: S(L1) - 0.3, e: E(L1) + 2.0, fi: 0.4, fo: 0.6,
  draw: (t, a) => K.alpha(a, () => {
    K.vgrad([K.col("bg0", C.bg), C.bg, K.col("bg2", C.bg)]);
    K.vignette(0.45);
    const s = S(L1), tp = s + 2.3;                               // press moment: the narration says the action word
    const end = [MG.x + 150, MG.y + 30];                          // end point at the lower right of the text; the button is pulled over by about 40px, leave a margin
    const cur = K.fx.cursorPath(t, [[1560, 900, s + 0.2], [1250, 720, s + 1.2], [end[0] + 24, end[1] + 12, s + 1.9], [end[0], end[1], tp]]);
    const m = K.fx.magnet(cur, [MG.x, MG.y], { radius: MG.radius, strength: MG.strength });
    const press = K.inv(tp, tp + 0.12, t) * (1 - K.inv(tp + 0.25, tp + 0.45, t));
    const bx = MG.x + m.dx, by = MG.y + m.dy, en = Math.min(1, K.fx.enter(t, s));
    const btn = K.col("accent2", C.accent);
    K.scaled(bx, by, 1 + 0.06 * m.k - 0.05 * press, () => {
      K.rr(bx - MG.w / 2, by - MG.h / 2, MG.w, MG.h, MG.h / 2, btn, { alpha: en, shadow: 0.8 + m.k, shadowColor: "rgba(228,197,138,0.45)" });
      K.text(MG.label, bx, by + 2, { size: 46, weight: 900, color: MG.ink, alpha: en });
    });
    // press ripple: not in the kit, draw it with ctx
    const rp = K.inv(tp, tp + 0.6, t);
    if (rp > 0 && rp < 1) {
      ctx.save(); ctx.globalAlpha *= 0.6 * (1 - rp); ctx.strokeStyle = btn; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cur[0], cur[1], K.lerp(12, 60, K.ease.eOC(rp)), 0, K.TAU); ctx.stroke(); ctx.restore();
    }
    K.fx.drawCursor(cur[0], cur[1], { press, alpha: Math.min(1, K.fx.enter(t, s + 0.2, 0.3)) });
  }),
});
```
