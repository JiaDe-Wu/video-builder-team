---
title: "Recipe card · network-growth: A knowledge network grows"
date: 2026-11-01T02:00:33+08:00
lastmod: 2026-11-01T09:26:48+08:00
tags: [ai-dlc, reference]
status: draft
---

# network-growth: A knowledge network grows

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Updated for form-first v1.0: added the "Applicable forms" and "Engine" rows to the property table; added the version table; intensity converted to the 0-5 scale (`craft-playbook.md` 3.0) |

| Property | Value |
|---|---|
| Name | network-growth (a knowledge network grows) |
| One-liner | Starting from the light dot in the person's chest, 29 nodes grow one after another into a net that spreads upward: "bit by bit, it grows into something of my own" |
| Applicable intents | I12 making a metaphor concrete (accumulation, growth; primary), I13 change and insight |
| Applicable worlds | cinematic-story (primary); brand-beat (usable: cream background, lines and dots use the solid `accent` color); launch-keynote (usable: dark stage, lines use the `accent2` champagne color) |
| Applicable forms | Group A: first-person-monologue, character-fable; concept-explainer and timeline-chronicle can borrow "growing from one point into a net" |
| Engine | canvas-kit (per-pixel effects: glow, particles, gradient light, characters drawn on canvas; a HyperFrames-native film puts it into a sub-composition as one canvas layer) |
| Duration | One narration line (line 15 of the original film, 7.6 s); the net finishes growing between 20% and 95% of the line, then holds until the next shot. In the film the shot runs 85.5-95.1 s, about 9.6 s |
| Energy | Medium ("warm", intensity 4 on the 0-5 scale; marked 7 in v0.2) |
| Status | Verified |
| Reference implementation | `series1-story-v2/index.html` -> `scene6`, constant `NET` (generated with `mulberry(57)`); the same random generator in the kit is `rng` in `video-dlc/kit/kit.js` |
| Borrowed from | video-shotcraft `shots/effects/glow-flyline-moves.md` style C (event layer settles first, ambient layer freezes last, the end is truly still; landing points resonate on the same frame), Apache-2.0 |

## Composition

- Far: a vertical gradient, top color going from warm brown `#1E1813` to a purplish `#2A2238` (dawn is near), bottom color `#16110D`; a warm glow centered at (960, 880) with radius 1100, opacity rising 0.25 -> 0.40 with the progress of the line.
- Middle: the person `K.personFront` at (960, 760), s 1.05, smiling (mouth 0.4), head slightly raised (ldy −3, brow −0.3), chest glow 1 (left over from the previous shot, dot-settles-in-chest).
- Near: the net.
  - Root node = the chest (960, 888) (`personFront` y + 120 × s ≈ 886; the original film uses 888).
  - The other 29 nodes are generated with seed 57: angle in the upper half circle from −0.05π to −0.95π; radius `160 + 360√(i/30) + random 0-90`, so later nodes are farther out; centered on (960, 700), stretched 1.5× horizontally and 0.9× vertically; at least 90 px between nodes; y limited to 90-860, so nothing enters the subtitle area.
  - Each node connects to the nearest existing node, so it is a tree growing outward, not a grid.
  - Lines `rgba(242,182,107,0.55)` 2.5 px; nodes `K.glowDot` with radius 5-11 (random), 1 in every 4 uses the light warm `accent2`, the rest the orange `accent`.
- Focus: the net grows out of the chest; the eye is on the person first and then follows the net outward. Line 15 has subtitles.

## Timeline

Line 1 of this shot = line 15 of the original film, "What if every time I understand something, I never start over, and bit by bit it grows into something of my own?"

| Moment | What happens |
|---|---|
| S(1) − 0.7 | Fade in over 0.7 s, crossing with the previous shot |
| S(1) + D(1)×0.2 | The first node starts to grow. 87.7 s in the original; the narration is at "every time I understand something" |
| Every D(1)×0.75 / 30 ≈ 0.19 s | The next node: the line from its parent grows over 0.5 s (eOC); when the line reaches 80% the node's light dot appears and is full within 0.1 s |
| S(1) + D(1)×0.95 + 0.5 | The last node finishes growing. 93.74 s in the original, with the end of the line at 93.81 s: the net finishes just as "something of my own" is said |
| S(1) -> start of next line | The background top color goes from warm brown to purplish and the warm glow strengthens (the original film hard-cuts at the midpoint; the skeleton makes it a gradient, see pitfall 1) |
| E(1) + 0.3 -> + 1.3 | Fade out over 1.0 s, handing over to the next shot dawn-statement (dark to light) |

## Parameters

| Parameter | Default | Feel when adjusting |
|---|---|---|
| Node count | 30 (including the root) | < 15 does not read as a "net"; > 45 is too dense at 0.19 s intervals and looks like a particle effect |
| Seed | 57 (`K.rng(57)` and `mulberry(57)` of the original film are the same algorithm and give the same net) | After changing the seed, look at the layout again, see pitfall 2 |
| Distribution center, stretch | (960, 700), horizontal ×1.5, vertical ×0.9 | If the vertical stretch grows, the net presses onto the person's face |
| Minimum spacing | 90 px | < 60 px and the light dots bunch up |
| Vertical range | 90-860 | The lower limit 860 leaves room for the subtitle area (y >= 900) |
| Growth window | 20%-95% of the line | If it starts growing at the start of the line, the net appears before "every time I understand something" and steals the line |
| One node | Line 0.5 s eOC, light dot at 80% of the line | If the dot and the line appear together, it does not read as "growing out from here" |
| Rhythm | Even intervals (original) | For "faster as it grows": use `K.fx.stagger(i - 1, n - 1, t0, span, { accel: 0.6 })` for the start times; suggested value, to be tested |
| Line color | `rgba(242,182,107,0.55)` | Invisible on the cream background of brand-beat, use `rgba(217,122,28,0.6)`; launch-keynote uses `rgba(228,197,138,0.55)` |

## Known pitfalls

1. **The original film hard-cuts the background top color at the midpoint of the line**: `vgrad(dawn < 0.5 ? "#1E1813" : "#2A2238", …)`. Checked on extracted frames: at 90.6 s the top pixel of the frame is (40, 31, 22), at 90.8 s it is (51, 39, 53), a jump from warm brown to purple within one frame. Both colors are very dark and not conspicuous in the original; with brighter colors the jump would show. The skeleton uses two gradient layers, with the upper one fading in with progress.
2. The layout is computed once at load time with `K.rng(57)` (deterministic, does not change per frame). The generation loop tries each node at most 40 times, and if it cannot find a position that satisfies the spacing and vertical range it **places the node anyway**. With seed 57 all 29 nodes were measured to satisfy the spacing; after changing the seed, the node count or the stretch, render a still frame and check for overlaps and for dots that land in the face or the subtitle area.
3. The net is drawn above the person (the original film draws the person first and then the net), so lines starting at the chest pass over the body. Measured with seed 57: the root node has only 1 line going out, and no line or node falls inside the face ellipse (computed with the `personFront` head size 76×88); recompute after changing the seed.
4. `K.radial` only accepts `rgba()` strings. Here the warm glow opacity is assembled as `` `rgba(242,170,100,${0.25 + 0.15 * dawn})` ``, which is fine; changing it to hex would draw a solid square (the end stop is opaque).
5. The glow of `K.glowDot` is hard-coded warm orange `rgba(255,200,120,0.55)`: in the launch-keynote version the champagne-colored nodes still have a warm orange ring, which looks warm on a cool dark stage. A cool glow needs a component request (add a glow-color parameter to `glowDot`).
6. 29 `glowDot` per frame (one radial gradient each) plus 29 lines render fine; do not add a `ctx.filter` blur on top.
7. This shot has no on-screen text, so the contract can only confirm with `must_show_asset` that the person is there; whether the net has finished growing is checked by the review rubric.

## Shot contract example

```json
{
  "id": "S06",
  "lines": [15],
  "owner": "motion-designer",
  "intent": "metaphor",
  "recipe": "network-growth",
  "fallback_recipes": ["constellation-pullback"],
  "camera": {"move": "static"},
  "transition_out": "cross-dissolve",
  "energy": [3, 4],
  "must_show_asset": [
    {"id": "char.flat", "at_line": 15, "frac": 0.5, "within_s": 0}
  ],
  "max_focus": 1,
  "rubric": ["Does the net grow out of the light dot in the chest, rather than appear from nowhere?", "Does the net finish growing at the same moment as \"grows into something of my own\"?", "Does any dot press onto the face or land in the subtitle area?"]
}
```

Sampling moment: 86.2 + 0.5 × 7.607 + 0 = 90.0 s, when the person is on screen (when `personFront` is not given an `id`, the asset log records `char.flat`). The net's completion moment, 93.74 s, is not in the contract; it is written in the rubric.

## Implementation skeleton

```js
// network-growth: a net grows out of the chest
// Change L1 to the id of this line in timeline.json; NEXT is the next line (the background gradient runs to it)
const L1 = 15, NEXT = 16;
const NG = {
  px: 960, py: 760, ps: 1.05,
  root: [960, 888],                 // = the chest (py + 120 × ps ≈ 886; the original film uses 888)
  n: 30, seed: 57, c: [960, 700], sx: 1.5, sy: 0.9, gap: 90, yMin: 90, yMax: 860,
  from: 0.2, span: 0.75, grow: 0.5,
};
// Computed once at load; same seed and same order of random draws as NET in the original film
const NET = (() => {
  const r = K.rng(NG.seed), nodes = [{ x: NG.root[0], y: NG.root[1], p: -1, s: 8 }];
  for (let i = 1; i < NG.n; i++) {
    let x, y, ok = false, tries = 0;
    while (!ok && tries < 40) {
      const ang = -Math.PI * (0.05 + 0.9 * r()), rad = 160 + 360 * Math.sqrt(i / NG.n) + r() * 90;
      x = NG.c[0] + Math.cos(ang) * rad * NG.sx; y = NG.c[1] + Math.sin(ang) * rad * NG.sy;
      ok = nodes.every(n => (n.x - x) ** 2 + (n.y - y) ** 2 > NG.gap ** 2) && y > NG.yMin && y < NG.yMax; tries++;
    }
    let best = 0, bd = 1e9;
    nodes.forEach((n, j) => { const d = (n.x - x) ** 2 + (n.y - y) ** 2; if (d < bd) { bd = d; best = j; } });
    nodes.push({ x, y, p: best, s: 5 + r() * 6 });
  }
  return nodes;
})();

function netBg(k) {
  if (K.T.id === "brand-beat") { K.fill(C.bg); K.radial(960, 880, 1100, `rgba(255,206,150,${0.30 + 0.15 * k})`, 1); return; }
  if (K.T.id === "launch-keynote") { K.vgrad([K.col("bg0", C.bg), C.bg, K.col("bg2", C.bg)]); K.radial(960, 880, 1100, "rgba(200,204,214,0.10)", 1); return; }
  K.vgrad([[0, "#1E1813"], [1, "#16110D"]]);
  K.alpha(k, () => K.vgrad([[0, "#2A2238"], [1, "#16110D"]]));     // the original film hard-cuts at k = 0.5; here it is a gradient
  K.radial(960, 880, 1100, `rgba(242,170,100,${0.25 + 0.15 * k})`, 1);
}

SHOTS.push({
  id: "S06", s: S(L1) - 0.7, e: S(NEXT) - 0.1, fi: 0.7, fo: 1.0,
  draw: (t, a) => K.alpha(a, () => {
    const k = K.inv(S(L1), S(NEXT), t);
    netBg(k);
    K.personFront(NG.px, NG.py, NG.ps, { skin: "#E6C7A6", hair: "#2E2219", body: "#5A4535", mouth: 0.4, ldy: -3, brow: -0.3, glow: 1 });
    const line = K.T.id === "brand-beat" ? "rgba(217,122,28,0.6)" : K.T.id === "launch-keynote" ? "rgba(228,197,138,0.55)" : "rgba(242,182,107,0.55)";
    const dot = K.T.id === "launch-keynote" ? K.col("accent2") : C.accent, dot2 = K.col("accent2", C.accent);
    const t0 = S(L1) + D(L1) * NG.from, span = D(L1) * NG.span;
    NET.forEach((n, i) => {
      if (i === 0) return;
      const ti = t0 + span * (i / NET.length), p = K.ease.eOC(K.inv(ti, ti + NG.grow, t));
      if (p <= 0) return;
      const pa = NET[n.p];
      K.seg(pa.x, pa.y, K.lerp(pa.x, n.x, p), K.lerp(pa.y, n.y, p), line, 2.5, 1);
      if (p > 0.8) { const q = K.inv(0.8, 1, p); K.glowDot(n.x, n.y, n.s * (0.6 + 0.4 * q), q, i % 4 === 0 ? dot2 : dot, 2.6); }
    });
    K.vignette(K.T.id === "brand-beat" ? 0.06 : 0.45);
  }),
});
```
