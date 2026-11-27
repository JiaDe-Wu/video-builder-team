---
title: "Recipe card · screen-to-dot: The projection screen shrinks into a light dot"
date: 2026-11-01T01:59:58+08:00
lastmod: 2026-11-01T09:08:08+08:00
tags: [ai-dlc, reference]
status: draft
---

# screen-to-dot: The projection screen shrinks into a light dot

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Updated for form-first v1.0: added the "Applicable forms" and "Engine" rows to the property table; added the version table |

| Property | Value |
|---|---|
| Name | screen-to-dot (the projection screen shrinks into a light dot) |
| One-liner | The meeting room goes dark, leaving only the projection screen; the screen shrinks and slides to the lower left, turning into an orange light dot, and the dot of the next scene carries on from there |
| Applicable intents | I12 metaphor, made concrete ("that proposal" becomes "an answer"); a transition card, attached to the previous shot's `transition_out: "match-cut"` |
| Applicable worlds | cinematic-story (verified); realistic-drama (a projection screen or monitor on a realistic background can shrink the same way, to be tested) |
| Applicable forms | Group A: first-person-monologue, character-fable |
| Engine | canvas-kit (per-pixel effects: glow, particles, gradient light, characters drawn on canvas; a HyperFrames-native film puts it into a sub-composition as one canvas layer) |
| Duration | Shrink 1.3 s + hand-over 0.7 s, 2.0 s in total; from 1.7 s before the next line starts to 0.3 s after it starts (18.9-20.9 s in the original film) |
| Energy | Low (a quiet change of thought, not an impact) |
| Status | Verified |
| Reference implementation | `series1-story-v2/index.html` -> `trans1` (constants `SCR`, `DOT0`); the next shot that takes over is the "first light dot" passage at the start of `scene2` |
| Borrowed from | video-shotcraft `shots/transition/circle-match-iris.md`: "the circles of the two scenes must be strictly concentric, that is the make-or-break point; hard-code the anchor as one group of constants and have every element refer to the same group", "the semantics must come in pairs" (Apache-2.0) |

## Composition

- The previous shot (the meeting room) is drawn as usual until this card takes over.
- Overlay 1: a dark base of the same color as the frame (`rgba(14,21,29,…)`), covering the full screen within 0.6 s, so the meeting room disappears and only the projection screen is left.
- Overlay 2: the projection screen itself. Converted to screen coordinates using the camera at the end of the previous shot (zoom 1.16, center (760, 700)); starting from that rectangle, its center slides to the dot's end point (250, 560), the size shrinks to 28×28, and the corner radius grows from 0 to 14 so it becomes a circle. The color changes from the screen's light gray to the orange `accent` at 85%.
- Overlay 3: the end-point light dot `K.glowDot`, radius 14, starting to fade in once progress passes 60%.
- Next shot: dark blue background; the light dot starts from (250, 560), drops to chest height within 1.2 s and then crosses the frame horizontally (see dot-pass-through).
- There is only one focus from start to finish: projection screen -> light dot.

## Timeline

Original film: the last line of the previous shot is line 3 ("I couldn't say a single word"), and the first line of the next shot is line 4 ("I handed in the proposal, but learned nothing"). S(next) below means the start of the first line of the next shot.

| Moment | What happens |
|---|---|
| S(next) − 1.7 (18.9 s in the original, 0.4 s before the end of line 3) | The transition starts: the dark overlay starts to cover, the projection screen starts to shrink (eIOC) |
| S(next) − 1.1 | The dark base is fully covering; only the projection screen is left on screen |
| Progress 60% (about S(next) − 0.85) | The end-point light dot starts to fade in |
| Progress 85% (about S(next) − 0.6) | The screen changes from light gray to orange |
| S(next) − 0.5 | The next shot starts to fade in (0.3 s), on top of the overlay |
| **S(next) − 0.4** | The screen has shrunk into a dot and lands exactly on (250, 560); **the light dot of the next shot starts at the same moment from the same coordinates** |
| S(next) − 0.4 -> S(next) + 0.3 | The overlay fades out (already covered by the next shot) |
| S(next) + 0.3 | The previous shot ends |

## Parameters

| Parameter | Default | Feel when adjusting |
|---|---|---|
| Lead `lead` | 1.7 s | Puts the shrink in the gap between the tail of the previous line and the next line; < 1.2 s is too rushed and does not read as "turned into a dot" |
| Shrink duration | 1.3 s, eIOC | < 0.8 s reads as "sucked away", > 1.8 s drags |
| Dark base fully covering | 0.6 s | If it covers too slowly, the meeting room is still pushing in and the screen overlay and the backdrop underneath fall out of register |
| End point `dot` | (250, 560), radius 14 | The end point must be the start of the next shot's dot path; put it in the left third to leave distance for the crossing afterwards |
| Color change point | Progress 85%, hard cut | The original film is a hard cut; if it feels like a jump, change it to a 70%-90% cross-fade (`blend` in the skeleton, suggested value, to be tested) |
| Light dot fade-in | Progress 60% -> 100% | In the original film the dot is drawn still at the end point; to make it follow the screen's center use `dotFollows` in the skeleton (suggested value, to be tested) |
| Previous shot's camera | Zoom 1.16, center (760, 700) | Must be exactly the same as the `K.cam` parameters at the end of the previous shot; both sides refer to the same group of constants |

## Known pitfalls

1. **The three sets of coordinates must be one group of constants**: the projection screen's position in the scene (`SCR`), the camera parameters at the end of the previous shot, and the light dot's end point (`DOT0`). If the previous shot changes its push-in end point, the overlay's starting rectangle no longer matches the backdrop beneath; if the next shot changes the dot's start, the dot jumps at the hand-over. The skeleton uses `stdScreenOnScreen(sc)` to compute screen coordinates from the same group of constants.
2. **The hand-over moment is also a constant**: the moment the overlay shrinks to the dot (S(next) − 0.4) is the moment the next shot's dot starts. Both sides call `stdHandoff()`; do not write a number in each.
3. **The dot arrives before the screen.** In the frame extracted from the original at 19.72 s: the screen is still a 240×116 light-gray rounded block and the dot is already lit at its lower-left corner, so it looks like an extra dot at the corner of the screen; at 19.82 s the screen turns orange and then shrinks into the dot. It looks fine, but it is not "the screen turns into the dot". For a strict "turns into", enable `dotFollows` so the dot follows the screen's center.
4. **The color change is a hard cut.** At 19.72 s it is still light gray and at 19.82 s already orange; the screen is then still about 160×100 px, so the jump can be seen.
5. **The heartbeat has not stopped.** The previous shot's heartbeat pulse (from S(3) + 2.4, once a second, +0.8%) continues after the transition starts; the overlay is computed at 1.16× and the backdrop beneath jumps between 1.16 × 1.008, a difference of about 4px at the edge. At the current amplitude it cannot be seen; if you increase the heartbeat amplitude two screens will show.
6. **The transition segment must belong to some shot.** The skeleton draws the overlay at the end of the previous shot's `draw` (inside `K.run`), so `shotCovers` judges it normally. If you draw the overlay outside `K.run` and still want the check to know which shot this moment belongs to, call `K.rec("shot", { id: "S01", alpha: 1 })` by hand.
7. **The light dot does not enter the frame log** (`K.glowDot` does not log), so the check cannot see it. To let the contract find the dot, add `K.rec("asset", { id: "ui.answerDot", x, y, alpha })` when drawing it: an ID starting with `ui.` is skipped by the asset acceptance check, and `must_show_asset` can find it. The next shot in the skeleton does exactly this.
8. The overlay's dark base color must match the next shot's background (around `#0E151D` in the original), or the next shot's fade-in shows a brightness jump.
9. The corner radius of `K.rr` cannot exceed half of the short side; the skeleton computes `Math.min(w, h) / 2 * p`, which is exactly a circle at `p = 1`.

## Shot contract example

A transition does not take a shot of its own: the previous shot writes `transition_out: "match-cut"` and states in `rubric` that this card is followed; the next shot takes over from the hand-over moment. The `lines` of the two shots do not overlap.

```json
[
  {
    "id": "S01",
    "lines": [1, 2, 3],
    "owner": "motion-designer",
    "intent": "hook",
    "recipe": "meeting-question-bubbles",
    "camera": {"move": "push", "s": [1.0, 1.16], "focus": [760, 700], "ease": "eIOC"},
    "transition_out": "match-cut",
    "energy": [2, 4],
    "rubric": ["The transition follows screen-to-dot: the projection screen shrinks into a light dot, end point (250, 560), hand-over at S(4) − 0.4", "Can the viewer see \"that proposal\" turn into a light dot?"]
  },
  {
    "id": "S02",
    "lines": [4, 5, 6],
    "owner": "motion-designer",
    "intent": "metaphor",
    "recipe": "dot-pass-through",
    "camera": {"move": "static"},
    "transition_out": "cross-dissolve",
    "energy": [2, 3],
    "must_show_asset": [
      {"id": "ui.answerDot", "at_line": 4, "frac": 0.1, "within_s": 0.3}
    ],
    "rubric": ["Is the position where the light dot starts the same point the previous shot shrank into, with no jump?"]
  }
]
```

Sampling moment: 20.6 + 0.1 × 2.556 + 0.3 = 21.16 s; the light dot started at 20.2 s and is then at x ≈ 676 with opacity 1. `shotCovers` also confirms at the midpoint of line 3 (16.99 s) that the frame is S01 and at the midpoint of line 4 (21.88 s) that it is S02.

## Implementation skeleton

```js
// The projection screen shrinks into a light dot. The previous shot covers L1-L3, the next shot covers L4-L6 (lines 1-3 and 4-6 of the original film)
const L1 = 1, L3 = 3, L4 = 4, L6 = 6;
const STD = {
  scr: { x: 300, y: 150, w: 780, h: 440 },   // position of the projection screen in scene coordinates (shared with the previous shot)
  focus: [760, 700], sc: 1.16,               // the camera at the end of the previous shot (shared with the previous shot)
  dot: [250, 560], dotR: 14,                 // end point = start of the next shot's light dot (shared with the next shot)
  lead: 1.7, land: 0.4, tail: 0.3, fillIn: 0.6,
  blend: [0.85, 0.85],                       // color-change range; [0.7, 0.9] is a cross-fade (suggested value, to be tested)
  dotFollows: false,                         // true: the dot follows the screen's center (suggested value, to be tested)
  base: "#0E151D",
};
const stdHandoff = () => S(L4) - STD.land;   // the hand-over moment, used by both shots
function stdScreenOnScreen(sc) {
  const [fx, fy] = STD.focus;
  return { x: fx + (STD.scr.x - fx) * sc, y: fy + (STD.scr.y - fy) * sc, w: STD.scr.w * sc, h: STD.scr.h * sc };
}
function screenToDot(t) {
  const a0 = S(L4) - STD.lead, a1 = stdHandoff();
  if (t < a0 || t > S(L4) + STD.tail) return;
  const p = K.ease.eIOC(K.inv(a0, a1, t));
  K.fill(`rgba(14,21,29,${Math.min(1, K.inv(a0, a0 + STD.fillIn, t)).toFixed(3)})`);
  const r0 = stdScreenOnScreen(STD.sc);
  const cx = K.lerp(r0.x + r0.w / 2, STD.dot[0], p), cy = K.lerp(r0.y + r0.h / 2, STD.dot[1], p);
  const w = K.lerp(r0.w, STD.dotR * 2, p), h = K.lerp(r0.h, STD.dotR * 2, p), rad = Math.min(w, h) / 2 * p;
  const A = 1 - K.inv(a1, S(L4) + STD.tail, t);
  const k = STD.blend[1] > STD.blend[0] ? K.inv(STD.blend[0], STD.blend[1], p) : (p < STD.blend[0] ? 0 : 1);
  if (k < 1) K.rr(cx - w / 2, cy - h / 2, w, h, rad, `rgba(232,237,242,${(1 - p * 0.3).toFixed(3)})`, { alpha: A * (1 - k) });
  if (k > 0) K.rr(cx - w / 2, cy - h / 2, w, h, rad, K.col("accent", "#D97A1C"), { alpha: A * k });
  if (p > 0.6) {
    const [dx, dy] = STD.dotFollows ? [cx, cy] : STD.dot;
    K.glowDot(dx, dy, STD.dotR, K.inv(0.6, 1, p));
  }
}

// Previous shot (simplified: meeting room + projection screen; see meeting-question-bubbles for the full drawing)
SHOTS.push({
  id: "S01", s: S(L1) - 1.2, e: S(L4) + STD.tail, fi: 0.6, fo: 0.01,
  draw: (t, a) => K.alpha(a, () => {
    const sc = K.lerp(1.04, STD.sc, K.ease.eIOC(K.inv(S(L3) - 0.2, S(L4) - 0.6, t)));
    K.cam({ s: sc, fx: STD.focus[0], fy: STD.focus[1] }, () => {
      K.vgrad(["#1B2633", "#10171F"]);
      K.radial(STD.scr.x + STD.scr.w / 2, STD.scr.y + STD.scr.h / 2, 900, "rgba(170,200,235,0.16)", 1);
      K.rr(STD.scr.x, STD.scr.y, STD.scr.w, STD.scr.h, 6, "#E8EDF2");
      K.rr(STD.scr.x + 40, STD.scr.y + 36, STD.scr.w * 0.38, 26, 6, "#3A4A5C");
      K.personBack(760, 960, 1.8, { col: "#070C12", rim: "#5D7C9C", rimA: 0.5 });
    });
    K.vignette(0.7);
    screenToDot(t);                          // the overlay is drawn inside the previous shot, so shotCovers judges it as usual
  }),
});
// Start of the next shot: the light dot starts from the end point (see dot-pass-through for the full drawing)
SHOTS.push({
  id: "S02", s: S(L4) - 0.5, e: E(L6) + 1.3, fi: 0.3, fo: 0.6,
  draw: (t, a) => K.alpha(a, () => {
    K.vgrad(["#121C27", STD.base]);
    K.radial(960, 520, 900, "rgba(70,95,125,0.25)", 1);
    const d0 = stdHandoff(), d1 = S(L4) + 3.0, chestY = 784;
    if (t >= d0 && t <= d1 + 0.4) {
      const x = K.lerp(STD.dot[0], 1760, K.inv(d0, d1, t));
      const y = K.lerp(STD.dot[1], chestY, K.ease.eIOC(K.inv(d0, d0 + 1.2, t)));   // the original drops linearly; eIOC is added here (suggested value)
      const al = K.clamp((1650 - x) / 300, 0, 1);
      K.glowDot(x, y, STD.dotR, al);
      K.rec("asset", { id: "ui.answerDot", x, y, alpha: al });   // lets must_show_asset find the light dot
    }
    K.vignette(0.6);
  }),
});
```
