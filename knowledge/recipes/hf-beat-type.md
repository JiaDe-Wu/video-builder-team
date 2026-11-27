---
title: "Recipe card · hf-beat-type: Beat-locked kinetic type (N beats per word, own treatment each, hard cut on the beat)"
date: 2026-11-01T20:30:00+08:00
lastmod: 2026-11-01T21:30:00+08:00
tags: [ai-dlc, reference]
status: draft
---

# hf-beat-type: Beat-locked kinetic type

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: `kit/hf/components/beat-type` (`HF.beatType`), following the kinetic triplet in motion-graphics explainer-high-energy; verified with the four opening words of `sample-hf-kit-demo` s1 |

| Property | Value |
|---|---|
| Name | hf-beat-type (beat-locked kinetic type) |
| One-liner | Three or four short words slam in one beat at a time: each word takes two beats and has its own background and treatment (light background with dark text / dark background + full-screen outline text / blue background + viewfinder brackets); words swap with a hard cut on the beat; the last word holds |
| Applicable intents | I01 hook, I20 beat event (primary); I11 posing a question (a run of questions); I02 stating the topic |
| Applicable worlds | brand-beat, launch-keynote, flat-infographic (primary); not for cinematic-story, realistic-drama (use `hf-mask-reveal` and bring lines in slowly, one line at a time); not for whiteboard-doodle |
| Applicable forms | Group D: launch-reveal, kinetic-manifesto, beat-montage (primary); can be borrowed for a run of questions in viewer-challenge |
| Engine | hyperframes (`kit/hf/components/beat-type`); similar HyperFrames component: `kinetic-type-swap`; similar cards on the canvas layer: `big-block-title`, `slam-title-period` |
| Duration | 2 beats per word (120 BPM = 1.0 s; handwritten text 3 beats); whole segment of 3-4 words 4-5 s; the closing word holds >=1 s before moving on |
| Energy | High |
| Status | Sample-verified (`sample-hf-kit-demo` s1: 0.5 "Agent is live", 1.5 "Good answers?", 2.5 "By gut feel?", 3.5 "Measure first") |
| Reference implementation | `video-dlc/kit/hf/components/beat-type/beat-type.js`; sample film `sample-hf-kit-demo/compositions/s1-hook.html` |
| Borrowed from | motion-graphics `skills/explainer-high-energy/SKILL.md` (MIT): "Kinetic triplet: three short words or phrases, two beats each … each with its own treatment and its own background, swapped hard on the beat"; "Each word enters with a fast blur/slide and lands with a slight overshoot"; "Everything lands on the grid … typography on 1/8 or 1/16 notes. Overshoot slightly (z ≈ 0.6–0.7)" |

## Composition

Each word gets a full-screen panel, in four treatments (all colors come from tokens):

| look | Background | Text | Extra |
|---|---|---|---|
| `plain` | Transparent (the background dot grid shows through) | `ink` | none |
| `invert` | `ink` | `surface` | Outline text of this word fills the whole screen (150 px, white 14% stroke), each row drifting slowly sideways |
| `accent` | `accent` | White | none |
| `bracket` | `blue` (`ink2` if there is none) | White | Four corner viewfinder brackets (96 px, 6 px thick, 300 px from the edge), popping in on the same beat as the text |

Type size 168 px (sample film), one line, centered. A phrase enters as one block; phrases with spaces are split into blocks by word ("Agent", "is live"). Mandarin text only: short Chinese phrases enter as one block.

## Timeline

Anchored on beats: B(bar, beat). 120 BPM, the first beat is at M(w1).

| Moment | What happens |
|---|---|
| B(1,1) = M(w1) | The first panel appears (hard cut); the text block slides in from 140 px to the right with 14 px of blur, is sharp within 0.22 s, and settles with the impact spring [18, 0.65] (6.8% overshoot) |
| Between blocks | A 1/16 note (120 BPM = 0.125 s) |
| B(1,3) | The first panel disappears and the second appears (same frame) |
| B(2,1), B(2,3) | The third and fourth words |
| Last word + hold | Holds; at the `out` time it fades out to the left with blur (0.25 s easeIn, each block 0.03 s later than the one before): the old text leaves first, then the next scene's content comes in |

The beat positions are written into `tools/marks.json` as marks (w1-w4 in the sample film); the composer places the drum hits against them.

## Parameters

| Parameter | Default | Feel when adjusting |
|---|---|---|
| `bpm` | 120 | explainer-high-energy defaults to 128; our worlds use 110 for flat-infographic and 120 for brand-beat |
| `words[i].beats` | 2 | 2 beats = 1.0 s at 120 bpm, enough for one very short word (up to about 7 characters); give 3 beats for a longer word and 4 beats for two or three words |
| `words[i].look` | plain | Do not use the same look for two neighboring words; at most 3 colors across the film (black and white not counted) |
| `words[i].out` | none | Time at which the held word leaves |
| `split` | word | `char` is only for slamming a brand name in letter by letter ("letters revealed by masks on consecutive 1/16 beats") |
| `step` | 60 / bpm / 4 | 1/8 notes are looser; write 0 to bring a whole word in at once |
| `dx` / `blur` | 140 / 14 | dx > 200 and the text flies too far; blur > 20 and the first two frames smear into one blur |
| `spring` | impact [18, 0.65] | z 0.6 gives 9.5% overshoot (our upper limit); 0.7 gives 4.6% |

## Known pitfalls

1. **Do not wrap the text block in a clipping box.** The text slides in sideways, and a `.hf-mask` wrapper would cut it in half (in the first round of the sample film, only half of the third word was left); the component uses the non-clipping `.hf-bt-unit`.
2. **A full-screen background color is a hard cut, one color per word.** This is the rhythm of this segment and does not count as a transition type; it does count in the energy-curve discussion of "full-frame impacts <=3": the three-color run counts once.
3. **A word that is too long cannot be read.** Two beats is 1.0 s; by the "1 second + words / 3" rule in `craft-playbook.md` 7.3, one word needs 1.3 s, so 2 beats (1.0 s) is slightly under it and is acceptable only for a very short word; a longer word needs 3 beats and a two- or three-word phrase 4 beats at 120 bpm. In English, keep each word panel to about 4 words or 25 characters at most. Mandarin text only: by the "1 second + characters / 5" rule the six-character phrase in the original sample film just fits.
4. **The outline-pattern text is also in the DOM**, so the HyperFrames layout check reports overlaps (info level). It is decoration: do not put it in `must_show`, and mark it as texture once the DOM probe is in place.
5. **A UI after the closing word**: the held word must leave first (`out`), and only then fade the UI in. In the sample film the text leaves at 4.4 s and the UI enters at 4.75 s; in between only the period dot is flying.

## Shot contract example

```json
{
  "id": "S01",
  "lines": [],
  "owner": "motion-designer",
  "intent": "hook",
  "recipe": "hf-beat-type",
  "fallback_recipes": ["big-block-title"],
  "camera": {"move": "static"},
  "transition_out": "beat-cut",
  "energy": [3, 5],
  "must_show": [
    {"text": "Good answers?", "at_mark": "w2", "within_s": 0.3, "min_px": 140},
    {"text": "Measure first", "at_mark": "w4", "within_s": 0.4, "min_px": 140}
  ],
  "max_focus": 1,
  "rubric": ["Does every word land on the beat?", "With the sound off, do the four words read as one sentence?"]
}
```

## Implementation skeleton

```js
var k = HF.beatType(tl, document.getElementById("kin"), {
  bpm: 120, at: L("w1"),
  words: [
    { text: "Agent is live", beats: 2, look: "plain" },
    { text: "Good answers?", beats: 2, look: "invert" },
    { text: "By gut feel?", beats: 2, look: "bracket" },
    { text: "Measure first", beats: 4, look: "plain", cls: "w4", out: L("w4-out") },
  ],
});
HF.boil(sc, k.panels[2].querySelector(".hf-bt-word"), { amount: 1 });   // "By gut feel?" jitters (hf-grain-boil)
// k.beats = the landing time of each word; k.words[i] = the text block of word i (use it when you need to tween it separately)
```
