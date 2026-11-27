---
title: "Recipe card · fx-08-typewriter: Typewriter"
date: 2026-11-01T02:02:14+08:00
lastmod: 2026-11-01T09:08:08+08:00
tags: [ai-dlc, reference]
status: draft
---

# fx-08-typewriter: Typewriter

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Updated for form-first v1.0: property table gets the "Applicable forms" and "Engine" rows; version table added |

| Property | Value |
|---|---|
| Name | fx-08-typewriter (typewriter) |
| One-liner | A sentence is typed out character by character at a set speed, with a caret that stays solid while typing and, once typing is done, blinks twice and is removed |
| Applicable intents | I09 roles (the AI's reply, main), I02 thesis (a big title appearing character by character), I11 question (group A: inner self-question; a question typed on a screen) |
| Applicable worlds | launch-keynote, brand-beat, flat-infographic, cinematic-story, realistic-drama (text on screens and in dialog boxes); whiteboard-doodle not used (a whiteboard writes by hand, see doodle-draw-on) |
| Applicable forms | screen-story (group C), ui-walkthrough (group C), kinetic-manifesto (group D), first-person-monologue (group A) |
| Engine | both (the skeleton is canvas-kit; layout, timing and parameters can be copied as they are; a HyperFrames-native film rewrites it in the sub-composition with HTML/CSS + GSAP from the parameter table); similar HyperFrames blocks: `code-typing`, `notes-reveal` |
| Duration | Character count ÷ `cps` seconds, plus a hold after typing of ≥ 1 s + word count ÷ 3 s (`craft-playbook.md` 7.3; Mandarin text only: 1 + character count ÷ 5 s) |
| Energy | Low |
| Status | Sample-verified |
| Reference implementation | `sample-gallery/index.html` → `demos` segment 8 (comment `// 08 typewriter`); `video-dlc/kit/kit.js` → `K.fx.typewriter`, `K.ui.bubble`, `K.wrap` |
| Borrowed from | video-shotcraft `shots/typography/typewriter-moves.md` (character rhythm is frame-deterministic, not interpolated; caret has three states: solid while typing, blinking while hesitating, blinking twice and removed when the text is done; hold still ≥50f at the end), `shots/typography/document-typewriter-reveal.md` (only one pen tip at any moment) (Apache-2.0) |

## Composition

- Far: world background.
- Middle: at the upper right, the question bubble (the user's side, `K.ui.bubble` with the tail pointing down, 38px); at the lower left, the answer bubble (the AI's side, tail pointing up, accent-color fill), with a small "AI" badge above the bubble.
- Near: the answer typed out character by character inside the answer bubble (44px / 900, dark text), followed by a caret (a 4×53px vertical bar).
- Focus: the line being typed. The question bubble arrives first; once the answer starts typing, the question no longer changes at all.

## Timeline

| Time | What happens |
|---|---|
| S(1) − 0.3 | Shot fades in |
| S(1) + 0.1 | Question bubble enters (the narration reads the question) |
| S(2) (the narration line with the answer starts) | Answer bubble and "AI" badge enter |
| S(2) + 0.2 | Typing starts, caret solid |
| S(2) + 0.2 + character count ÷ cps | Typing done; from this moment the caret blinks twice (0.5 s on, 0.5 s off) and is then no longer drawn |
| ≥ 1 s + word count ÷ 3 after typing is done | Hold still; only then may the shot cut |

## Parameters

| Parameter | Default | How it feels when adjusted |
|---|---|---|
| `cps` (characters per second) | If the narration reads this sentence: the narration speed in characters per second (`voice.rate_cps`: about 14 for English, 4.5 for Mandarin) × 1.3–1.6 (English 18–22; Mandarin narration only: LK 4.5 → 6–7); if the narration does not read it: 10–14 (sample 13) | Typing slightly faster than the voice lets the text arrive first; slower than the voice makes the viewer wait for the text |
| Caret | 4px wide, 1.2 times the text height; solid while typing, blinks twice after typing and is removed | If the caret blinks forever, the hold segment is not truly still |
| Font size | 44 (inside a bubble); a big title typed character by character can go up to 96 | For a big title typed character by character, lower `cps` to 6–8, otherwise it does not read as "being typed" |
| Wrap width | Bubble inner width − 2 × padding | First split into lines with `K.wrap`, then distribute by character count (known pitfall 4) |
| Hold after typing | 1 s + word count ÷ 3 s | 18 characters (about 3 words) is about 2 s; if that is not enough, move the next narration line later |

## Known pitfalls

1. **The caret keeps blinking after typing is done.** The `caret` the kit returns is `t ≥ t0 && (not finished || floor(t × 2) is even)`, so after typing it goes on and off every 0.5 s until the shot ends. In the sample at 29.4 s (1.3 s after typing was done) the caret was still blinking. The shotcraft precedent: a lingering caret ruins a truly still frame. The skeleton does not use the kit's `caret`; it computes from the finish moment: after typing it draws only for 1 s (two blinks).
2. **The blink phase follows global time.** The kit uses `floor(t × 2)`, so on the frame typing finishes the caret may be off, which looks as if it disappeared as soon as typing was done. The skeleton computes the phase from `t − finish time`, so it is on first after typing.
3. **Centered text sways as a whole line.** Each frame draws a longer and longer substring; with centered alignment the center stays still and both ends grow. For centered text, first measure the whole sentence with `K.measure`, work out the left start, then draw left-aligned.
4. **The kit does not handle line wrapping.** `K.fx.typewriter` truncates only by character count. For several lines, first split the whole sentence into lines with `K.wrap`, then distribute the typed character count line by line (`typeLines` in the skeleton). `K.wrap` strips spaces at the start and end of a line, so with mixed-language lines the character count of each line can be off from the original sentence by a character or two; check sentences with a lot of English line by line.
5. **The frame log holds substrings**, so `must_show` can only be placed after typing is done: `within_s` ≥ typing start offset + character count ÷ cps + 0.2. With several lines, each line is a separate text record, and the `text` of `must_show` can only name one of the lines.
6. **Constant-speed typing reads as a loading animation** (shotcraft typewriter-moves). The kit types at constant speed; for a "typed, hesitated, deleted, retyped" correction scene, split the string into several segments, give each segment its own `t0` and `cps`, assemble them yourself, and for the deleting segment truncate backwards with `slice`.

## Shot contract example

```json
{
  "id": "S08",
  "lines": [14, 15],
  "owner": "motion-designer",
  "intent": "roles",
  "recipe": "fx-08-typewriter",
  "fallback_recipes": ["ai-companion-dialogue"],
  "camera": {"move": "static"},
  "transition_out": "hard-cut",
  "energy": [1, 2],
  "must_show": [
    {"text": "Ready to ship the agent?", "at_line": 14, "frac": 0.3, "within_s": 0.5, "min_px": 36},
    {"text": "Define \"right\", then test.", "at_line": 15, "frac": 0, "within_s": 2.4, "min_px": 40}
  ],
  "hold_after_s": 1.0,
  "max_focus": 2,
  "rubric": ["Does the typing speed go along with the narration", "Does the caret keep blinking after typing is done"]
}
```

The answer is 26 characters, `cps` 13; typing starts 0.2 s after line 15 begins and takes about 2.0 s, so `within_s` is 2.4 (0.2 + 2.0 + 0.2 margin).

## Implementation skeleton

```js
// fx-08 typewriter: question bubble + the AI's answer typed out character by character. Change L1 (question), L2 (answer) to the line ids of this shot's narration
const L1 = 14, L2 = 15;
const TW = { q: "Ready to ship the agent?", ans: 'Define "right", then test.', cps: 13, size: 44, maxW: 880, ink: "#141414" };

// type multiple lines character by character; the caret is solid while typing and blinks twice after typing, then is no longer drawn. Returns the finish time
function typeLines(full, t, t0, o) {
  const { x, y, size, weight = 900, color, cps, lh = 1.4, maxW } = o;
  const rows = K.wrap(full, maxW, size, weight);
  const n = K.fx.typewriter(full, t, t0, { cps }).s.length;
  let left = n, cx = x, cy = y;
  rows.forEach((row, i) => {
    const part = row.slice(0, Math.max(0, left)); left -= row.length;
    const yy = y + i * size * lh;
    const w = K.text(part, x, yy, { size, weight, color, align: "left" });
    if (part.length) { cx = x + w; cy = yy; }
  });
  const tDone = t0 + full.length / cps;
  const on = t < tDone || Math.floor((t - tDone) * 2) % 2 === 0;
  if (t >= t0 && t < tDone + 1.0 && on) K.rr(cx + 6, cy - size * 0.6, 4, size * 1.2, 2, color);
  return tDone;
}

SHOTS.push({
  id: "S08", s: S(L1) - 0.3, e: E(L2) + 1.2, fi: 0.4, fo: 0.35,
  draw: (t, a) => K.alpha(a, () => {
    K.vgrad([K.col("bg0", C.bg), C.bg, K.col("bg2", C.bg)]);
    K.ui.bubble(1000, 330, 680, 110, TW.q, { tail: 1580, size: 38, weight: 700, fill: K.col("surface2", C.surface), color: C.ink, alpha: Math.min(1, K.fx.enter(t, S(L1) + 0.1)) });
    const t0 = S(L2) + 0.2, ba = Math.min(1, K.fx.enter(t, S(L2)));
    K.ui.bubble(240, 560, 980, 130, "", { tail: 330, fill: K.col("accent2", C.accent), alpha: ba, up: true });
    K.text("AI", 330, 520, { size: 26, weight: 900, color: K.col("accent2", C.accent), alpha: ba });
    typeLines(TW.ans, t, t0, { x: 290, y: 626, size: TW.size, color: TW.ink, cps: TW.cps, maxW: TW.maxW });
  }),
});
```
