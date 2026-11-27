---
title: "Recipe card · hf-spring: Closed-form spring (GSAP easing + multi-target superposition)"
date: 2026-11-01T20:30:00+08:00
lastmod: 2026-11-01T21:30:00+08:00
tags: [ai-dlc, reference]
status: draft
---

# hf-spring: Closed-form spring

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: `HF.S`, `HF.springEase`, `HF.track`, `HF.SPRING` in `kit/hf/core.js`, numbers from motion-broll and claude-motion; used throughout `sample-hf-kit-demo` |

| Property | Value |
|---|---|
| Name | hf-spring (closed-form spring) |
| One-liner | Things arrive "with weight": the position is computed from the analytic solution of a physical spring and handed to GSAP as an easing, identical at any seek time and with no simulation |
| Applicable intents | All; mainly the "settle" in I03 entrance, I17 UI action, I19 reveal and I20 beat event |
| Applicable worlds | All. Choose the preset by world: flat-infographic and brand-beat use settle / heavy (4-6% overshoot); launch-keynote uses heavy, MORPH (< 1%); cinematic-story and realistic-drama do not bounce text back, use SOFT / CAM; whiteboard-doodle uses settle |
| Applicable forms | universal |
| Engine | hyperframes (`kit/hf/core.js`); canvas-layer counterparts: `K.settle`, `K.pop` |
| Duration | Set by the preset; settling time (until within 0.1% of the final value): FAST 0.32 s, MORPH 0.58 s, settle 0.78 s, CAM 1.23 s, pop 1.00 s |
| Energy | Low to high depending on the preset: CAM / SOFT low, MORPH / heavy medium, pop / elastic high |
| Status | Sample-verified (`sample-hf-kit-demo` throughout: beat-type text settling with impact, button morph with MORPH, verdict capsule with settle, period dot with settle) |
| Reference implementation | `video-dlc/kit/hf/core.js` -> `HF.S`, `HF.springEase`, `HF.springTo`, `HF.track`, `HF.ctrack`, `HF.SPRING`, `HF.fromRemotion`; snippet `kit/hf/components/spring/spring.html` |
| Borrowed from | motion-graphics `skills/motion-broll/engine/motion.js` (`S`, `track`, presets, MIT); claude-motion `.claude/skills/motion-design/SKILL.md` §3 spring table (MIT); explainer-default `spring(t, w = 14, z = 0.82)` (MIT) |

## Composition

A spring is not an element on the screen; it is "how something arrives". It is used in three kinds of places:

- A weighty object arriving (card, panel, capsule, dot): GSAP tween with `ease: e.ease, duration: e.duration`.
- One value that changes target several times (a button width 260 -> 400 -> 300, a counter jumping notch by notch): `HF.track(v0, [[t, value, preset], ...])`, read inside the scene driver.
- Different springs on the leading and trailing edge (a stretching indicator bar): see liquid in `hf-state-morph`.

The focus rule is unchanged: one main motion at a time (`craft-playbook.md` section 2).

## Timeline

| Moment | What happens |
|---|---|
| M(landing) | The spring starts (step response 0 -> 1, initial velocity 0) |
| M(landing) + time to 90% | It already looks arrived: FAST 0.12 s, MORPH 0.21 s, settle 0.19 s, CAM 0.52 s |
| M(landing) + settling time | Within 0.1% of the final value, the `springEase` tween ends; only after this does it count as "settled", and the reading hold is counted from here |

M(name) = the time of this mark in `tools/marks.json` (seconds in the whole film); inside a sub-composition, subtract the host's `data-start`.

## Parameters

ω = angular frequency (larger is faster), ζ = damping ratio (1 = no overshoot). Converting Remotion parameters: ω = √(k/m), ζ = c / (2√(k·m)), `HF.fromRemotion(damping, stiffness, mass)`. Overshoot and settling time were computed millisecond by millisecond with `HF.S` (2026-11-01).

| Preset | ω / ζ | Overshoot | Settling time | Used for | Source |
|---|---|---|---|---|---|
| `FAST` | 27 / 0.86 | 0.5% | 0.32 s | Leading edge of an indicator bar, small hand-following parts | motion-broll |
| `MORPH` | 15 / 0.84 | 0.8% | 0.58 s | Shape morphing (width, height, corner radius) | motion-broll |
| `SLOW` | 12.5 / 0.9 | 0.2% | 0.67 s | Trailing edge of an indicator bar | motion-broll |
| `SOFT` | 10 / 0.95 | 0 | 0.76 s | Moves that should not be recognizable as springs | motion-broll |
| `CAM` | 7.5 / 1 | 0 | 1.23 s | Camera zoom | motion-broll |
| `demo` | 14 / 0.82 | 1.1% | 0.62 s | The default of explainer-default | explainer-default |
| `follow` | 6 / 1 | 0 | 1.54 s | Following camera (traveler) | explainer-engaging |
| `impact` | 18 / 0.65 | 6.8% | 0.58 s | Beat-locked text settling | explainer-high-energy (z ≈ 0.6-0.7) |
| `settle` | 13.2 / 0.66 | 6.3% | 0.78 s | General UI entrance | claude-motion 14 / 140 / 0.8 |
| `heavy` | 13.2 / 0.71 | 4.2% | 0.77 s | Large panels | claude-motion 15 / 140 / 0.8 |
| `rewind` | 20 / 0.83 | 0.9% | 0.43 s | Rewind | claude-motion 20 / 240 / 0.6 |
| `knob` | 15.9 / 0.50 | 16% | 0.80 s | A knob jumping one notch | claude-motion 12 / 190 / 0.75 |
| `callout` | 15.8 / 0.44 | 22% | 0.97 s | Callout capsule | claude-motion 11 / 200 / 0.8 |
| `pop` | 18.1 / 0.36 | 30% | 1.00 s | Badges, success dots | claude-motion 9 / 230 / 0.7 |
| `elastic` | 15.8 / 0.32 | 35% | 1.33 s | The hero moment, once per film | claude-motion 8 / 200 / 0.8 |

## Known pitfalls

1. **The overshoot ceiling conflicts with our rules.** `craft-playbook.md` section 2: bounce-back overshoot <= 10% of the change. claude-motion's knob, callout, pop and elastic are 16-35%. Suggestion: elements that carry text use only presets <= 10% (settle, heavy, impact, MORPH); pop and above only for small non-text elements (dots, badges), at most 2 per film, and record them in `docs/3.2`. The period dot in the sample film originally used pop and, in the frame at 4.0 s, was pressed onto a character of the text; it was changed to settle.
2. **The duration of `springEase` is the settling time**; do not shorten it yourself: after shortening, at p = 1 the value jumps from 0.97 to 1. For something faster, pick a preset with a larger ω.
3. **Overshoot on displacement-like properties goes out of range**: `filter: blur()` with a spring yields a negative blur, and `opacity` goes above 1. Use `HF.ease.out` for blur and opacity, and springs only for x, y, scale, width and height (this is how `beat-type` splits them).
4. **`HF.track` can only be read inside the scene driver** (`sc.add(t => …)`), not used as a GSAP tween; do not also give the same property to GSAP.
5. **With ζ >= 1, `springEase` is long** (CAM 1.23 s, follow 1.54 s); that is fine on a camera, but drags on text.

## Shot contract example

A spring itself does not go into the contract; a shot that uses a spring writes `within_s` against the settle time. A film without narration anchors on marks (`at_mark`); the check chain does not read marks yet (M2), so in G2 write that this item is checked by hand on the contact sheet.

```json
{
  "id": "S04",
  "lines": [],
  "owner": "motion-designer",
  "intent": "ui-action",
  "recipe": "hf-state-morph",
  "camera": {"move": "push", "s": [6.6, 7.6], "focus": [800, 230], "ease": "eIOC"},
  "energy": [2, 3],
  "must_show": [{"text": "Evaluating", "at_mark": "run", "within_s": 0.7, "min_px": 40}],
  "rubric": ["When the button widens, does the old text leave first and the new text arrive after, with the old and new text never overlapping?"]
}
```

## Implementation skeleton

```js
// In a sub-composition script: tl is this sub-composition's paused timeline, L(name) = M(name) - host data-start
var e = HF.springEase(HF.SPRING.heavy);                           // { ease, duration: 0.77 }
tl.fromTo("#panel", { scale: 0.92, opacity: 0 }, { scale: 1, duration: e.duration, ease: e.ease }, L("panel"));
tl.fromTo("#panel", { opacity: 0 }, { opacity: 1, duration: 0.3, ease: HF.ease.out }, L("panel"));   // opacity does not use a spring

// One value that changes target several times: put it in the scene driver
var sc = HF.scene(tl, DUR);
var W = HF.track(260, [[L("run"), 400], [L("done"), 300]], HF.SPRING.MORPH);
sc.add(function (t) { document.getElementById("pill").style.width = W(t).toFixed(2) + "px"; });
sc.done();
window.__timelines["s2"] = tl;
```
