---
title: "Recipe card · hf-type-caret: Typed text with a caret"
date: 2026-11-01T20:30:00+08:00
lastmod: 2026-11-01T21:30:00+08:00
tags: [ai-dlc, reference]
status: draft
---

# hf-type-caret: Typed text with a caret

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: `kit/hf/components/type-caret` (`HF.typeOn`); verified in `sample-hf-kit-demo` s2 with an input box |

| Property | Value |
|---|---|
| Name | hf-type-caret (typed text with a caret) |
| One-liner | Text is typed into an input box one character at a time; while typing the caret stays on and follows the last character, and once typing stops it blinks on and off |
| Applicable intents | I17 UI action (typing); I11 posing a question (the question is typed out); I02 topic setting |
| Applicable worlds | All except whiteboard-doodle (the whiteboard writes handwriting stroke by stroke) |
| Applicable forms | Group C: screen-story, ui-walkthrough (primary); kinetic-manifesto can borrow it |
| Engine | hyperframes (`kit/hf/components/type-caret`); the matching canvas-layer card is `fx-08-typewriter`; similar HyperFrames block: `code-typing` |
| Duration | 25 characters/s (explainer-default); 15 characters take 0.6 s; after typing hold >= 0.5 s before the result appears |
| Energy | Low to Medium |
| Status | Sample-verified (`sample-hf-kit-demo` s2 5.5 s "Return policy Q&A, 50 items (sample)") |
| Reference implementation | `video-dlc/kit/hf/components/type-caret/type-caret.js`; sample film `sample-hf-kit-demo/compositions/s2-console.html` |
| Borrowed from | motion-graphics `skills/explainer-default/SKILL.md` "typing at about 25 characters per second", "the visible string is full.slice(0, n(t)) with a caret blinking from t"; claude-motion motion-design §4 "Typing ≈ 0.035 s per character, caret blinks at ~2.4 Hz when idle", `src/EffortVideo.tsx` `caretOn = typing || floor(t × 2.4) % 2 === 0`, `PromptBar` caret 13 × 30 (MIT) |

## Composition

- One line of text in an input box (or terminal, or chat box), left-aligned, inside a fixed-width box; the box does not widen while typing.
- The caret: an accent-color vertical bar, 0.42 em wide, 1 em high, corner radius 2, right after the last character (claude-motion's PromptBar uses 13 × 30 px).
- The full text is written in the HTML (the font subset is built from it); the component reads it at startup and cuts it by time.

## Timeline

| Moment | What happens |
|---|---|
| M(type) − 0.4 | The caret appears and starts to blink (on/off flip every 1/2.4 s) |
| M(type) | Typing starts, the caret stays on |
| M(type) + character count ÷ cps | Typing is done; the caret goes back to blinking |
| Done + 0.5 | Then the result appears (or the camera moves again) |
| When the caret disappears | Usually the moment the camera leaves the input box (M(glide) in the sample) |

## Parameters

| Parameter | Default | Feel when adjusting |
|---|---|---|
| `cps` | 25 | Human typing speed; claude-motion uses 0.035 s/character ≈ 28.6; for viewers who should read along, 20 or lower |
| `blink` | 2.4 | Flips per second (0.42 s on, 0.42 s off); > 3 looks nervous |
| `caretFrom` / `caretTo` | at − 0.4 / never disappears | If the caret appears too early it crowds whatever flew in from the previous scene (first version of the sample) |
| `x0` / `x1` | 0 / 0 | World x where the text starts and ends, for the camera to follow (for English, measure the text width with the font; Mandarin text only: full-width Chinese characters are as wide as the font size, so this can be computed directly) |

## Known pitfalls

1. **The caret crowds what was handed over from the previous scene**: in the first version of the sample the caret appeared as soon as the UI faded in, and at 5.0 s it sat right against the dot flying into the status slot ("●▌"); changed so it appears only 0.4 s before typing.
2. **Computing the caret position by proportion is only exact for equal-width glyphs.** English text uses proportional glyphs, so `caretX` is off by a few pixels (a monospace face is exact). Mandarin text only: Chinese characters and full-width punctuation are exact. The camera follow is not affected; do not use it to align other elements.
3. **The text in the DOM grows bit by bit**: the `must_show` sampling point must be after typing is done (`within_s`, counted from M(type), must be greater than character count ÷ cps).
4. **Do not use a CSS animation for the blink** (`css_transition_used`; infinite loops are caught by lint); the blink is computed from time.

## Shot contract example

```json
{
  "id": "S03",
  "lines": [],
  "owner": "motion-designer",
  "intent": "ui-action",
  "recipe": "hf-type-caret",
  "fallback_recipes": ["fx-08-typewriter"],
  "camera": {"move": "push", "s": [5.5, 6.1], "focus": [786, 208], "ease": "eIOC"},
  "energy": [2, 2],
  "must_show": [{"text": "Return policy Q&A, 50 items (sample)", "at_mark": "type", "within_s": 1.0, "min_px": 60}],
  "rubric": ["Does the typing speed feel like a real person?", "Is there a pause after typing before the shot moves on?"]
}
```

## Implementation skeleton

```html
<div class="input"><span id="q">Return policy Q&A, 50 items (sample)</span><span class="hf-caret" id="caret"></span></div>
<script>
  var ty = HF.typeOn(sc, document.getElementById("q"), {
    at: L("type"), cps: 25, caret: document.getElementById("caret"),
    caretFrom: L("type") - 0.4, caretTo: L("glide"), x0: 132, x1: 666,
  });
  // ty.end: the moment typing is done; ty.caretX(t): feeds the follow option of HF.camera
</script>
```
