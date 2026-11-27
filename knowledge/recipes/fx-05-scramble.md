---
title: "Recipe card · fx-05-scramble: Scramble decode"
date: 2026-11-01T02:00:06+08:00
lastmod: 2026-11-01T09:08:08+08:00
tags: [ai-dlc, reference]
status: draft
---

# fx-05-scramble: Scramble decode

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Updated for form-first v1.0: property table gets the "Applicable forms" and "Engine" rows; version table added |

| Property | Value |
|---|---|
| Name | fx-05-scramble (scramble decode) |
| One-liner | The keyword starts as a string of jumping scramble characters and settles into the text character by character from left to right; once it has settled, the subtitle appears |
| Applicable intents | I02 thesis (tech-style title, main), I07 number (reveal of a code name or number) |
| Applicable worlds | launch-keynote, brand-beat (main use); flat-infographic usable, on one keyword only; cinematic-story, realistic-drama, whiteboard-doodle not used (a machine voice clashes with the feel of narrative and hand-drawn worlds) |
| Applicable forms | launch-reveal (group D), kinetic-manifesto (group D), data-story (group B) |
| Engine | both (the skeleton is canvas-kit; layout, timing and parameters can be copied as they are; a HyperFrames-native film rewrites it in the sub-composition with HTML/CSS + GSAP from the parameter table); similar HyperFrames block: `split-flap-board` |
| Duration | Decode 1.0–1.4 s, hold ≥1 s after settling; whole shot 2.5–4 s |
| Energy | Medium |
| Status | Sample-verified |
| Reference implementation | `sample-gallery/index.html` → `demos` segment 5 (comment `// 05 scramble decode`); `video-dlc/kit/kit.js` → `K.fx.scramble` |
| Borrowed from | video-shotcraft `shots/typography/glitch-cycle.md` (monospace and fixed slot width are a must; re-roll every 2 frames), `shots/opening/stroke-segment-build.md` (delayed reveal of meaning: the key segment is pushed to the end) (Apache-2.0) |

## Composition

- Far: dark background + vignette (LK); on BB with a cream background, use `ink` for the scramble color.
- Middle: one line of keyword centered, default 96px / 900, y = 540. At most 24 characters (about 4 words, spaces included), so the keyword fits on one line; check with `K.measure` at 96px / 900 (Mandarin text only: at most 14 characters).
- Near: after settling, one line of English subtitle 100px below (30px, letter spacing 8, accent color).
- Focus: the keyword line. Do not put a second moving thing on the same screen.

## Timeline

| Time | What happens |
|---|---|
| S(1) − 0.3 | Shot fades in (background first) |
| S(1) + 0.1 | Scramble appears (0.2 s fade-in) and starts jumping |
| S(1) + 0.1 → + 1.5 | Characters settle one by one from left to right (`dur` 1.4 s) |
| S(1) + 1.5 | Whole line settled; switch to drawing the whole string at once (so the frame log can match `must_show`) |
| S(1) + 1.6 | Subtitle fades in over 0.4 s |
| ≥1 s after settling | Still; only then may the shot cut |

Ideally the narration says the keyword at the moment it settles; if the narration says it first, the decode must finish 0.2 s before it is spoken.

## Parameters

| Parameter | Default | How it feels when adjusted |
|---|---|---|
| `dur` (decode seconds) | 1.4 | <0.8 reads as a flash; >1.8 the viewer gets impatient |
| `rate` (scramble changes per second) | 20 (kit default 18) | At 30fps, 15–20 is "noise"; <10 lets you see each scramble character and it reads as another word |
| `seed` | 3 | A different seed gives a different scramble sequence; the result is deterministic |
| Font size | 96 | Can go to 120 when the keyword is ≤ 12 characters (about 2 words; Mandarin text only: ≤ 8 characters) |
| Alignment | Compute fixed slots from the settled text and draw character by character | See known pitfall 1; do not draw the scramble string centered as a whole |

## Known pitfalls

1. **The scramble string is narrower than the settled text, so a centered line sways left and right.** The kit's scramble character table `▓▒░#%&@$01ABCDEFXYZ<>/\` is mostly half-width characters. The same effect exists in English, though the width change is smaller because Latin letters are narrower than full-width characters (not measured for English). Mandarin text only: when Chinese characters are replaced by half-width characters the whole line gets narrower and widens as it decodes. Measured with `K.measure` on the sample page (96px / 900): a mixed Chinese/English heading (the Chinese for "Evaluation-driven Agent development") settles at 999px and jumps between 790 and 1003px while decoding; an all-Chinese five-character line (the Chinese for "Slow is fast", 120px) settles at 600px, and the first scramble string is only 354px, 41% narrower. With centered alignment the center stays still and both ends stretch and shrink, which looks like shaking. The fix: measure the left start of each character from the settled text, draw the characters one by one in fixed slots while decoding, and after settling switch to drawing the whole string at once (`scrambleSlots` in the skeleton).
2. **The scramble characters are not in the font subset.** `starter/tools/fetch_fonts.py` collects only characters with `ord(c) > 0x2E7F`, plus a fixed set of ASCII (digits, upper and lower case letters, `？！，。：；、—·「」%+-./`). The `▓▒░` (U+2591–2593) and `# & @ $ < > \` in the scramble table are not in the subset, so they fall back to the system fallback font when drawn (the `@` and `#` seen in the sample were drawn by the fallback font, and their weight differs from Noto). Rendered on another machine, the scramble glyphs may look different. The kit's `scramble` has no parameter to change the character table; to unify the glyphs, file a component request with the coordinator: add a `glyphs` option, or add these characters in the subset script.
3. **Punctuation is also replaced.** Only whitespace is kept as it is; punctuation (including the Chinese comma and full stop) and the thousands separator inside numbers all turn into scramble characters while decoding.
4. **Before `t0` it returns an empty string**, and `K.text` does not draw an empty string or log it; during decoding the frame log holds the scramble string. The sample time of `must_show` must be after `t0 + dur` (`within_s` ≥ 0.1 + 1.4 + 0.3). In the skeleton the single characters while decoding are logged with `role: "texture"`, so they are not treated as text to be read and checked for text height.
5. Use it on one keyword only. Decoding a whole sentence cannot be read and competes with the narration.
6. The sample's subtitle used weight 600, but the world tokens load only 400/500/700/900, and the browser swaps 600 for the nearest other weight; write 700 directly.

## Shot contract example

```json
{
  "id": "S05",
  "lines": [9],
  "owner": "motion-designer",
  "intent": "thesis",
  "recipe": "fx-05-scramble",
  "fallback_recipes": ["fx-08-typewriter"],
  "camera": {"move": "static"},
  "transition_out": "hard-cut",
  "energy": [3, 4],
  "must_show": [
    {"text": "Evals First", "at_line": 9, "frac": 0, "within_s": 1.8, "min_px": 80}
  ],
  "hold_after_s": 1.0,
  "max_focus": 1,
  "rubric": ["Does the line sway left and right while decoding", "Does the settle moment coincide with the narration saying the keyword"]
}
```

`within_s` 1.8 = start of jumping 0.1 + decode 1.4 + margin 0.3.

## Implementation skeleton

```js
// fx-05 scramble decode: one keyword, decoded character by character in fixed slots. Change L1 to the line id of this shot's narration
const L1 = 9;
const SC = { word: "Evals First", sub: "EVALUATION-DRIVEN DEVELOPMENT", size: 96, weight: 900, dur: 1.4, rate: 20, y: 540 };

// compute each character's slot from the settled text, so the changing width of the scramble string does not make the line sway
function scrambleSlots(word, t, t0, o) {
  const { size, weight, color, alpha, cx, y, dur, rate } = o;
  const s = K.fx.scramble(word, t, t0, { dur, rate });
  if (!s) return;
  if (s === word) { K.text(word, cx, y, { size, weight, color, alpha, role: "title" }); return; }
  const x0 = cx - K.measure(word, size, weight) / 2;
  for (let i = 0; i < s.length; i++) {
    const xi = x0 + K.measure(word.slice(0, i), size, weight);
    K.text(s[i], xi, y, { size, weight, color, alpha, align: "left", role: "texture" });
  }
}

SHOTS.push({
  id: "S05", s: S(L1) - 0.3, e: E(L1) + 1.0, fi: 0.4, fo: 0.35,
  draw: (t, a) => K.alpha(a, () => {
    K.vgrad([K.col("bg0", C.bg), C.bg, K.col("bg2", C.bg)]);
    K.vignette(0.5);
    const t0 = S(L1) + 0.1;
    scrambleSlots(SC.word, t, t0, {
      size: SC.size, weight: SC.weight, color: C.ink, alpha: Math.min(1, K.fx.enter(t, t0, 0.2)),
      cx: 960, y: SC.y, dur: SC.dur, rate: SC.rate,
    });
    K.text(SC.sub, 960, SC.y + 100, { size: 30, weight: 700, color: K.col("accent2", C.accent), spacing: 8, alpha: Math.min(1, K.fx.enter(t, t0 + SC.dur + 0.1, 0.4)) });
  }),
});
```
