---
title: "Recipe card · hf-roll-number: Odometer-style rolling number + two-value flip"
date: 2026-11-01T20:30:00+08:00
lastmod: 2026-11-01T21:30:00+08:00
tags: [ai-dlc, reference]
status: draft
---

# hf-roll-number: Odometer-style rolling number

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: `kit/hf/components/roll-number` (`HF.rollNumber`, `HF.rollSwap`); verified with the counter in `sample-hf-kit-demo` s2 and the score and "Off -> On" in s3 |

| Property | Value |
|---|---|
| Name | hf-roll-number (odometer-style rolling number) |
| One-liner | Each digit of the number is a vertical strip of 0-9; when a lower digit rolls past 9 it carries into the higher one; blurred by speed while rolling fast, sharp at the moment it settles |
| Applicable intents | I07 number reveal (primary); counting in I17 UI action; in I04 contrast, the two numbers (before and after) each roll once |
| Applicable worlds | All. Text color follows the world (same as `fx-11-digit-roll`): flat-infographic and brand-beat use a heavy black sans; launch-keynote uses white or champagne gold; cinematic-story and realistic-drama use a serif font with `blur` set to 0 |
| Applicable forms | universal (mainly for data-story and before-after) |
| Engine | hyperframes (`kit/hf/components/roll-number`); the canvas-layer counterpart card is `fx-11-digit-roll`; similar HyperFrames component: `number-wheel` (used in vdlc-hf-flat) |
| Duration | Tween mode 1.0-1.2 s; spring mode from 0.15 s per step; hold >=1.5 s after settling |
| Energy | Medium (the heaviest number in the film can be High) |
| Status | Sample-verified (`sample-hf-kit-demo` s2 "Evaluating n/50", s3 "86 / 100", the s3 "Off -> On" flip) |
| Reference implementation | `video-dlc/kit/hf/components/roll-number/roll-number.js`; sample film `sample-hf-kit-demo/compositions/s3-course.html` (score), `s2-console.html` (counter) |
| Borrowed from | claude-motion `src/scenes/Sanitizer.tsx` (the vertical-strip counter 1/5 -> 5/5, one spring 9 / 230 / 0.7 per +1), `src/components/primitives.tsx` `Roll` (MIT); motion-graphics explainer-high-energy "digits blurring while they spin", explainer-default counter `lerp(a, b, ease(seg(t, …)))` (MIT) |

## Composition

- The number sits on a card or in the middle of the frame, with a font size >= 0.8 × the world's `type.hero` (sample film s3: 190 px ink color, card 820 × 400).
- The unit or denominator goes to the right, one size smaller (sample film "/ 100" at 64 px), baseline-aligned.
- A label line above says what this is and states its basis ("Score (sample number)"); this line is required (Final Reviewer H2).
- Each digit gets its own clipping window, 1.08 em high; the number of digits is fixed (by the final value); a leading-zero digit is transparent but keeps its space, so the whole string does not shift sideways.

## Timeline

| Moment | What happens |
|---|---|
| M(landing) | The protagonist lands on the card / the narration reaches it / the button is pressed |
| M(roll) | The roll starts (tween mode: `at`) |
| M(roll) + dur | Reaches the final value; easeOut is already very close at 0.6 × dur, and the last few numbers stop one notch at a time |
| After that, >=1.5 s | The number is still (R1); no breathing, no drift |

Spring mode (the Sanitizer approach): `steps: [[t1, 2], [t2, 3], ...]`, one spring per step; it suits a small counter that jumps notch by notch (1/5 -> 5/5).

## Parameters

| Parameter | Default | Feel when adjusting |
|---|---|---|
| `from` / `to` | 0 / required | For "rising from A to B" write the old value |
| `at` / `dur` / `ease` | 0 / 1.2 / `HF.ease.out` | dur < 0.8 and the roll cannot be seen; for counters (a 0 -> 50 progress count) use `HF.ease.inOut` |
| `steps` + `spring` | none / `HF.SPRING.pop` | When the number has to be read, use `HF.SPRING.heavy` (4% overshoot); with 30% overshoot, pop rolls past the target and back |
| `decimals` | 0 | 0-1 for percentages |
| `digits` | number of digits of the final value | Write 3 when counting to 50 but the layout must leave room for three digits |
| `blur` | 6 (px, upper limit) | Blur starts only above 4 notches per second, and the faster it goes the blurrier it gets; 0 = off |
| `cell` | 1.08 em | Use 1.15 for fonts with large ascenders (serif) |

## Known pitfalls

1. **Hide the cells outside the window.** Each digit's strip has 11 cells (0-9 plus another 0); although the cells outside the window are clipped, the HyperFrames layout check still treats them as text overlapping the text below (the first round of the sample film reported 6 errors). The component now sets `visibility: hidden` on cells outside the window; the threshold is |cell − current position| < 0.995 (with < 1, a 1e-9 error lets the next cell show).
2. **While rolling you see the top and bottom halves of two digits** (the bottom of a "5" showing above a "6"); that is how an odometer looks, and it is gone once settled. It can be seen in the frame at 18.3 s of the sample film.
3. **Accent-colored digits lack contrast.** The flat-infographic accent #FC5835 has only 2.7:1 on a white card, and the HyperFrames contrast check warns (large text needs 3:1). The sample film changed the number to ink color and kept the accent color for the protagonist dot that lands on the card.
4. **No thousands separator.** For `1,280` use `fx-11-digit-roll` or place a static comma between two digits yourself.
5. **The DOM holds one cell per digit**, so a `must_show` of "86" finds no continuous text (the M2 DOM probe has to read by parent element); for now it is checked by hand on the contact sheet.

## Shot contract example

```json
{
  "id": "S07",
  "lines": [],
  "owner": "motion-designer",
  "intent": "number",
  "recipe": "hf-roll-number",
  "fallback_recipes": ["fx-11-digit-roll"],
  "camera": {"move": "static"},
  "energy": [3, 4],
  "must_show": [
    {"text": "Score (sample number)", "at_mark": "roll", "within_s": 0.3, "min_px": 40},
    {"text": "LLM judge · 50 Q&A pairs", "at_mark": "roll-done", "within_s": 0.3, "min_px": 32}
  ],
  "hold_after_s": 1.0,
  "max_focus": 1,
  "rubric": ["Before the number settles, does anything else pull the eye away?", "Is the basis line there, and is it readable?"]
}
```

## Implementation skeleton

```html
<div class="panel">
  <div class="ph">Score (sample number)</div>
  <div class="num"><span id="score"></span></div><div class="of">/ 100</div>
  <div class="pl">LLM judge · 50 Q&A pairs</div>
  <div class="state"><span class="hf-swap" id="sw"><span class="hf-swap-a">Off</span><span class="hf-swap-b">On</span></span></div>
</div>
<script>
  (function () {
    var T0 = 12.2, L = function (n) { return M(n) - T0; }, DUR = 8.4;
    var tl = gsap.timeline({ paused: true });
    var sc = HF.scene(tl, DUR);
    HF.rollNumber(sc, document.getElementById("score"), { from: 0, to: 86, at: L("roll"), dur: L("roll-done") - L("roll") });
    HF.rollSwap(tl, document.getElementById("sw"), L("toggle-on") - 0.05, { dur: 0.3 });
    sc.done();
    window.__timelines["s3"] = tl;
  })();
</script>
```
