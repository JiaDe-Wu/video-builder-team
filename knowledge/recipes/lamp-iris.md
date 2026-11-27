---
title: "Recipe card · lamp-iris: Desk-lamp iris transition"
date: 2026-11-01T02:06:04+08:00
lastmod: 2026-11-01T09:25:48+08:00
tags: [ai-dlc, reference]
status: draft
---

# lamp-iris: Desk-lamp iris transition

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Changed for form-first v1.0: added the "Applicable forms" and "Engine" rows to the property table; added the version table |

| Property | Value |
|---|---|
| Name | lamp-iris (desk-lamp iris transition) |
| One-liner | A desk lamp clicks on, an iris centered on the bulb opens quickly, and the warm desk scene fills the frame from inside it, covering the cold rainy night of the previous act |
| Applicable intents | I13 turn (Group A style: change and realization) (primary: from cold to warm, from self-questioning to "I start to think"), I16 chapter, chapter card and breathing space (entering a new act); a transition-type card, attached to `transition_out: "light-iris"` of the previous shot |
| Applicable worlds | cinematic-story (verified); realistic-drama (usable when the realistic background has a light source such as a lamp, window or screen; to be tested) |
| Applicable forms | Group A: first-person-monologue, character-fable, dialogue-sketch |
| Engine | canvas-kit (per-pixel effects: glow, particles, gradient light, characters drawn on canvas; a native HyperFrames film puts it into a sub-composition as one canvas layer) |
| Duration | Iris 1.3 s (it actually fills the whole screen in 0.45 s), starting 0.9 s before the first line of the next shot (in the original film 57.4–58.7 s) |
| Energy | Medium (one of the main sync points of the whole film: sound effect + a key change in the score on the same frame) |
| Status | Verified |
| Reference implementation | `series1-story-v2/index.html` → the section of `draw` titled "Transition 3: the desk lamp clicks on" (`i0`, `i1`, the circular `clip`), `desk` (constant `BULB`); the shot it enters is `scene4` |
| Borrowed from | video-shotcraft `shots/transition/circle-match-iris.md` (the iris must open from a meaningful point in the picture, not from an arbitrary point), `shots/effects/light-play-moves.md` pattern A (when a light is switched on, the filament flickers twice as it warms up, 4–10 frames), `shots/transition/transition-hidden-cut.md` pattern C (slow warm-light rise and fast convergence read as a fault flash) (Apache-2.0) |

## Composition

- The previous shot (rainy window, cool blue) is drawn as usual; outside the iris it stays visible.
- The iris: a circular clip (`K.iris`) centered on the bulb (575, 418); inside the circle the full picture of the next shot is drawn.
- The next shot (desk, warm brown): vertical gradient `#1F1914 → #15110D`; a warm light `rgba(242,182,107,0.42)` of 1100px centered on the bulb; the desktop is below y 800; the desk lamp on the left (arm (430, 792)→(470, 560)→(560, 400), shade rotated 0.35 rad); bulb `K.glowDot` radius 16, halo 4 times, color `bulb`; a person, front, half body, at (900, 690), scale 1.12.
- The center is the bulb: the light comes out of the lamp, so "the light spreads" reads as cause and effect.
- Focus: on the bulb during the transition; back to the person once the screen is filled.

## Timeline

The previous shot is lines 7–10 of the original film (rainy window); the next shot starts at line 11, "So I started to think—". S(1) below means the start of the first line of the next shot.

| Moment | What happens |
|---|---|
| E(last line of previous shot) + 0.4 (original film 57.33 s) | The last three lines of text on the glass start to fade out (0.6 s) |
| **S(1) − 0.9** (original film 57.4 s, 0.47 s after the previous line ends) | "Click" sound effect; the iris opens from the bulb; the score brings in strings and turns to major on this frame |
| S(1) − 0.45 | The iris radius reaches 1500px, covers the farthest corner of the picture (1920, 1080), and the whole picture has become the desk |
| S(1) + 0.4 | The iris animation ends; after that the radius is fixed at 4000 |
| S(1) + 0.5 | The previous shot ends |
| From the first line of the next shot | The next shot plays as usual (ai-companion-dialogue) |

## Parameters

| Parameter | Default | Feel when adjusting |
|---|---|---|
| Center `bulb` | (575, 418) | Must be the screen coordinate of a real light source in the next shot; if the next shot has a camera push, convert with the push |
| Lead `lead` | 0.9 s (starts at S(1) − 0.9) | Put it in the gap after the previous line ends and before the next line starts; the same frame as the "click" |
| Animation duration `open` | 1.3 s | It actually fills the screen at 0.45 s (see pitfall 1); raising this number barely changes the time to fill |
| Radius curve | `2300 × eOC(p)^1.3` | Fast first, slow later; to make all 1.3 s visible change it to `1550 × eIOC(p)` (suggested value, to be tested) |
| Radius after filled | 4000 | Anything larger than the picture diagonal is enough |
| Iris stroke `rim` | 0 (the original film has none) | To make the edge look more like "light", give 0.6: a 3px warm stroke along the iris edge, fainter as the radius grows (suggested value, to be tested) |
| Warm-up flicker `flicker` | off | When on, the iris opens 0.2 s later and the bulb flickers twice before it (4 frames each) (suggested value, to be tested) |
| Ending of the previous shot | The previous shot ends at S(1) + 0.5, fading out over 0.2 s | The previous shot must be drawn until after the iris has filled the screen, otherwise a black background shows outside the circle |

## Known pitfalls

1. **The iris actually fills the screen in 0.45 s.** With radius `2300 × eOC(p)^1.3` and a bulb-to-farthest-corner (1920, 1080) distance of about 1500px, `eOC(p)^1.3 = 0.652` at p ≈ 0.345, that is 0.45 s after the start. Frames pulled from the original film: at 57.55 s (0.15 s after the start) the iris radius is about 560px, at 57.75 s (0.35 s) the right edge is already at x ≈ 1830. For the remaining 0.85 s the iris keeps growing off screen. The impression is "it snapped on", which matches the "click"; if the contract needs "slowly spreading", change the curve, do not lengthen the duration.
2. **The edge is hard.** `K.iris` is only a circular clip, with no soft edge and no light. The original film accepted the hard edge (it fills too fast to see the edge). Once you make it slower the hard edge becomes very visible, and then you need the `rim` stroke.
3. **The center must be the same constant.** The bulb is drawn at `bulb` in the next shot and the iris also opens from `bulb`; if the next shot has a camera push, use the screen coordinate after the push as the iris center (conversion as `stdScreenOnScreen` in screen-to-dot).
4. **Text in the previous shot gets cut by the circle edge.** In the original film's frame at 57.55 s: half of a "?" can still be seen outside the circle. The original film's fix was to start fading out the last three lines of text 0.07 s before the iris starts; in a new film the last text of the previous shot should start to fade at least when the iris starts.
5. **The iris picture must be counted into the next shot.** The skeleton writes the clip inside the next shot's `draw` (within `K.run`) with `fi` set to 0.01, and `shotCovers` judges as usual. The original film drew it separately outside `K.run`; if you write it the way the original did, record manually inside the clip: `K.rec("shot", { id: "S04", alpha: 1 })`.
6. The color of `K.radial` must be an `rgba(…)` string; writing the desk's warm light as `#F2B66B` draws a solid 2200px square that covers the whole scene.
7. **Sound is half of this card.** The "click" must be pinned to the `i0` frame (0–1 frame late, never earlier than the picture); the score changes at the same moment (strings come in, key change). An iris without sound reads as an ordinary wipe. This is one of the main sync points of the whole film; write it into the composer's sync-point table.
8. Use it only once in a film. A meaningful transition such as the lamp iris or screen-to-dot becomes a trick when used a second time (transition types ≤3–4 per film, `craft-playbook.md` 6.2).
9. Leave the fade-out of the next shot to `fo` of `K.run` (the original film lowered the opacity of `scene4` inside the iris from S(14) − 0.8 to S(14) − 0.2); do not do it in both places.

## Shot contract example

One entry for each of the two shots, with non-overlapping `lines`; the transition hangs on `transition_out` of the previous shot.

```json
[
  {
    "id": "S03",
    "lines": [7, 8, 9, 10],
    "owner": "motion-designer",
    "intent": "self-question",
    "recipe": "glass-writing",
    "camera": {"move": "slow-push", "s": [1.0, 1.06], "focus": [960, 460], "ease": "linear"},
    "transition_out": "light-iris",
    "energy": [1, 3],
    "must_show": [
      {"text": "What if it's false?", "at_line": 10, "frac": 0.85, "within_s": 0.6, "min_px": 60}
    ],
    "hold_after_s": 0.9,
    "max_focus": 3,
    "rubric": ["The transition follows lamp-iris: the center is the bulb of the next shot (575, 418), it starts at S(11) − 0.9, on the same frame as the \"click\" and the change in the score"]
  },
  {
    "id": "S04",
    "lines": [11, 12, 13],
    "owner": "motion-designer",
    "intent": "roles",
    "recipe": "ai-companion-dialogue",
    "camera": {"move": "static"},
    "transition_out": "cross-dissolve",
    "energy": [2, 3],
    "must_show": [
      {"text": "Why?", "at_line": 13, "frac": 0.42, "within_s": 0.6, "min_px": 36}
    ],
    "must_show_asset": [
      {"id": "ui.aiTile", "at_line": 12, "frac": 0.32, "within_s": 0.6}
    ],
    "hold_after_s": 1.0,
    "max_focus": 2,
    "rubric": ["At the moment the light comes on, does the mood turn from cold to warm?"]
  }
]
```

Sampling moments: 49.4 + 0.85 × 7.53 + 0.6 = 56.40 s (the text finishes being written at 56.35 s; adding 0.9 s gives 57.30 s, before the iris starts at 57.4 s); 66.5 + 0.42 × 9.231 + 0.6 = 70.98 s ("Why?" pops up at 70.38 s, settles at 70.88 s, and leaves only at 73.59 s); 61.0 + 0.32 × 4.862 + 0.6 = 63.16 s (the AI tile pops up at 62.56 s, opacity full at 62.91 s). `shotCovers` confirms at the midpoint of line 11 (59.34 s) that the picture is already S04.

## Implementation skeleton

```js
// Desk-lamp iris transition. The previous shot covers P1–P4 (lines 7–10 of the original film), the next shot covers L1–L3 (lines 11–13 of the original film), NEXT = first line of the shot after that
const P1 = 7, P4 = 10, L1 = 11, L2 = 12, L3 = 13, NEXT = 14;
const LI = { bulb: [575, 418], lead: 0.9, open: 1.3, rMax: 2300, pow: 1.3, rim: 0, flicker: false };
const liStart = () => S(L1) - LI.lead + (LI.flicker ? 0.2 : 0);   // the "click" and the score change are pinned to this frame
function liRadius(t) {
  const i0 = liStart(), i1 = i0 + LI.open;
  if (t < i0) return 0;
  return t < i1 ? LI.rMax * Math.pow(K.ease.eOC(K.inv(i0, i1, t)), LI.pow) : 4000;
}
function liDesk(t) {
  const [bx, by] = LI.bulb;
  K.vgrad(["#1F1914", "#15110D"]);
  K.radial(bx, by, 1100, "rgba(242,182,107,0.42)", 1);
  ctx.fillStyle = "#2D231A"; ctx.fillRect(0, 800, K.W, K.H - 800);
  K.seg(0, 800, K.W, 800, "rgba(255,210,150,0.25)", 3);
  ctx.save(); ctx.strokeStyle = "#3B2E22"; ctx.lineWidth = 12; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(430, 792); ctx.lineTo(470, 560); ctx.lineTo(560, 400); ctx.stroke();
  ctx.fillStyle = "#3B2E22"; ctx.beginPath(); ctx.ellipse(430, 796, 78, 14, 0, 0, K.TAU); ctx.fill();
  ctx.translate(575, 395); ctx.rotate(0.35);
  ctx.beginPath(); ctx.moveTo(-40, -36); ctx.lineTo(40, -36); ctx.lineTo(80, 30); ctx.lineTo(-80, 30); ctx.closePath(); ctx.fill();
  ctx.restore();
  K.glowDot(bx + 8, by + 8, 16, 1, K.col("bulb", "#FFE2B0"), 4);
}
// Content of the next shot (simplified; for the full drawing see ai-companion-dialogue)
function liNext(t) {
  liDesk(t);
  K.personFront(900, 690, 1.12, { skin: "#E6C7A6", hair: "#2E2219", body: "#5A4535", mouth: -0.2, ldy: 1, brow: 0.5 });
  const ap = K.pop(t, S(L2) + D(L2) * 0.32, 0.7);
  K.ui.aiTile(1380, 500 + Math.sin(t * 1.3) * 6, ap.s, ap.a);
  const settle = S(L3) + D(L3) * 0.8, out = 1 - K.inv(settle - 0.3, settle + 0.3, t), q = K.pop(t, S(L3) + D(L3) * 0.42);
  K.ui.bubble(1000, 250, 230, 92, "Why?", { tail: 1050, alpha: q.a * out, sc: q.s, size: 40, color: "#1C2B3A" });
  K.vignette(0.5);
}

// Previous shot (simplified: rainy night + the last line of text on the glass; for the full drawing see glass-writing)
SHOTS.push({
  id: "S03", s: S(P1) - 1.3, e: S(L1) + 0.5, fi: 1.2, fo: 0.2,
  draw: (t, a) => K.alpha(a, () => {
    K.fill("#0B1218"); K.radial(960, 440, 900, "rgba(127,166,207,0.12)", 1);
    const t0 = S(P4) + D(P4) * 0.85, p = K.ease.eOC(K.inv(t0, t0 + 0.7, t)), f = 1 - K.inv(E(P4) + 0.4, E(P4) + 1.0, t);
    K.text("What if it's false?", 960, 580, { size: 70, weight: 700, family: "serif", color: K.col("paper", "#F3EBDD"),
      alpha: f * Math.min(1, p * 1.5), reveal: p, glow: 0.5, glowColor: "rgba(242,182,107,0.6)" });
    K.vignette(0.65);
  }),
});
// Next shot: the iris opens from the bulb
SHOTS.push({
  id: "S04", s: S(L1) - LI.lead, e: S(NEXT) - 0.2, fi: 0.01, fo: 0.6,
  draw: (t, a) => K.alpha(a, () => {
    const r = liRadius(t), [bx, by] = LI.bulb;
    if (LI.flicker && t < liStart()) {                      // warm-up flicker twice (suggested value, to be tested)
      const f = Math.floor((t - (S(L1) - LI.lead)) * 30);
      if (f < 4 || (f >= 8 && f < 12)) K.glowDot(bx + 8, by + 8, 10, 0.8, K.col("bulb", "#FFE2B0"), 3);
    }
    K.iris(bx, by, r, () => liNext(t));
    if (LI.rim > 0 && r > 1 && r < 1600) {
      ctx.save(); ctx.strokeStyle = `rgba(255,214,160,${(LI.rim * (1 - r / 1600)).toFixed(3)})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(bx, by, r, 0, K.TAU); ctx.stroke(); ctx.restore();
    }
  }),
});
```
