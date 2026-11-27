---
title: "Recipe card · strike-swap: Strike out the old word, reveal the new one"
date: 2026-11-01T02:04:47+08:00
lastmod: 2026-11-01T09:25:48+08:00
tags: [ai-dlc, reference]
status: draft
---

# strike-swap: Strike out the old word, reveal the new one

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Updated for form-first v1.0: added the "Applicable forms" and "Engine" rows to the property table; added the version table |

| Property | Value |
|---|---|
| Name | strike-swap (strike out the old word, reveal the new one) |
| One-liner | "Not A, but B": A appears first, a line strikes it out from left to right, and B drops in larger and in the accent color |
| Applicable intents | I04 contrast (primary), I13 turn (Group A: change and insight) (moving the focus from A to B) |
| Applicable worlds | cinematic-story (verified, "Sent? -> Got it?" on the rain window in `series1-story-v2`); flat-infographic, brand-beat (verified, "not a delivery problem -> it wasn't learned" in `series1-verify-60s`); whiteboard-doodle (marker-stroke version, suggested value, to be tested); realistic-drama (one stroke across a whole row of labels, verified, `sample-e2e-opener` S03) |
| Applicable forms | first-person-monologue (Group A), before-after (Group B), concept-explainer (Group B), kinetic-manifesto (Group D); "not A, but B" at most once per film |
| Engine | both (the skeleton is canvas-kit; layout, timing and parameters can be copied as they are, and a HyperFrames-native film rewrites it in a sub-composition with HTML/CSS + GSAP following the parameter table) |
| Duration | Within one line, 2.5-4 s: A appears -> 0.45-0.7 s later the strike starts -> strike 0.3-0.4 s -> another 0.2-1.5 s and B drops in |
| Energy | Medium (the moment B drops is the stress of the sentence) |
| Status | Verified |
| Reference implementation | `series1-story-v2/index.html` -> `scene3` (the `f9` passage: `k9`, `sw`, `seg`); `series1-verify-60s/index.html` -> `sceneSoWhat` |
| Borrowed from | video-shotcraft `shots/typography/marker-underline-title.md`: the strike is about 10 frames (> 14 frames reads as a progress bar), marker "low on the left, slightly rising to the right; drawn the wrong way round looks fake at a glance", stroke width at the ends about 0.6× of the middle, light noise on the edge (Apache-2.0) |

## Composition

**Flat / brand version** (three rows, stacked, centered)
- Row 1 (y 360): the premise "Can't explain the So What", 100px, weight 900, `ink`.
- Row 2 (y 520): A "Not a delivery problem", 60px, weight 700, `sub` gray; the strike uses the same gray, line width 5, 2px below the vertical midline of the text.
- Row 3 (y 690): B "It wasn't learned", 110px, weight 900, `accent`.
- Size relation: B > premise > A; A is the smallest and grayest, but is still clearly legible after being struck (the viewer has to read "what it is not").

**Cinematic version** (two blocks, left and right, straddling the window mullion)
- Left (x 700, y 440): A "Sent?", serif 100px, cream, opacity 0.55, almost no glow; strike cream, line width 6, opacity 0.7, 6px below the midline.
- Right (x 1220, y 440): B "Got it?", serif 128px, weight 900, warm orange `accent2`, glow 1.
- Old on the left, new on the right; in the rain-window scene the vertical mullion (x 950-966) happens to be the dividing line between the two blocks of text.

**Hand-drawn whiteboard version** (to be tested)
- A and B use a handwriting font (`family: "hand"`, `Long Cang`), two rows, one above the other; the strike is a single rose-pink marker stroke with ±1.6px jitter (world `stroke.jitter`), about 6px lower on the left than on the right, thick in the middle and thin at both ends. `Long Cang` is a Chinese handwriting font without Latin letters; English text falls back to `fonts.hand_en` (Caveat, the Latin handwriting face in the world tokens and in `kit.js`).

## Timeline

Flat version (line 1 of this shot = line 13 of the original `series1-verify-60s`, "Can't explain the So What? Not a delivery problem; it wasn't learned."):

| Moment | What happens |
|---|---|
| S(1) − 0.35 | The shot enters |
| S(1) + 0.02 | The premise pops up (`K.pop`, 0.38 s, 0.6 -> 1) |
| S(1) + 1.05 | A pops up |
| S(1) + 1.5 -> + 1.8 | The strike goes across A from left to right (0.3 s, eOC) |
| S(1) + 2.0 | B pops up (the narration is just saying "it wasn't learned") |
| E(1) + 0.83 | The shot ends |

Cinematic version (line 1 of this shot = line 9 of the original `series1-story-v2`, "What really needs checking is not whether it was sent, but whether it was understood."):

| Moment | What happens |
|---|---|
| S(1) + D(1) × 0.42 | A is written out from left to right (0.6 s) |
| A appears + 0.7 -> + 1.1 | The strike goes across A (0.4 s) |
| S(1) + D(1) × 0.74 | B is written out (0.7 s), with glow |
| E(1) + 0.3 -> + 0.8 | A, B and the strike fade out together |

## Parameters

| Parameter | Default | Feel when adjusting |
|---|---|---|
| Gap between A and the strike | Flat 0.45 s (after A settles), cinematic 0.7 s (0.1 s after A is fully written) | The strike must start only after A is fully shown, or the line arrives before the text |
| Strike duration | Flat 0.3 s, cinematic 0.4 s, eOC | < 0.2 s and the direction of the stroke cannot be seen; > 0.5 s reads as a progress bar |
| Strike position | Below the midline of the text, about 3-5% of the font size (2px below at 60px, 6px below at 100px) | Too high and it strikes the upper half and reads as an overline; too low and it reads as an underline |
| Strike length | Text width + 20px (10px past each side) | Exactly the text width looks like strikethrough typesetting, not "being struck out" |
| Line width | 6-8% of the font size (60px -> 5, 100px -> 6) | Too thick covers the text and A can no longer be read |
| Look of A | Flat: gray, opacity 1; cinematic: opacity 0.55 | When A is information ("not a delivery problem") keep opacity at 1; when A is only a foil it can be dimmed |
| Size of B | 1.3-1.8× of A, accent color | If B is not larger than A, the viewer does not know which one is the answer |
| Moment of B | The word where the narration says B | Earlier than the narration reads as a spoiler; more than 0.5 s later reads as not keeping up |
| Marker (whiteboard) | 6px lower on the left, jitter 1.6px, stroke width 7px in the middle / 0.6× at the ends (suggested value, to be tested) | Higher on the left than on the right looks fake at a glance (shotcraft precedent) |

## Known pitfalls

1. **Measure the strike length with the same font size, weight and font.** In the cinematic version A is serif 700, so measure with `K.measure(s, 100, 700, "serif")`; if you measure with the default sans, the line comes up short or runs past the text.
2. **Duplicate subtitles.** On line 13 of the verify version, the three rows on screen put together are the whole narration line, and the bottom subtitle shows it again (frame extracted at 33.2 s of the original: the large text and the subtitle are both there). According to `craft-playbook.md` section 2, "a line already written as large text on screen gets no subtitle", this line should go into `subtitle.nosub` in `spec/film.json`. In the cinematic version only two words are on screen, and the subtitle is shown as usual.
3. **A dimmed A cannot go into `must_show`.** In the cinematic version "Sent?" has opacity 0.55 and the check requires >= 0.85; put only B in the contract. When A itself is information, do not dim it.
4. **The strike does not enter the frame log** (`K.seg` does not log), so the check does not know whether it was drawn. To check it, call `K.rec("asset", { id: "ui.strike", x, y, alpha })` when the strike is finished and query it in the contract with `must_show_asset` (IDs starting with `ui.` are skipped by the asset check).
5. In the flat version A and B both pop up inside `K.scaled`, and the frame log records the text height after scaling; when the opacity of `K.pop` reaches 0.85 the scale is already close to 1, so sampling more than 0.4 s after the pop is fine.
6. Moving code from the final films: the story version's `T(…, { fam: SERIF, reveal })` becomes `K.text(…, { family: "serif", reveal })`; the verify version's `pop` starts at scale 0.6 with bounce c1 = 1.7, while the kit's `K.pop` defaults to 0.75 and c1 = 1.4; to get the original feel pass `from: 0.6`.
7. "Not A but B" is used only once or twice in a film. If every section strikes something out, the strike becomes decoration.
8. The marker line in the whiteboard version is a polygon assembled with `ctx`; the kit has no hand-drawn line component. If the whiteboard films use it a lot, file a component request to make it a kit piece.

## Shot contract example

Flat version (line 13 of the Series 1 60-second light version):

```json
{
  "id": "S05",
  "lines": [13],
  "owner": "motion-designer",
  "intent": "contrast",
  "recipe": "strike-swap",
  "camera": {"move": "static"},
  "transition_out": "push-slide",
  "energy": [3, 4],
  "must_show": [
    {"text": "Can't explain the So What", "at_line": 13, "frac": 0.1, "within_s": 0.4, "min_px": 80},
    {"text": "It wasn't learned", "at_line": 13, "frac": 0.75, "within_s": 0.2, "min_px": 90}
  ],
  "hold_after_s": 0.8,
  "max_focus": 2,
  "rubric": ["Does the viewer first read \"what it is not\" and then see \"what it is\"?", "Does the strike arrive before the text?"]
}
```

Sampling moments: 30.75 + 0.1 × 2.824 + 0.4 = 31.43 s (the premise pops up at 30.77 s and settles at 31.15 s); 30.75 + 0.75 × 2.824 + 0.2 = 33.07 s (B pops up at 32.75 s and reaches full opacity at 32.92 s); adding 0.8 s gives 32.23 / 33.87 s, and the shot only starts to fade out at 34.03 s.

When the cinematic version is a shot of its own (line 9 of the Series 1 sincere-narrative version; in the original film this passage is part of rain-window shot S03, see glass-writing for its contract):

```json
{
  "id": "S04",
  "lines": [9],
  "owner": "motion-designer",
  "intent": "turn",
  "recipe": "strike-swap",
  "camera": {"move": "static"},
  "transition_out": "cross-dissolve",
  "energy": [3, 4],
  "must_show": [
    {"text": "Got it?", "at_line": 9, "frac": 0.74, "within_s": 0.6, "min_px": 110}
  ],
  "hold_after_s": 0.8,
  "max_focus": 2,
  "rubric": ["Can \"Sent?\" still be read after it has been struck out?"]
}
```

Sampling moment: 44.0 + 0.74 × 4.737 + 0.6 = 48.11 s (B starts being written at 47.51 s and is fully written at 48.06 s); adding 0.8 s gives 48.91 s, and the fade-out only starts at 49.04 s.

## Implementation skeleton

```js
// Strike out the old word, reveal the new one. VARIANT: "flat" (line 13 of the original verify) / "cinematic" (line 9 of story) / "doodle" (whiteboard, to be tested)
const VARIANT = "flat";
const L1 = VARIANT === "cinematic" ? 9 : 13;
const SS = {
  flat: {
    lead: { s: "Can't explain the So What", x: 960, y: 360, size: 100, weight: 900, color: C.ink, at: 0.02 },
    a: { s: "Not a delivery problem", x: 960, y: 520, size: 60, weight: 700, color: C.sub, at: 1.05 },
    b: { s: "It wasn't learned", x: 960, y: 690, size: 110, weight: 900, color: K.col("accent", "#D97A1C"), at: 2.0 },
    strike: { at: 1.5, dur: 0.3, dy: 2, lw: 5, color: C.sub, alpha: 1 },
  },
  cinematic: {
    a: { s: "Sent?", x: 700, y: 440, size: 100, weight: 700, family: "serif", color: K.col("paper", "#F3EBDD"), alpha: 0.55, glow: 0.1, frac: 0.42, dur: 0.6 },
    b: { s: "Got it?", x: 1220, y: 440, size: 128, weight: 900, family: "serif", color: K.col("accent2", "#F2B66B"), glow: 1, frac: 0.74, dur: 0.7 },
    strike: { after: 0.7, dur: 0.4, dy: 6, lw: 6, color: K.col("paper", "#F3EBDD"), alpha: 0.7 },
  },
  doodle: {
    a: { s: "Sent?", x: 960, y: 420, size: 96, weight: 400, family: "hand", color: C.ink, at: 0.4 },
    b: { s: "Got it?", x: 960, y: 620, size: 130, weight: 400, family: "hand", color: K.col("accent", "#DF5970"), at: 1.6 },
    strike: { at: 0.95, dur: 0.33, dy: 4, lw: 7, color: K.col("accent", "#DF5970"), alpha: 1, tilt: 6 },
  },
}[VARIANT];

// Straight strike (flat, cinematic) or marker strike (whiteboard: lower on the left, thin at both ends, with jitter)
function ssStrike(w, k, st) {
  if (k <= 0) return;
  const sw = K.measure(w.s, w.size, w.weight, w.family || "sans"), x0 = w.x - sw / 2 - 10, len = (sw + 20) * k, y = w.y + st.dy;
  if (!st.tilt) { K.seg(x0, y, x0 + len, y, st.color, st.lw, st.alpha); return; }
  const n = 24, jit = ((K.T.stroke || {}).jitter) || 1.6, top = [], bot = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, x = x0 + len * u, yy = y + st.tilt * (0.5 - u * k) + K.noise1(u * k * 6, 5) * jit;
    const hw = st.lw / 2 * (0.6 + 0.4 * Math.sin(Math.PI * u));
    top.push([x, yy - hw]); bot.push([x, yy + hw]);
  }
  K.alpha(st.alpha, () => {
    ctx.fillStyle = st.color; ctx.beginPath(); ctx.moveTo(top[0][0], top[0][1]);
    top.forEach(p => ctx.lineTo(p[0], p[1])); bot.reverse().forEach(p => ctx.lineTo(p[0], p[1])); ctx.closePath(); ctx.fill();
  });
}
// Pop (flat, whiteboard)
function ssPop(w, t, t0) {
  const p = K.pop(t, t0, 0.38, 0.6);
  K.scaled(w.x, w.y, p.s, () => K.text(w.s, w.x, w.y, { size: w.size, weight: w.weight, family: w.family || "sans", color: w.color, alpha: p.a }));
  return t0 + 0.38;                                     // the moment it settles
}
// Write out (cinematic: revealed from left to right + glow)
function ssWrite(w, t, t0, fade) {
  const p = K.ease.eOC(K.inv(t0, t0 + w.dur, t));
  K.text(w.s, w.x, w.y, { size: w.size, weight: w.weight, family: "serif", color: w.color, alpha: (w.alpha ?? 1) * fade * Math.min(1, p * 1.5),
    reveal: p, glow: w.glow, glowColor: "rgba(242,182,107,0.6)" });
}
function strikeSwap(t) {
  if (VARIANT === "cinematic") {
    K.fill("#0B1218"); K.radial(960, 440, 900, "rgba(127,166,207,0.10)", 1);
    const fade = 1 - K.inv(E(L1) + 0.3, E(L1) + 0.8, t), ta = S(L1) + D(L1) * SS.a.frac;
    ssWrite(SS.a, t, ta, fade);
    ssStrike(SS.a, K.ease.eOC(K.inv(ta + SS.strike.after, ta + SS.strike.after + SS.strike.dur, t)), { ...SS.strike, alpha: SS.strike.alpha * fade });
    ssWrite(SS.b, t, S(L1) + D(L1) * SS.b.frac, fade);
    K.vignette(0.65);
    return;
  }
  K.fill(C.bg);
  if (SS.lead) ssPop(SS.lead, t, S(L1) + SS.lead.at);
  ssPop(SS.a, t, S(L1) + SS.a.at);
  ssStrike(SS.a, K.ease.eOC(K.inv(S(L1) + SS.strike.at, S(L1) + SS.strike.at + SS.strike.dur, t)), SS.strike);
  ssPop(SS.b, t, S(L1) + SS.b.at);
}

const SS_WIN = VARIANT === "cinematic" ? { s: S(L1) - 0.6, e: E(L1) + 0.9, fi: 0.6, fo: 0.5 }
                                       : { s: S(L1) - 0.35, e: E(L1) + 0.83, fi: 0.42, fo: 0.38 };
SHOTS.push({ id: VARIANT === "cinematic" ? "S04" : "S05", ...SS_WIN, draw: (t, a) => K.alpha(a, () => strikeSwap(t)) });
```

## Test log

- 2026-11-01, `sample-e2e-opener` S03 (realistic variant): A is not a single word but a whole row of feature labels (three capabilities + two "+ New feature" chips); on line 8 "What's missing isn't features" a **single stroke** goes across the whole row from left to right (1.2 s, eIOC, line width 5, cream), with a light dot at the pen tip in front. B (three questions) is written out on the next line, not on the same line as the strike.
- After the stroke, `K.rec("asset", { id: "ui.strike", … })` is recorded, and the contract queries it with `must_show_asset` (the approach of pitfall 4; the check passed).
