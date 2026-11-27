---
title: "Recipe card · fx-11-digit-roll: Digit roll"
date: 2026-11-01T01:54:28+08:00
lastmod: 2026-11-01T09:26:48+08:00
tags: [ai-dlc, reference]
status: draft
---

# fx-11-digit-roll: Digit roll

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Updated for form-first v1.0: property table gets the "Applicable forms" and "Engine" rows; version table added; intensity converted to the 0–5 levels (`craft-playbook.md` 3.0) |

| Property | Value |
|---|---|
| Name | fx-11-digit-roll (Digit roll) |
| One-liner | The key number rolls from 0 (or the old value) to the target value, decelerating, and lands at the moment the narration says it, with a small line stating its basis next to it |
| Applicable intents | I07 number (main); in I04 contrast the before and after numbers can each roll once |
| Applicable worlds | All. Font and color follow the world: flat-infographic and brand-beat use a bold sans + `accent`; launch-keynote uses white or the champagne-gold `accent2`; cinematic-story and realistic-drama use a serif typeface (`family: "serif"`) with restrained color; whiteboard-doodle uses a handwriting font (`family: "hand"`) + rose `accent` |
| Applicable forms | universal (data-story uses it most) |
| Engine | both (the skeleton is canvas-kit; layout, timing and parameters can be copied as they are; a HyperFrames-native film rewrites it in the sub-composition with HTML/CSS + GSAP from the parameter table); similar HyperFrames block: `mk-progress-stat`, `apple-money-count` |
| Duration | roll 0.8–1.5 s; hold >=1.5 s after it lands; whole shot 3–5 s |
| Energy | Medium (the heaviest number of the whole film can go to High) |
| Status | Sample-verified |
| Reference implementation | `sample-gallery/index.html` → `demos` segment 11 (comment `// 11 digit roll`); `video-dlc/kit/kit.js` → `K.fx.digitRoll`, `K.ui.bigNumber` |
| Borrowed from | video-shotcraft `shots/ui-entrance/list-stack-press.md` counter row (the roll must finish before the shot ends), `shots/typography/paper-title-card.md` (a rolling number must land before the title card fades out; work the beats backwards from the fade-out frame), `shots/data/gauge-readout-moves.md` (after it stops, lock everything for >=30 frames; trailing drift is the worst mistake) (Apache-2.0) |

## Composition

- Far: the world background, reduced to the simplest form (solid color or gradient + vignette); no background decoration in a number shot.
- Middle: a label line (what this number is), 40px, `sub` color, above the number at y ≈ 330.
- Near: the number itself at (960, 520). Default font size is the world's `type.hero` (FI 220, LK 180, BB 170, CS 150, RD 130, WD 120). For the heaviest number shot of the film, enlarge to 300–420px following `craft-playbook.md` 4.1 (the real height of the digits is about 25%–40% of the frame height). The unit (%, people, ×) is set in the same line at a smaller size (0.4–0.5 times the number's size), aligned to the number's bottom edge.
- Basis: below the number at y ≈ 720, one line of 32–36px, `sub` color, for example "Basis: internal training platform records, Q3 2026 (example)". **This line is required** (Final Reviewer hard veto H2: a number carries its basis), and its text height must be >=32px (Q11 secondary text).
- Focus: the number, and only the number.

## Timeline

| Time | What happens |
|---|---|
| S(1) − 0.3 | The shot fades in, the label fades in over 0.5 s |
| K − 1.2 (K = the moment the narration says the number, e.g. S(1) + D(1) × 0.6) | The number starts rolling |
| K | The number lands on the target value (it is already on screen when the keyword is spoken, `craft-playbook.md` 7.3) |
| K + 0.3 | The basis line fades in |
| >=1.5 s from K | The number and the basis hold still (R1; at intensity 4 hold 1.5–2 s, levels 0–5, `craft-playbook.md` 3.4) |

Sound: fine ticking during the roll and an impact on the frame where it lands; do not put the impact on top of the keyword (`craft-playbook.md` 4.2).

## Parameters

| Parameter | Default | How it feels when adjusted |
|---|---|---|
| `dur` | 1.2 (kit default 1.4, sample film 1.6) | <0.8 you cannot tell it is rolling; >1.6 only the ones digit moves in the second half, and it drags |
| `from` | 0 | for "up from A to B" use the old value; rolling from 0 to a very large number passes half in the first 10% of the time and the viewer sees only the ones digit jumping |
| `decimals` | 0 | use 0 or 1 for percentages and multiples; do not exceed 3 (known pitfall 2) |
| `prefix` / `suffix` | "" | put "×", "−", "+" in `prefix`; draw the unit separately (see Composition), because in `suffix` it would be as large as the number |
| `sep` (thousands separator) | true | turn it off for years, ids and version numbers (`2026` would become `2,026`) |
| Alignment | left-aligned, x = center − final width / 2 | with center alignment the whole string sways whenever the width changes (known pitfall 4) |
| Basis font size | 34 | below 32 the text-height check sends it back |

## Known pitfalls

1. **The thousands separator is on by default.** `K.fx.digitRoll(1280, …)` shows `1,280`, and a contract `must_show` of `"1280"` does not match (the check strips whitespace, not commas). Write the string actually shown on screen in the contract.
2. **With 4 or more decimals the separator is inserted into the decimal part.** The regex used for the separator, `/\B(?=(\d{3})+(?!\d))/g`, works on the whole string: `(1234.5678).toFixed(4)` becomes `1,234.5,678` after processing (measured). Up to 3 decimals is fine; for more, pass `sep: false`.
3. **`eOX` is fast first and slow after, so the final value appears only at the last moment.** With target 1280 and `dur` 1.6: 640 at 10% of the time, 960 at 20%, 1200 at 40%, 1270 at 70%, 1278 at 90%. `eOX` returns 1 only when p >= 1, so rounding to 1280 has to wait for the frame where the roll ends. The sample moment of `must_show` must therefore be later than `t0 + dur`; aligning the keyword to the start of the roll is wrong, align it to the end.
4. **The width changes during the roll.** Rolling from 0 to 1,280 takes the string from 1 character to 5, and with `align: "center"` the whole string stretches and shrinks on both sides of the center; in a proportional font "1" is narrower than "8", so even with the same number of digits the last digit jitters. The sample film uses center alignment; in the frame at 37.0 s it shows `742`, whose width is only about 60% of the final value. The skeleton uses left alignment: it first measures the final value's width with `K.measure`, fixes the left edge at `960 − final width / 2`, and the number grows to the right, ending up exactly centered when it lands.
5. **A number needs its basis.** A number without a basis is a Final Reviewer hard veto (`craft-playbook.md` 10.2 H2). Made-up or example numbers must say "example"; the sample film writes "Example number (not data)". Put the basis line in the contract's `must_show` too, so the check can catch it if it is left out.
6. When the number and the unit are drawn as two pieces, the frame log has two text records. `max_focus` counts distinct texts >=64px, so a number at 220px and a unit at 100px count as 2 focus points; write 2 in the contract.
7. If the number is placed inside a `K.cam` push, the text height in the frame log changes with the zoom (`size × the d component of the transform`). A small push 1.00→1.04 does not matter; for a pull-out, do not put the number inside the camera transform.
8. After it lands, do not add a breathing scale or floating to the number; text that must be read holds still during the hold (`craft-playbook.md` 7.3).

## Shot contract example

```json
{
  "id": "S09",
  "lines": [15, 16],
  "owner": "motion-designer",
  "intent": "number",
  "recipe": "fx-11-digit-roll",
  "fallback_recipes": ["fx-05-scramble"],
  "camera": {"move": "static"},
  "transition_out": "hard-cut",
  "energy": [3, 4],
  "must_show": [
    {"text": "1,280", "at_line": 15, "frac": 0.6, "within_s": 0.3, "min_px": 150},
    {"text": "Basis", "at_line": 15, "frac": 0.6, "within_s": 0.9, "min_px": 32}
  ],
  "hold_after_s": 1.5,
  "max_focus": 2,
  "rubric": ["Does the number land on the same beat as the narration says it?", "Can the basis be read without the subtitles?"]
}
```

The number lands at 60% of line 15 (K); the first sample is at K + 0.3, the second (basis) at K + 0.9, later than the basis fade-in at K + 0.3 + 0.45.

## Implementation skeleton

```js
// fx-11 digit roll: label + number + unit + basis. Change L1 to the line id of this shot's narration in timeline.json
const L1 = 15, L2 = 16;
const NUM = {
  label: "Training reach this quarter", value: 1280, unit: "people", decimals: 0, sep: true,
  caliber: "Basis: internal training platform records, Q3 2026 (example)",
  size: (K.T.type && K.T.type.hero) || 200, dur: 1.2, keyFrac: 0.6,
  family: ["cinematic-story", "realistic-drama"].includes(K.T.id) ? "serif" : K.T.id === "whiteboard-doodle" ? "hand" : "sans",
};

SHOTS.push({
  id: "S09", s: S(L1) - 0.3, e: E(L2) + 0.8, fi: 0.4, fo: 0.4,
  draw: (t, a) => K.alpha(a, () => {
    K.fill(C.bg);
    K.vignette(0.3);
    const key = S(L1) + D(L1) * NUM.keyFrac, t0 = key - NUM.dur;
    const o = { decimals: NUM.decimals, sep: NUM.sep, dur: NUM.dur };
    const fin = K.fx.digitRoll(NUM.value, t0 + NUM.dur, t0, o);              // final value string, used to measure the width
    const cur = K.fx.digitRoll(NUM.value, t, t0, o);                         // before t0 it is the start value 0
    const us = NUM.size * 0.45, gap = NUM.size * 0.06;
    const wNum = K.measure(fin, NUM.size, 900, NUM.family), wUnit = K.measure(NUM.unit, us, 700, NUM.family);
    const x0 = 960 - (wNum + gap + wUnit) / 2, yBase = 520 + NUM.size * 0.36;
    K.text(NUM.label, 960, 330, { size: 40, weight: 700, color: C.sub, alpha: Math.min(1, K.fx.enter(t, S(L1) - 0.2)) });
    const na = Math.min(1, K.fx.enter(t, t0 - 0.15, 0.3));
    K.text(cur, x0, yBase, { size: NUM.size, weight: 900, color: C.accent, align: "left", base: "alphabetic", family: NUM.family, alpha: na, role: "number" });
    K.text(NUM.unit, x0 + wNum + gap, yBase, { size: us, weight: 700, color: C.ink, align: "left", base: "alphabetic", family: NUM.family, alpha: K.ease.eOC(K.inv(key, key + 0.3, t)) });
    K.text(NUM.caliber, 960, 720, { size: 34, weight: 500, color: C.sub, alpha: K.ease.eOC(K.inv(key + 0.3, key + 0.75, t)) });
  }),
});
```

In the skeleton the start value `0` is shown before the roll begins; the left edge of the number is fixed, and the whole line is centered once it lands. `min_px` 150 is written for the `hero` sizes of FI (220), LK (180), BB (170) and CS (150); for RD (130) and WD (120) change it to the matching size, otherwise a simulated sample under the contract is sent back for insufficient text height (tried with the same sampling logic).
