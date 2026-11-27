---
title: "Recipe card · hf-highlight-sweep: Highlight sweep behind a key word"
date: 2026-11-01T20:30:00+08:00
lastmod: 2026-11-01T21:30:00+08:00
tags: [ai-dlc, reference]
status: draft
---

# hf-highlight-sweep: Highlight sweep behind a key word

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: `kit/hf/components/highlight-sweep` (`HF.highlight`); verified with "Measure first" in `sample-hf-kit-demo` s4 |

| Property | Value |
|---|---|
| Name | hf-highlight-sweep (highlight sweep behind a key word) |
| One-liner | After a sentence has settled, a block of pale accent color sweeps from left to right behind its most important word, as if someone had drawn over it with a highlighter |
| Applicable intents | I14 golden line, I02 stating the topic (primary); I15 end card |
| Applicable worlds | flat-infographic, brand-beat, launch-keynote (primary); for cinematic-story, change the text color from grey to white and add no background block; whiteboard-doodle uses the marker style (`mode: "marker"`) |
| Applicable forms | Groups B and C; the end cards of launch-reveal and kinetic-manifesto |
| Engine | hyperframes (`kit/hf/components/highlight-sweep`); similar HyperFrames component: `marker-highlight` (used in vdlc-hf-flat) |
| Duration | Sweep 0.5 s; sweep 0.3-0.5 s after the text settles; then hold until the end of the shot |
| Energy | Low to medium |
| Status | Sample-verified (`sample-hf-kit-demo` s4 at 21.8 s) |
| Reference implementation | `video-dlc/kit/hf/components/highlight-sweep/highlight-sweep.js`; sample film `sample-hf-kit-demo/compositions/s4-end.html` |
| Borrowed from | motion-graphics `skills/explainer-default/SKILL.md` "one key word or short phrase gets a highlight: a soft brand-colour box sweeping left to right behind it", "highlight box = accent at 15–20% opacity" (MIT) |

## Composition

- Highlight only one word or one short phrase in a sentence ("Measure first"); the rest of the text does not move.
- Block: accent color at 18% opacity, 0.12 em wider than the text on each side, 0.08 em above and 0.02 em below, corner radius 0.12 em; the marker style covers only the lower 42%.
- The block sits behind the text: the component inserts it as the first child element and sets the text to relative, so the text is painted above it by DOM order (no negative z-index).

## Timeline

| Moment | What happens |
|---|---|
| The sentence's text has settled (`settled` returned by `hf-mask-reveal`) | none |
| + 0.3 | The block goes from the left, scaleX 0 -> 1, 0.5 s easeOut |
| After that | Holds; to take it away, withdraw it from left to right, 0.3 s easeIn |

## Parameters

| Parameter | Default | Feel when adjusting |
|---|---|---|
| `at` | none | 0.3-0.5 s after the text settles; sweeping together with the text steals the "reading" |
| `dur` | 0.5 | 0.3 looks like a flash; 0.8 drags |
| `alpha` | 0.18 | 15-20% (explainer-default); on a light background, > 0.25 lowers the text contrast |
| `mode` | `box` | `marker` covers only the lower half |
| `color` | accent color | The accent color is for the focus only (an Art Director rule); use it only when this word is the focus |
| `out` | none | Time at which the block is withdrawn |

## Known pitfalls

1. **A negative z-index triggers a lint warning** (`negative_z_index`): the first version of the block used `z-index: -1`; it now relies on DOM order.
2. **When used with mask reveal**: first `HF.maskReveal` to split the text, then `HF.highlight` (in the opposite order, the block gets split up along with the characters).
3. The block height is computed in em; for fonts with a large line height (serif), reduce `top`, otherwise the block sits too low.

## Shot contract example

```json
{
  "id": "S08",
  "lines": [],
  "owner": "motion-designer",
  "intent": "quote",
  "recipe": "hf-highlight-sweep",
  "camera": {"move": "static"},
  "energy": [2, 3],
  "must_show": [{"text": "Measure first", "at_mark": "highlight", "within_s": 0.6, "min_px": 120}],
  "hold_after_s": 3.0,
  "rubric": ["Is the highlight on one word only?", "Is the text already readable when the sweep passes over it?"]
}
```

## Implementation skeleton

```js
var r = HF.maskReveal(tl, $("t-hl"), { mode: "char", at: L("title2"), stagger: 0.06, dur: 0.9 });
HF.highlight(tl, $("t-hl"), { at: L("highlight"), dur: 0.5, alpha: 0.18 });   // L("highlight") ≥ r.settled + 0.3
```
