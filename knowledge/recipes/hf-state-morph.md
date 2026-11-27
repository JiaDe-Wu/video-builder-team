---
title: "Recipe card · hf-state-morph: One shape, no cuts (container changes first, text arrives after) + liquid indicator"
date: 2026-11-01T20:30:00+08:00
lastmod: 2026-11-01T21:30:00+08:00
tags: [ai-dlc, reference]
status: draft
---

# hf-state-morph: One shape, no cuts

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: `kit/hf/components/state-morph` (`HF.morph`, `HF.liquid`), numbers taken from motion-broll; verified in `sample-hf-kit-demo` s2 with a three-state button; liquid only tested with snapshots |

| Property | Value |
|---|---|
| Name | hf-state-morph (one shape, no cuts) |
| One-liner | A button (or card, or capsule) changes from one state to the next: width, height, corner radius and fill color change on a spring; the old text leaves first, blurring out, and once the container is moving the new text blurs in; when a tab indicator moves, its leading edge is fast and its trailing edge is slow, so it stretches |
| Applicable intents | I17 UI action (primary); I08 time and progress (a button turns into a progress readout); I19 reveal (a capsule turns into a card) |
| Applicable worlds | flat-infographic, launch-keynote, brand-beat (primary); in the other worlds only inside a picture-in-picture screen |
| Applicable forms | Group C: ui-walkthrough, screen-story (primary); can be borrowed for the product segment of launch-reveal |
| Engine | hyperframes (`kit/hf/components/state-morph`); similar HyperFrames component: `tabs-slide-indicator` (used in vdlc-hf-flat) |
| Duration | Each morph settles in 0.58 s (MORPH); new text starts 0.07 s later and is in by 0.26 s; old text is gone in 0.12 s; each state that must be read holds >= 2.5 s |
| Energy | Medium |
| Status | Sample-verified (`sample-hf-kit-demo` s2: Start evaluation -> Evaluating n/50 -> Done ✓); `HF.liquid` not yet implemented in a film (2026-11-01: the stretch effect was tested with snapshots, never used in a film) |
| Reference implementation | `video-dlc/kit/hf/components/state-morph/state-morph.js`; `core.js` -> `HF.vis`, `HF.applyVis`, `HF.track`, `HF.ctrack`; sample film `sample-hf-kit-demo/compositions/s2-console.html` |
| Borrowed from | motion-graphics `skills/motion-broll/engine/motion.js` `M.scene`, `M.vis`; `reference/engine-api.md` "Liquid indicator: two M.tracks for left/right edges; the edge moving forward uses M.FAST, the trailing one M.SLOW"; `SKILL.md` "Text swapping inside a morphing container needs its own enter and exit timing (M.vis din/lin/lout), or the old and new text overlap" (MIT) |

## Composition

- The shape `.hf-morph`: absolutely positioned, sized around the center (cx, cy); it holds no text itself.
- The content of each state is one layer `.hf-morph-layer[data-state]` (width and height 0, anchored at the shape's center / midpoint of the top edge / midpoint of the left edge); the `.hf-c` inside centers itself, so the text does not reflow when the shape gets wider.
- The fill changes per state (sample: ink -> blue -> green); use token colors only; green = `ok`; do not use the accent color for "done".
- The indicator `HF.liquid`: a capsule sliding under a few tabs; moving right, the right edge uses FAST and the left edge uses SLOW; moving left, the other way round.

## Timeline

| Moment | What happens |
|---|---|
| M(click) | The cursor presses (`hf-cursor-click`) |
| M(morph) | The shape starts to change (width 300 -> 420, fill ink -> blue, MORPH spring); the old text starts to leave (0.12 s, blur 0 -> 9.6 px, scale to 0.97) |
| M(morph) + 0.07 | The new text starts to come in (0.26 s, blur 12 -> 0 px, scale 0.94 -> 1) |
| M(morph) + 0.33 | The new text is in place; the container is still in the last 2-3% of its settling |
| M(morph) + 0.58 | The container is stable |
| Next M(morph) | Same; at least 2.5 s between states (so they can be read) |

## Parameters

| Parameter | Default | Feel when adjusting |
|---|---|---|
| `states` | — | `{ name: { w, h, r, bg } }`; r is automatically limited to h/2 and w/2 |
| `seq` | — | `[[t, name], ...]`, one mark per change |
| `spring` | MORPH [15, 0.84] | For card -> full screen use CAM [7.5, 1]; a small capsule can use FAST |
| `vis.din` / `lin` / `lout` / `blur` | 0.07 / 0.26 / 0.12 / 12 | If din is too small (< 0.04) old and new text overlap; if lout > 0.2 the old text drags |
| `intro` | null | When given a time, the shape pops from 0.55 to 1 ([13, 0.78]) with a 0.12 s fade-in |
| `presses` | [] | Squashes 3.5% when clicked; use either this or the cursor's `taps.el`, not both |
| `anchor` | `c` | `t`: the content hangs from the top edge, so the text follows the top edge when the shape grows downward |
| liquid `lead` / `trail` | FAST [27, 0.86] / SLOW [12.5, 0.9] | If the two are equal there is no stretch; the bigger the difference, the longer the stretch |

## Known pitfalls

1. **Do not leave a gap between two states.** The new text coming in 0.07 s late is intentional; but the old text is gone after 0.12 s and the new text is only in place at 0.33 s, so for 0.2 s both texts are half transparent and faint. Do not raise `din` above 0.3, or it looks like a flash.
2. **The shape itself carries a `transform`** (entrance scale, press); do not tween that transform with GSAP as well. To move the whole shape, wrap it in a shell and move the shell.
3. **Put counters inside the state**: the number in "Evaluating n/50" and the "/50" must sit in the same `inline-flex` (in the first pass of the sample the `gap: 0.4em` of `.hf-c` separated the "/50").
4. **The text of all three states is in the DOM**, only with different opacity; the `must_show` sampling point must fall inside that state's hold, not inside the 0.33 s hand-over.
5. **liquid has never been used in a film**: it was snapshot-tested once to the right and once to the left, and the stretch looks right; when you use it, say so in `docs/3.2-shot-production.md`.

## Shot contract example

```json
{
  "id": "S04",
  "lines": [],
  "owner": "motion-designer",
  "intent": "ui-action",
  "recipe": "hf-state-morph",
  "fallback_recipes": ["fx-15-lift"],
  "camera": {"move": "pull", "s": [8.4, 9.4], "focus": [750, 500], "ease": "eIOC"},
  "transition_out": "grow-from",
  "energy": [2, 3],
  "must_show": [
    {"text": "Evaluating", "at_mark": "run", "within_s": 0.6, "min_px": 40},
    {"text": "Done ✓", "at_mark": "done", "within_s": 0.6, "min_px": 40}
  ],
  "rubric": ["When the button morphs, does the new text overlap the old text?", "Is each state held long enough to be read?"]
}
```

## Implementation skeleton

```html
<div class="hf-morph" id="pill" style="color:#fff; font-size:36px; font-weight:700;">
  <div class="hf-morph-layer" data-state="idle"><div class="hf-c">Start evaluation</div></div>
  <div class="hf-morph-layer" data-state="run"><div class="hf-c">Evaluating <span class="cnt"><span id="count"></span>/50</span></div></div>
  <div class="hf-morph-layer" data-state="done"><div class="hf-c">Done ✓</div></div>
</div>
<div id="tab-ind" style="background: var(--hf-ink);"></div>
<script>
  (function () {
    var T0 = 4.6, L = function (n) { return M(n) - T0; }, DUR = 8.1;
    var tl = gsap.timeline({ paused: true }), sc = HF.scene(tl, DUR);
    HF.morph(sc, document.getElementById("pill"), {
      cx: 1250, cy: 208,
      states: {
        idle: { w: 300, h: 104, r: 52, bg: HF.col("ink", "#37424B") },
        run: { w: 420, h: 104, r: 52, bg: HF.col("blue", "#3778C7") },
        done: { w: 300, h: 104, r: 52, bg: HF.col("ok", "#2E9E6B") },
      },
      start: "idle", seq: [[L("run"), "run"], [L("done"), "done"]],
    });
    HF.rollNumber(sc, document.getElementById("count"), { from: 0, to: 50, at: L("run") + 0.3, dur: 2.0, ease: HF.ease.inOut, blur: 3 });
    HF.liquid(sc, document.getElementById("tab-ind"), { keys: [[0, 100, 300], [L("tab"), 320, 520]], y: 120, h: 56 });
    sc.done();
    window.__timelines["s2"] = tl;
  })();
</script>
```
