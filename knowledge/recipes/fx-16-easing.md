---
title: "Recipe card · fx-16-easing: Easing"
date: 2026-11-01T01:59:43+08:00
lastmod: 2026-11-01T09:08:08+08:00
tags: [ai-dlc, reference]
status: draft
---

# fx-16-easing: Easing

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Changed for form-first v1.0: added the "Applicable forms" and "Engine" rows to the property table; added the version table |

| Property | Value |
|---|---|
| Name | fx-16-easing (easing) |
| One-liner | One set of easing curves and duration tiers for the whole film: entrances decelerate, exits are faster and lighter, movements are slow at both ends. The values come from the `motion` block of the world tokens; the motion designer uses only these functions |
| Applicable intents | All (I01–I16); the entrances, exits and movements in every other recipe card follow this card |
| Applicable worlds | All: cinematic-story, flat-infographic, whiteboard-doodle, realistic-drama, brand-beat, launch-keynote; the value for each is in the parameter table |
| Applicable forms | universal |
| Engine | both (the skeleton is canvas-kit; layout, timing and parameters can be copied as they are; a native HyperFrames film rewrites it in a sub-composition with HTML/CSS + GSAP following the parameter table) |
| Duration | Takes no shot of its own; it sets the duration tier of every action: instant 0.07–0.13, fast 0.2–0.33, medium 0.4–0.6, slow 0.8–1.2, very slow 1.5–4 seconds |
| Energy | Low (takes no energy slot of its own) |
| Status | Sample-verified |
| Reference implementation | `sample-gallery/index.html` → `demos` segment 16 (comment `// 16 easing`); `video-dlc/kit/kit.js` → `K.fx.enter`, `K.fx.exit`, `K.ease`, `K.win`, `K.pop` |
| Borrowed from | video-shotcraft `references/aesthetic-rules.md` R2 (a visible movement does not use constant speed; constant speed reads as a cheap PPT) (Apache-2.0); defaults come from this library's `knowledge/books/craft-playbook.md` section 7 |

## Composition

This card has no fixed picture; it defines how elements move in every shot. The skeleton carries an "easing comparison" test shot; when you change the world, render this shot first to see how it feels:

- Three horizontal tracks, y = 380 / 550 / 720, each running from x 700 to 1620, 2px thin line.
- A label at the left of each track (36px): "Linear (like PPT)", "Enter: decelerate", "Exit: accelerate" (the exit track also runs shorter).
- On each track a light dot (`K.glowDot`, radius 14) with 6 trailing afterimages sampled at 0.03 s intervals, so the speed change is visible at a glance.
- The first track is the counter-example (gray); the other two use the accent color.

## Timeline

Every action's moment is counted back from the narration:

| Action | How to compute the start |
|---|---|
| Entrance of text to be read | In position 0.2 s before the narration says it: start = keyword moment − `motion.enter` − 0.2 |
| Elements of the same group enter one after another | The next starts when the previous is 40%–60% done (`craft-playbook.md` 7.4 "Overlap") |
| Element exit | Starts `motion.exit` seconds before the action that follows it begins |
| Hold after settling | Key information ≥1 s (R1), everything else ≥ `motion.hold_min` |
| Shot transition out | Left to `fo` of `K.run`; do not add another fade-out inside `draw` |

Comparison test shot: at S(1) + 0.4 the first two tracks start together and run for 1.6 s; at S(1) + 2.2 the third track starts and runs for 0.6 s, fading out over its last 20%.

## Parameters

**`motion` of each world (from `kit/worlds/*.json`)**

| World | `enter` | `exit` | Exit/enter | `ease_in` | `hold_min` | Character |
|---|---|---|---|---|---|---|
| cinematic-story | 0.60 | 0.45 | 75% | `eOC` | 1.0 | Slow, very slow; text does not rebound |
| realistic-drama | 0.60 | 0.45 | 75% | `eOC` | 1.0 | Same as cinematic story |
| whiteboard-doodle | 0.50 | 0.30 | 60% | `eOC` | 1.2 | Mostly "medium", slight rebound |
| flat-infographic | 0.45 | 0.30 | 67% | `eOB` | 0.8 | Fast, medium, rebound c1 = 1.4 (about 7% overshoot) |
| brand-beat | 0.38 | 0.35 | 92% | `eOB` | 0.6 | Fast, follows the beat |
| launch-keynote | 0.70 | 0.40 | 57% | `eOQ` | 1.0 | Slow entrance, strong deceleration; the quality comes from slowness |

**Use → kit call → duration tier** (`craft-playbook.md` 7.1 and 7.2 with the kit's names)

| Use | Call | Duration |
|---|---|---|
| Element enters (decelerates into place) | `K.fx.enter(t, t0)`, curve and duration from the world | Small element 0.33–0.5; card or title 0.5–0.8; full screen 0.8–1.2 |
| Element exits (accelerates away) | `K.fx.exit(t, t0)` (`eIQ`) | 60%–70% of the entrance |
| Movement, camera move | `K.lerp(a, b, K.ease.eIOC(K.inv(t0, t1, t)))` | 1.5–4 seconds |
| A settle with weight | `K.pop(t, t0, 0.45)` (`eOB`, c1 = 1.4, maximum scale 1.018) | 0.4–0.6 |
| Slam down, land on contact | `K.ease.eIC` | 0.17–0.27 (5–8 frames) |
| Width, length, line drawing, progress | `K.ease.eOC` (do not use `fx.enter`, which overshoots) | 0.3–0.8 |
| Number roll | `K.fx.digitRoll` (`eOX`) | 0.8–1.5 |
| Constant speed | `K.ease.linear` | Only progress bars, clocks, marquees, and a push-in too slow to notice |

## Known pitfalls

1. **No function reads `motion.ease_out`.** In kit.js only three places read `T.motion` (lines 195, 303, 304), and the only fields are `ease_in`, `enter`, `exit`. The curve of `K.fx.exit` is hard-coded to `eIQ` and `K.win` (that is, the shot fade-out of `K.run`) is hard-coded to `eIOC`: the two exit paths in one film use different curves, and changing `ease_out` in the tokens has no effect. To unify them, file a component request so that both read `ease_out`.
2. **Entrances in FI and BB go above 1.** `eOB` reaches its maximum of 1.0706 at p = 0.611 (sampled every 0.001). In these two worlds the return value of `K.fx.enter` and `K.win` reaches 1.07: multiplied into a movement, the rebound is wanted; multiplied into a width, length or progress bar it adds 7% extra; multiplied into opacity, canvas ignores a `globalAlpha` assignment outside 0–1 and keeps the old value, and the opacity recorded in the frame log is greater than 1. Always wrap opacity in `Math.min(1, …)`, and always use `K.ease.eOC` for length-type values.
3. **Many functions do not read the world; their curve is hard-coded.** `K.fx.reveal`, `K.fx.lift`, `K.fx.scrollStory`, `K.ui.nameplate` hard-code `eOC`; `K.ui.stamp` hard-codes `eOC` and 0.22 s; `K.pop` hard-codes `eOB` (c1 = 1.4), so popping text with `K.pop` in cinematic-story also gives a 1.8% rebound, which breaks the rule "text in cinematic-story does not rebound". In cinematic-story and realistic-drama, enter text with `K.fx.enter`, not `K.pop`.
4. **Some token values differ from the playbook defaults** (the Art Director changes the tokens, the Motion Designer does not): brand-beat's exit is 92% of its entrance and launch-keynote's is 57%, while the playbook says 60%–70%; brand-beat's `hold_min` is 0.6 s, below R1's "key information ≥1 s after it settles", so key information still holds for 1 second.
5. `K.fx.exit` uses `eIQ` (quadratic); the playbook says easeInCubic (`eIC`). The difference is small, but within one film do not use `fx.exit` for some elements and a hand-written `eIC` for others.
6. In `K.fx.enter(t, t0, d)`, `d = 0` falls back to the world's default duration (the code is `d || default`); it does not become an instant appearance. For an instant appearance, do not call it.
7. **Do not use `fx.enter` for movement.** `enter` only decelerates and never accelerates; used for a movement that starts from rest, it has a sudden speed jump at the start, as if the element were shot out. For going from A to B use `eIOC`.
8. Constant speed is for four kinds of things only (R2 and the craft playbook). The first track of the sample film, "Linear (like PPT)", is the counter-example: the 6 afterimages of the constant-speed dot are spaced equally by the formula, so you cannot see any speed change; in the frame at 54.4 s (1.0 s after the start of segment 16), at the same moment, the afterimages of the "Enter: decelerate" track are clearly stretched longer, because it is in the fast part of the deceleration curve.

## Shot contract example

```json
{
  "id": "S12",
  "lines": [20],
  "owner": "motion-designer",
  "intent": "chapter",
  "recipe": "fx-16-easing",
  "camera": {"move": "static"},
  "transition_out": "cross-dissolve",
  "energy": [1, 2],
  "must_show": [
    {"text": "Part Two", "at_line": 20, "frac": 0, "within_s": 0.9, "min_px": 64}
  ],
  "hold_after_s": 1.0,
  "max_focus": 1,
  "rubric": ["Does the entrance decelerate into place and the exit accelerate away?", "Is any visible movement running at constant speed?"]
}
```

`within_s` follows the world's `enter`: the title starts 0.1 s after the line begins, the `enter` of LK is 0.7 s, so it is in position at 0.8 s and the sampling goes at 0.9 s. For cinematic-story (0.6) you can write 0.8, for FI (0.45) you can write 0.65.

## Implementation skeleton

```js
// fx-16 easing: the action functions shared by the whole film + a comparison shot to check the feel when you change the world. Change L1, L2 to the real line ids
const L1 = 20, L2 = 21;
const MOT = {
  fade: (t, t0, d) => Math.min(1, K.fx.enter(t, t0, d)),                 // opacity: never above 1
  rise: (t, t0, d, dist = 24) => (1 - K.fx.enter(t, t0, d)) * dist,      // entrance movement: FI/BB come with a rebound
  leave: (t, t0, d) => K.fx.exit(t, t0, d),                              // exit: 1 → 0
  move: (t, t0, t1, a, b) => K.lerp(a, b, K.ease.eIOC(K.inv(t0, t1, t))), // movement, camera: slow at both ends
  grow: (t, t0, d = 0.5) => K.ease.eOC(K.inv(t0, t0 + d, t)),            // width, line drawing: no overshoot
  keyIn: (key, d) => key - (d || (K.T.motion ? K.T.motion.enter : 0.6)) - 0.2, // in position 0.2 s before the keyword
};

// chapter title: enter → hold → exit, all through MOT
SHOTS.push({
  id: "S12", s: S(L1) - 0.3, e: E(L1) + 1.2, fi: 0.3, fo: K.T.motion ? K.T.motion.exit : 0.45,
  draw: (t, a) => K.alpha(a, () => {
    K.fill(C.bg);
    const t0 = S(L1) + 0.1, out = E(L1) + 0.6;
    const al = MOT.fade(t, t0) * MOT.leave(t, out);
    K.text("Part Two", 960, 500 + MOT.rise(t, t0), { size: 96, weight: 900, color: C.ink, alpha: al, role: "title" });
    K.rr(960 - 60, 580, 120 * MOT.grow(t, t0 + 0.3), 6, 3, C.accent, { alpha: al });
  }),
});

// easing comparison test shot (render it only when tuning a world; it does not go into the final film)
SHOTS.push({
  id: "T-ease", s: S(L2) - 0.2, e: E(L2) + 1.0, fi: 0.3, fo: 0.3,
  draw: (t, a) => K.alpha(a, () => {
    K.fill(C.bg);
    const s0 = S(L2);
    const rows = [["Linear (like PPT)", K.ease.linear, s0 + 0.4, 1.6, 700, 1160],
                  ["Enter: decelerate", K.E(K.T.motion ? K.T.motion.ease_in : "eOC"), s0 + 0.4, 1.6, 700, 1160],
                  ["Exit: accelerate", K.ease.eIQ, s0 + 2.2, 0.6, 1160, 1620]];
    rows.forEach(([name, e, t0, d, xa, xb], k) => {
      const y = 380 + k * 170, col = k === 0 ? C.faint : C.accent;
      K.text(name, 300, y, { size: 36, weight: 800, color: k === 0 ? C.sub : C.ink, align: "left" });
      K.seg(700, y, 1620, y, C.line, 2);
      for (let j = 1; j <= 6; j++) K.glowDot(K.lerp(xa, xb, e(K.inv(t0, t0 + d, t - j * 0.03))), y, 10, 0.12 * (7 - j) / 6, col, 1.2);
      const fadeOut = k === 2 ? 1 - K.inv(t0 + d * 0.8, t0 + d, t) : 1;
      K.glowDot(K.lerp(xa, xb, e(K.inv(t0, t0 + d, t))), y, 14, fadeOut, col, 2.2);
    });
  }),
});
```
