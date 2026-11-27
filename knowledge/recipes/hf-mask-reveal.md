---
title: "Recipe card · hf-mask-reveal: Mask reveal of text (by line / word / character)"
date: 2026-11-01T20:30:00+08:00
lastmod: 2026-11-01T21:30:00+08:00
tags: [ai-dlc, reference]
status: draft
---

# hf-mask-reveal: Mask reveal of text

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: `kit/hf/components/mask-reveal`, numbers taken from claude-motion `Mask`; verified with the end card of `sample-hf-kit-demo` |

| Property | Value |
|---|---|
| Name | hf-mask-reveal (mask reveal of text) |
| One-liner | Text slides up from below an invisible clipping line while tilting from 5° back to upright, one word after another; on exit it keeps sliding upward and away |
| Applicable intents | I02 stating the topic, I14 golden line, I15 end card (primary); I16 chapter card |
| Applicable worlds | All. flat-infographic, brand-beat, launch-keynote: by word or by character; cinematic-story, realistic-drama: by line, `tilt` 0-2°, `dur` 1.0; not for whiteboard-doodle (use `doodle-draw-on` for handwritten text) |
| Applicable forms | universal (mainly for titles in Group D launch-reveal and kinetic-manifesto, and in Group B) |
| Engine | hyperframes (`kit/hf/components/mask-reveal`); similar HyperFrames component: `per-word-rise` |
| Duration | Entrance: first word 0.8 s + 0.09 s for each additional word (0.04 s per character); exit 0.45 s; hold >=1 s after settling, golden line 3-6 s |
| Energy | Medium |
| Status | Sample-verified (`sample-hf-kit-demo` s4: kicker by word, two-line title by character) |
| Reference implementation | `video-dlc/kit/hf/components/mask-reveal/mask-reveal.js` -> `HF.maskReveal`; `core.js` -> `HF.split`; sample film `sample-hf-kit-demo/compositions/s4-end.html` |
| Borrowed from | claude-motion `src/components/primitives.tsx` `Mask`, the two-line title of the first act in `src/EffortVideo.tsx` (MIT); nothing from video-shotcraft |

## Composition

- One or two lines of large text, centered or left-aligned, with no other text below (one focus). Sample film s4: kicker 40 px (y 300), first line 104 px (y 400), second line 150 px (y 552), caption 30 px (y 860).
- Each word (or character) has a clipping box `.hf-mask` around it (`overflow: hidden`, with margins of 0.06 / 0.06 / 0.16 em on the four sides, offset with negative outer margins so the layout does not change); the text slides up from 118% below the box.
- The pivot is at the bottom left of the text, starting at a 5° tilt, so it appears to "flip" up from below.
- At most one emphasized word per line (`<span class="hf-ac">`, accent color); when splitting by character, it counts as one cell as a whole.

## Timeline

| Moment | What happens |
|---|---|
| M(title) | The first word of the first line starts sliding up |
| M(title) + i × 0.09 | The i-th word starts (0.04 per character) |
| M(title) + 0.5 | The second line starts (`lineStep`; in claude-motion the gap between two lines is 0.5 s) |
| Last word's start + 0.48 | Basically in place (easeOut is already at 98% at 0.6 × dur); reading hold is counted from here, and the function returns `settled` |
| M(exit) | Slides out upward: each line 0.05 s later, each word 0.03 s later, 0.45 s easeIn |

Old text leaves first, new text comes after: when text in the same position is replaced, bring the new text in only after the exit has ended (the return value `end`).

## Parameters

| Parameter | Default | Feel when adjusting |
|---|---|---|
| `mode` | `word` | English splits on spaces, or on "\|" where you want a different split (`Measure\|it first`); `char` suits short titles of 2-6 words; Mandarin text only: Chinese has no spaces, so separate words with "\|": `先\|量出来`; `line` makes each child element one line |
| `stagger` | 0.09 (word) / 0.04 (character) | < 0.03 looks like the whole line comes in at once; > 0.12 and the reader waits |
| `dur` | 0.8 | 0.6 looks rushed; 1.0 and above suits cinematic narrative |
| `ease` | `HF.ease.out` = cubic-bezier(0.16, 1, 0.3, 1) | Do not change it to linear; for the exit use `HF.ease.in` = (0.6, 0, 0.9, 0.35) |
| `tilt` | 5° | 0 = a pure upward slide; > 8° exceeds our rotation limit (`craft-playbook.md` section 2) |
| `travel` | 118% | Below 105%, the descenders of the text show in the first frame |
| `lineStep` | 0.5 | Between two lines; change to 0.35 for three lines or more |
| `outDur` | 0.45 | The exit is about half of the entrance (claude-motion: 0.35-0.55 vs 0.7-1.25) |

## Known pitfalls

1. **It cannot slide sideways inside a clipping box.** This component only reveals vertically; if the text has to slide in from the side (`beat-type`), do not wrap it in a clipping box, otherwise half of the text is cut off (that is what happened in the first round of the sample film, where only half a word was left).
2. **The layout check counts text hidden inside the clipping box as visible.** HyperFrames `check` reports `content_overlap` (a warning, not an error) during a crossfade; the sample film has 6 of them at 20.36-20.48 s. The text really is outside the box and cannot be seen on screen.
3. **Punctuation must not become a cell of its own.** When splitting by character, a lone "," sliding up looks superfluous: split by word instead and keep the punctuation attached to the word ("it first." is one cell). Mandarin text only: when splitting Chinese by character, put the punctuation (such as "，") in the same `<span>` as the previous character.
4. **After splitting by character the DOM holds a string of single characters**, so a `must_show` that looks for the whole sentence cannot match (the same problem as `K.runs`). Write the most important segment in the contract, or wait for the DOM probe to read text by parent element (M2).
5. **Compute the font size in rendered pixels**: inside the camera world it scales with the camera, so text height = font size × zoom.

## Shot contract example

```json
{
  "id": "S08",
  "lines": [],
  "owner": "motion-designer",
  "intent": "cta",
  "recipe": "hf-mask-reveal",
  "fallback_recipes": ["big-block-title"],
  "camera": {"move": "static"},
  "transition_out": "hard-cut",
  "energy": [2, 3],
  "must_show": [
    {"text": "Measure first", "at_mark": "title2", "within_s": 1.0, "min_px": 120},
    {"text": "Sample UI; numbers are examples", "at_mark": "footnote", "within_s": 0.6, "min_px": 26}
  ],
  "hold_after_s": 3.0,
  "max_focus": 2,
  "rubric": ["Is the text read out word by word, rather than smearing in all at once?", "Does the last frame hold long enough to finish reading?"]
}
```

The check chain does not read `at_mark` yet (M2); in G2, write that these two entries are checked by hand on the contact sheet.

## Implementation skeleton

```html
<div class="hf-row" id="t-kick" style="top: 300px; font-size: 40px; font-weight: 700; color: var(--hf-ink2);">Bedrock AgentCore · Evaluation</div>
<div class="hf-row" id="t-l1" style="top: 400px; font-size: 104px; font-weight: 900;">Are the agent's answers good?</div>
<div class="hf-row" id="t-l2" style="top: 552px; font-size: 150px; font-weight: 900;"><span id="t-hl">Measure first</span></div>
<script>
  (function () {
    var T0 = 20.1, L = function (n) { return M(n) - T0; }, DUR = 6.0;
    var tl = gsap.timeline({ paused: true });
    HF.maskReveal(tl, "#t-kick", { mode: "word", at: L("end-in") + 0.12 });
    HF.maskReveal(tl, "#t-l1", { mode: "char", at: L("title"), stagger: 0.035 });
    var r = HF.maskReveal(tl, "#t-hl", { mode: "char", at: L("title2"), stagger: 0.06, dur: 0.9 });
    // Add the emphasis (highlight-sweep) only after r.settled: read the text first, then see the key point
    tl.set({}, {}, DUR);
    window.__timelines["s4"] = tl;
  })();
</script>
```
