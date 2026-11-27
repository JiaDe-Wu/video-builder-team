---
title: "Recipe card · glass-writing: Words written on a rainy window"
date: 2026-11-01T02:02:57+08:00
lastmod: 2026-11-01T09:25:48+08:00
tags: [ai-dlc, reference]
status: draft
---

# glass-writing: Words written on a rainy window

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Changed for form-first v1.0: added the "Applicable forms" and "Engine" rows to the property table; added the version table |

| Property | Value |
|---|---|
| Name | glass-writing (words written on a rainy window) |
| One-liner | A rainy window late at night, a person stands with his back to the camera; the questions he asks himself are written on the glass block by block, like words written in breath fog, and fade after they are written |
| Applicable intents | I11 question, the self-question and rhetorical question (Group A style: inner self-question) (primary), I10 silence, pauses and silence (sinking from embarrassment into reflection) |
| Applicable worlds | cinematic-story; realistic-drama (a meeting-room glass-partition variant, verified, `sample-e2e-opener` S03) |
| Applicable forms | Group A: first-person-monologue |
| Engine | canvas-kit (per-pixel effects: glow, particles, gradient light, characters drawn on canvas; a native HyperFrames film puts it into a sub-composition as one canvas layer) |
| Duration | One act covering 3–4 lines, 15–26 seconds (in the original film 32.1–58.8 s, lines 7–10); each block of text stays 1.5–6 seconds |
| Energy | Low (the low point of the whole film; the variation comes from text size and warm color) |
| Status | Verified |
| Reference implementation | `series1-story-v2/index.html` → `scene3`, `glassText` (constants `WIN`, `BOKEH`, `RAIN`, `DROPS`) |
| Borrowed from | video-shotcraft `shots/camera/depth-layer-moves.md`, pitfall "a full-screen real-time blur on a whole layer is expensive every frame; attach the blur to small elements" (the blurred light spots here are all drawn with radial gradients, no blur filter); `shots/effects/light-play-moves.md` pattern A, "the contrast between the dark version and the fully lit one is everything" (dim text and bright keywords) (Apache-2.0) |

## Composition

- Background: full screen `#0B1218`.
- The window (x 300, y 90, 1320×730). Inside the window, from far to near:
  1. Night color, vertical gradient `#0F1E2C → #18293A`;
  2. 46 blurred light spots (city lights outside), 55% warm orange, 45% cool blue, radius 22–106px, opacity 0.08–0.30, each slowly brightening and dimming;
  3. A reflection on the glass: a very faint person (`K.personFront`, opacity 0.07) at (1330, 720);
  4. 140 still water drops (r 1.2–3.6) + 90 falling rain streaks (140–360px per second, length 16–62px);
  5. Mullions: vertical x 950–966, horizontal y 652–666;
  6. **The text on the glass, drawn last** (serif `family: "serif"`, off-white `paper`, keywords in warm orange `accent2`, all with a warm glow).
- Outside the window: a 26px thick window frame, a sill, and at the lower right the person seen from behind (`K.personBack`, (1440, 900), scale 1.3, blue-gray rim light).
- Vignette 0.65 over the whole act; the camera pushes from 1.00 to 1.06 at constant speed, center (960, 460).
- Text layout: at most 3 blocks of text at the same time; keywords ("Why", "Got it?") 128px warm orange, glow 1; supporting words 56px, opacity 0.7; question lines 70px, three lines evenly spaced (y 300 / 440 / 580). A pair of comparison words is placed on the two sides of the vertical mullion ("Sent?" at x 700, "Got it?" at x 1220), so the mullion becomes the dividing line. The sizes above were first set for Chinese phrases of 3–6 characters (Mandarin text only); the English example text is of similar length, but re-check line widths against the window edges (pitfall 1) if you change the words.

## Timeline

Lines 1–4 of this shot = lines 7–10 of the original film. Each block of text appears as "reveal left to right + fade in"; the reveal duration is in parentheses.

| Moment | What happens |
|---|---|
| S(1) − 1.3 | Slow cross-dissolve in from the previous shot (1.2 s, eOC) |
| S(1) − 1.2 → first line of the next shot | The camera breathes in from 1.00→1.06 at constant speed |
| S(1) − 0.05 | "I kept wondering—" written out at 96px (0.9 s), held until S(2) + 0.6, faded out over 0.6 s |
| S(2) + D(2) × 0.3 | "Rush to deliver" 56px, opacity 0.7 (0.6 s) |
| S(2) + D(2) × 0.45 | "Rush for answers" same |
| S(2) + D(2) × 0.8 | "Why" 128px warm orange (0.8 s); these three blocks fade out within 0.6 s starting at E(2) + 0.2 |
| S(3) + D(3) × 0.42 | "Sent?" 100px, opacity 0.55 (0.6 s); 0.7 s later a strike line is drawn across it in 0.4 s (strike-swap) |
| S(3) + D(3) × 0.74 | "Got it?" 128px warm orange (0.7 s); both blocks fade out starting at E(3) + 0.3 |
| S(4) + D(4) × 0.46 / 0.66 / 0.85 | The three questions are written out one after another (0.7 s each), held until E(4) + 0.4, then faded out over 0.6 s |
| First line of next shot − 0.9 | The desk-lamp iris opens from the left and covers this act (lamp-iris); this shot ends at the first line of the next shot + 0.5 |

## Parameters

| Parameter | Default | Feel when adjusting |
|---|---|---|
| Reveal method | `reveal` of `K.text` left to right + `alpha = min(1, 1.5p)`, eOC | A fade-in with no reveal does not look "written" |
| Reveal duration | Big text 0.8–0.9 s, small text 0.6 s | <0.5 s looks like a pop; >1.2 s the viewer starts waiting for the text |
| Where the text appears (within a line) | 0.2 s before the keyword is spoken until it is spoken (the original film estimated it as `D(n) × ratio`) | When the voiceover changes, the ratios must be re-matched; the exact way is to mark the keyword time during the read-through timing |
| Glow | Keywords 1.0, ordinary lines 0.5, supporting words 0.1–0.2 | Glow 1 on everything reads as a neon sign |
| Supporting-word opacity | 0.55–0.7 | Below 0.5 it cannot be read; above 0.85 it competes with the keyword |
| Camera push | 1.00→1.06, about 26 s, constant speed | A push too slow to notice may be constant speed; >1.10 pushes the window frame out of the picture |
| Light spots | 46, seed 11 | Too many or too bright fight with the text; opacity cap 0.30 |
| Rain streaks | 90, seed 23, line width 1.6, opacity 0.12–0.37 | With opacity >0.5 the rain draws bright lines across the text |
| Water drops | 140, seed 31 | Still is enough |
| Seeds and draw order | Same as the original film (`K.rng` and the original `mulberry` are the same algorithm) | Changing the order changes the picture; keep this in mind when comparing for regression |

## Known pitfalls

1. **Text on the glass is cut by the window frame.** The text is drawn inside the window `clip`; if the text is drawn before the mullions, the vertical and horizontal mullions cut across the middle of the text; if the text sits too near the window edge, the 26px window frame (half of it lies inside the window) covers the text edge. The current rule: draw the text **last** inside the `clip` (after the mullions), keep the top and bottom edge of the text at least 35px from the horizontal mullion (y 652) and at least 60px from the window frame on the left and right; the figure seen from behind at the lower right outside the window blocks the area x > 1300, y > 640, so do not put text there.
2. **Text with opacity < 0.85 or not yet fully revealed does not count as shown for `must_show`.** "Rush to deliver", "Rush for answers" (0.7) and "Sent?" (0.55) cannot pass, so they must not go into the contract; put only the keywords and the questions in. Reveal progress must be ≥0.99, which with eOC is after 78.5% of the reveal duration; the sampling moment has to be after that.
3. **The maximum focus count is computed at ≥64px and opacity ≥0.5.** "Sent?", although a supporting word (0.55), still counts as one large text; the three questions in line 4 are all 70px, so after all appear there are 3 on screen. Write `max_focus` as 3 in the contract.
4. The text is inside `K.cam`; the text height is recorded after the camera push, up to 6% larger; writing `min_px` at 85% of the original font size is safer.
5. All light spots are drawn with `K.radial`; **the color must be an `rgba(…)` string**, and the end stop is automatically turned into the same color at zero alpha; writing `#F2B66B` draws 46 solid squares. Do not change them to circles with `ctx.filter = "blur()"`; a full-screen blur every frame is expensive.
6. The rain streaks loop with `(t × v + phase) % (window height + length)`, determined only by time, so frames can be skipped at will; do not use an accumulated position variable.
7. The person in the reflection uses `K.personFront`, which writes a `char.flat` asset record (opacity 0.07) to the frame log; the asset check skips `char.flat*`, so it does no harm.
8. Subtitles: line 7 "I kept wondering—" is written in full on the glass, so `subtitle.nosub` in `spec/film.json` must contain 7; in lines 8–10 the glass shows only fragments, so the subtitles are shown as usual.
9. When moving `glassText` from the final film, note that the film's `T(…, { fam: SERIF })` is `K.text(…, { family: "serif" })` in the kit.
10. The glow uses `shadowBlur`, and the clipping of `reveal` also clips the glow, so during the reveal the right edge of the text has no halo; this is correct and needs no fix.

## Shot contract example

Series 1 sincere-narrative version, lines 7–10 (the on-screen text is the English example text; the Chinese original used a 3-character keyword and 3-character comparison words):

```json
{
  "id": "S03",
  "lines": [7, 8, 9, 10],
  "owner": "motion-designer",
  "intent": "self-question",
  "recipe": "glass-writing",
  "fallback_recipes": ["dawn-statement"],
  "camera": {"move": "slow-push", "s": [1.0, 1.06], "focus": [960, 460], "ease": "linear"},
  "transition_out": "light-iris",
  "energy": [1, 3],
  "must_show": [
    {"text": "I kept wondering—", "at_line": 7, "frac": 0.5, "within_s": 0.3, "min_px": 80},
    {"text": "Why", "at_line": 8, "frac": 0.8, "within_s": 0.7, "min_px": 110},
    {"text": "Got it?", "at_line": 9, "frac": 0.74, "within_s": 0.6, "min_px": 110},
    {"text": "What if it's false?", "at_line": 10, "frac": 0.85, "within_s": 0.6, "min_px": 60}
  ],
  "hold_after_s": 0.9,
  "max_focus": 3,
  "rubric": ["Does this act sink from embarrassment into a self-question?", "Is any text on the glass blocked by a mullion, the window frame or the figure from behind?"]
}
```

Sampling moments: 33.4 + 0.5 × 1.197 + 0.3 = 34.30 s (text starts being written at 33.35 s, finished at 34.06 s); 35.4 + 0.8 × 7.91 + 0.7 = 42.43 s (starts 41.73 s, done 42.36 s); 44.0 + 0.74 × 4.737 + 0.6 = 48.11 s (starts 47.51 s, done 48.06 s); 49.4 + 0.85 × 7.53 + 0.6 = 56.40 s (starts 55.80 s, done 56.35 s). After adding 0.9 s to each, the text has still not started to fade (the earliest fade-out points are 36.0, 43.51, 49.04, 57.33 s). Line 7 is only 1.2 s long, so `within_s` must be written explicitly; with the default 0.8 the sampling would land after 34.8 s, only 1 second before the fade-out.

## Implementation skeleton

```js
// Words on a rainy window. L1–L4 = the four lines of this shot (lines 7–10 of the original film), NEXT = first line of the next shot (line 11 of the original film)
const L1 = 7, L2 = 8, L3 = 9, L4 = 10, NEXT = 11;
const GW = { win: { x: 300, y: 90, w: 1320, h: 730 }, mullX: 950, mullY: 652, frame: "#1C2733" };
const GW_BOKEH = (() => { const r = K.rng(11), w = GW.win; return Array.from({ length: 46 }, () => ({ x: w.x + 30 + r() * (w.w - 60), y: w.y + 30 + r() * (w.h - 60), r: 10 + r() * 38, warm: r() < 0.55, a: 0.08 + r() * 0.22, ph: r() * K.TAU })); })();
const GW_RAIN = (() => { const r = K.rng(23), w = GW.win; return Array.from({ length: 90 }, () => ({ x: w.x + r() * w.w, v: 140 + r() * 220, len: 16 + r() * 46, a: 0.12 + r() * 0.25, ph: r() * 900 })); })();
const GW_DROPS = (() => { const r = K.rng(31), w = GW.win; return Array.from({ length: 140 }, () => ({ x: w.x + r() * w.w, y: w.y + r() * w.h, r: 1.2 + r() * 2.4, a: 0.12 + r() * 0.25 })); })();

// Each block of text: appearance moment t0, reveal duration dur, overall opacity alpha (including the fade-out)
function gwWords(t) {
  const paper = K.col("paper", "#F3EBDD"), warm = K.col("accent2", "#F2B66B");
  const out = (t0, d = 0.6) => 1 - K.inv(t0, t0 + d, t);
  const f1 = out(S(L2) + 0.6), f2 = out(E(L2) + 0.2), f3 = out(E(L3) + 0.3, 0.5), f4 = out(E(L4) + 0.4);
  const at = (id, k) => S(id) + D(id) * k;
  return [
    { s: "I kept wondering—", x: 960, y: 420, t0: S(L1) - 0.05, dur: 0.9, size: 96, alpha: f1, glow: 0.7 },
    { s: "Rush to deliver", x: 720, y: 330, t0: at(L2, 0.3), dur: 0.6, size: 56, alpha: 0.7 * f2, glow: 0.2 },
    { s: "Rush for answers", x: 1200, y: 330, t0: at(L2, 0.45), dur: 0.6, size: 56, alpha: 0.7 * f2, glow: 0.2 },
    { s: "Why", x: 960, y: 510, t0: at(L2, 0.8), dur: 0.8, size: 128, color: warm, alpha: f2, glow: 1, weight: 900 },
    { s: "Sent?", x: 700, y: 440, t0: at(L3, 0.42), dur: 0.6, size: 100, alpha: 0.55 * f3, glow: 0.1, strike: 0.7 * f3 },
    { s: "Got it?", x: 1220, y: 440, t0: at(L3, 0.74), dur: 0.7, size: 128, color: warm, alpha: f3, glow: 1, weight: 900 },
    { s: "What's the basis?", x: 960, y: 300, t0: at(L4, 0.46), dur: 0.7, size: 70, alpha: f4 },
    { s: "What if reversed?", x: 960, y: 440, t0: at(L4, 0.66), dur: 0.7, size: 70, alpha: f4 },
    { s: "What if it's false?", x: 960, y: 580, t0: at(L4, 0.85), dur: 0.7, size: 70, alpha: f4 },
  ].map(w => ({ color: paper, glow: 0.5, weight: 700, ...w }));
}
function gwText(w, t) {
  const p = K.ease.eOC(K.inv(w.t0, w.t0 + w.dur, t));
  K.text(w.s, w.x, w.y, { size: w.size, weight: w.weight, family: "serif", color: w.color, alpha: w.alpha * Math.min(1, p * 1.5),
    reveal: p, glow: w.glow, glowColor: "rgba(242,182,107,0.6)" });
  if (w.strike) {                                           // strike line (opacity w.strike): drawn across 0.4 s, starting 0.7 s after the text is written (strike-swap)
    const sw = K.measure(w.s, w.size, w.weight, "serif"), k = K.ease.eOC(K.inv(w.t0 + 0.7, w.t0 + 1.1, t));
    K.seg(w.x - sw / 2 - 10, w.y + 6, w.x - sw / 2 - 10 + (sw + 20) * k, w.y + 6, w.color, 6, k > 0 ? w.strike : 0);
  }
}
function glassWriting(t) {
  const w = GW.win;
  K.fill("#0B1218");
  K.cam({ s: K.lerp(1, 1.06, K.inv(S(L1) - 1.2, S(NEXT), t)), fx: 960, fy: 460 }, () => {
    ctx.save(); ctx.beginPath(); ctx.rect(w.x, w.y, w.w, w.h); ctx.clip();
    const g = ctx.createLinearGradient(0, w.y, 0, w.y + w.h); g.addColorStop(0, "#0F1E2C"); g.addColorStop(1, "#18293A");
    ctx.fillStyle = g; ctx.fillRect(w.x, w.y, w.w, w.h);
    GW_BOKEH.forEach(b => K.radial(b.x, b.y, b.r * 2.2, b.warm ? "rgba(242,182,107,0.9)" : "rgba(127,166,207,0.9)", b.a * (0.75 + 0.25 * Math.sin(t * 0.7 + b.ph))));
    K.personFront(1330, 720, 0.72, { skin: "#9FB0C2", hair: "#1A2430", body: "#24323F", mouth: -0.3, ldy: 4, alpha: 0.07 });
    GW_DROPS.forEach(d => { ctx.fillStyle = `rgba(190,210,230,${d.a.toFixed(3)})`; ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, K.TAU); ctx.fill(); });
    ctx.lineCap = "round"; ctx.lineWidth = 1.6;
    GW_RAIN.forEach(d => {
      const y = w.y + ((t * d.v + d.ph) % (w.h + d.len)) - d.len;
      ctx.strokeStyle = `rgba(160,190,220,${d.a.toFixed(3)})`; ctx.beginPath(); ctx.moveTo(d.x, y); ctx.lineTo(d.x - 2, y + d.len); ctx.stroke();
    });
    ctx.fillStyle = GW.frame; ctx.fillRect(GW.mullX, w.y, 16, w.h); ctx.fillRect(w.x, GW.mullY, w.w, 14);
    gwWords(t).forEach(wd => gwText(wd, t));                 // the text is drawn last, on top of the mullions
    ctx.restore();
    ctx.strokeStyle = GW.frame; ctx.lineWidth = 26; ctx.strokeRect(w.x, w.y, w.w, w.h);
    ctx.fillStyle = "#151E27"; ctx.fillRect(w.x - 60, w.y + w.h + 10, w.w + 120, 26);
    K.personBack(1440, 900, 1.3, { col: "#05090D", rim: "#4C6A88", rimA: 0.55 });
  });
  K.vignette(0.65);
}

SHOTS.push({ id: "S03", s: S(L1) - 1.3, e: S(NEXT) + 0.5, fi: 1.2, fo: 0.2, draw: (t, a) => K.alpha(a, () => glassWriting(t)) });
```

## Test log

- 2026-11-01, `sample-e2e-opener` S03 (realistic variant): the rainy window is replaced by a glass partition in a meeting room (the interface layer draws it itself, x 250, y 110, 1080×760, cool gradient + one reflection), and the background is the evening light of the same meeting room (cool tone dimmed + warm light at the lower left). The three questions are serif 700, 56px, revealed left to right over 0.8 s, **with a pen-tip light dot**, which reads as "I am writing". The SA stands to the right of the glass (x 1600); the questions are not placed behind him.
- Before "Evaluation" lights up, the three questions gather toward the middle, shrink and fade out (do not let large text press on faded text; text-on-text was found in the contact-sheet self-check).
- This line is marked `nosub` in `script.json` (P-03: the rule is written into the data).
