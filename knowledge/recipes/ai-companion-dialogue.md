---
title: "Recipe card · ai-companion-dialogue: AI companion dialogue"
date: 2026-11-01T01:58:24+08:00
lastmod: 2026-11-01T09:26:48+08:00
tags: [ai-dlc, reference]
status: draft
---

# ai-companion-dialogue: AI companion dialogue

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Updated for form-first v1.0: property table gets the "Applicable forms" and "Engine" rows; version table added; intensity converted to the 0–5 scale (`craft-playbook.md` 3.0) |

| Property | Value |
|---|---|
| Name | ai-companion-dialogue (AI companion dialogue) |
| One-liner | The AI appears beside the person as a quiet dark square; a dotted line connects the two; two follow-up bubbles and a "Source" card pop up in turn, then all leave together and hand the focus to the point of light flying to the chest |
| Applicable intents | I09 roles (what the person and the AI each do, main), I12 metaphor ("it keeps me company as I question, and as I read the source") |
| Applicable worlds | cinematic-story (main use, desk with lamp); flat-infographic, brand-beat (usable: replace the desk with a light background; the AI square, bubbles and source card stay the same); launch-keynote use with care (the colors of `K.ui.aiTile` are hard-coded and look warm on a cool stage) |
| Applicable forms | Group A: first-person-monologue, dialogue-sketch; screen-story can borrow the follow-up bubbles |
| Engine | canvas-kit (per-pixel effects: glow, particles, gradient light, characters drawn on canvas; a HyperFrames-native film puts it into a sub-composition as one canvas layer) |
| Duration | Follows 2–3 narration lines. In the original film 3 lines, shot 57.4–76.3 seconds, about 18.9 seconds: the AI's entrance and the connecting line take one line, the bubbles and the source card take one line |
| Energy | Low to medium (mood "hesitation → hope", intensity 3; 0–5 scale, v0.2 labeled it 5–6) |
| Status | Verified |
| Reference implementation | `series1-story-v2/index.html` → first half of `scene4` (`aiTile`, the "way we work together" connecting line, follow-up bubbles, source card), background `desk` (constant `BULB`); lines 11–13 of the original film |
| Borrowed from | video-shotcraft `shots/effects/glow-flyline-moves.md`, style B fly-line (only the rules: a line on a light background needs a backing layer, and the light head appears only while the line grows; the parameters were not copied), Apache-2.0 |

## Composition

- Far: the desk scene (`desk`). Vertical gradient `#1F1914 → #15110D`; warm light `rgba(242,182,107,0.42)` centered on the bulb (575, 418) with radius 1100; below y = 800 the desktop `#2D231A`, with a thin `rgba(255,210,150,0.25)` line along the desk edge; a desk lamp on the left (stem a three-segment polyline 12px, trapezoid shade rotated 0.35 rad, bulb `K.glowDot` radius 16, glow 4×).
- Middle: the person `K.personFront` at (900, 690), s = 1.12, front-facing half-length; the AI square `K.ui.aiTile` at (1380, 500), a 144×144 dark-navy rounded block + warm glow of radius 220, floating up and down ±6px. The person is near the left third line, the AI slightly outside the right third line, about 480px apart.
- Near:
  - Dotted line: from above the person's shoulder (1010, 570) arcing to the left side of the AI (1290, 500), `[6, 10]` dash, 3px, `accent2`, opacity 0.7, the top of the arc 60px higher than the ends.
  - Bubble "Why?" (1000, 250, 230×92), tail x = 1050, toward the person; bubble "Based on what?" (1250, 300, 320×92), warm fill, tail x = 1360, toward the AI. The questions are asked by both sides together.
  - Source card (1110, 600) 300×170, paper-colored, title "Source" + 4 body bars, bars 2 and 3 swept by a highlighter.
- Focus order: AI square → connecting line → the two bubbles → source card → chest (continues into dot-settles-in-chest). Only one new element moves at a time.
- Vignette 0.5. All three lines get subtitles.

## Timeline

Lines 1, 2, 3 of this shot = lines 11, 12, 13 of the original film.

| Time | What happens |
|---|---|
| S(1) − 0.9 | The lamp comes on and the circle of light spreads from the bulb into this shot (see lamp-iris) |
| S(1) → S(2) | Only the person and the lamp; the expression is still composed (mouth −0.2, brow 0.5) |
| S(2) → E(2) | The expression slowly relaxes over the whole line: mouth −0.2 → 0.35, brow 0.5 → −0.2 (eOC); within 1 second of S(2) the eyes turn right (ldx 0 → 7) |
| S(2) + D(2)×0.32 | The AI square pops up (`K.pop` 0.7 seconds, rebound from 0.75× to 1). At 62.6 seconds in the original, as the narration says "not in the AI" |
| S(2) + D(2)×0.72 | The dotted line grows from the person's shoulder toward the AI, 1.0 second (eOC). At 64.5 seconds in the original, "the way we work together" |
| S(3) + D(3)×0.42 | The bubble "Why?" pops up (0.5 seconds). At 70.4 seconds in the original, "let it help me question" |
| then + 0.7 | The bubble "Based on what?" pops up |
| S(3) + D(3)×0.6 | The source card pops up (0.5 seconds). At 72.0 seconds in the original, "help me read the source" |
| S(3) + D(3)×0.62 + 0.25 / + 0.5 | Body bars 2 and 3 are swept by the highlighter, 0.4 seconds each |
| settle = S(3) + D(3)×0.8 | Bubbles and source card fade out together within settle ± 0.3 seconds; the dotted line drops to 60%; the point of light takes off from the AI (dot-settles-in-chest). At 73.9 seconds in the original, "the answer stays with me" |
| E(3) + 0.55 | The shot ends, with a 0.6-second fade-out at the end, crossing with the next shot |

## Parameters

| Parameter | Default | How it feels when adjusted |
|---|---|---|
| Person | (900, 690), s 1.12 | With person and AI <400px apart the dotted line has no room to curve and reads as "stuck together" |
| AI square | (1380, 500), float ±6px, `sin(t·1.3)` (period about 4.8 seconds) | A float >10px reads as "wobbling" and steals the focus |
| AI pop-up | `K.pop` 0.7 seconds, from 0.75 | The original is deliberately slower than the default 0.5 seconds, for "appearing quietly"; <0.4 seconds looks like a pop-up window |
| Connecting line | Dotted `[6, 10]`, 3px, `accent2`, opacity 0.7, growth 1.0 second, arc height 60px | A solid line reads as "data connection", a dotted line as "relationship" |
| Bubbles | "Why?" 40px; "Based on what?" 38px, warm fill `rgba(242,182,107,0.95)`; interval 0.7 seconds | With an interval <0.4 seconds the two bubbles read as one |
| Source card | 300×170, paper color, title 32px (24px in the original), 4 body bars | The bars carry no text; they are a symbol for "a page of source text". If you write text, it has to pass the text-height check |
| Highlighter | Bars 2 and 3, 0.4 seconds each, 0.25 seconds apart, `rgba(242,182,107,0.55)` | Sweeping all 4 reads as decoration |
| Exit | settle ± 0.3 seconds, all three fade together; connecting line to 60% | Without the exit, the point of light flying to the chest is not the only focus |
| Expression | mouth −0.2 → 0.35, brow 0.5 → −0.2, follows the whole line | An instant switch of expression is not believable; let it change slowly across one whole line |

## Known pitfalls

1. The title "Source" was 24px in the original, below the 32px lower limit for auxiliary text (`craft-playbook.md` section 2, Text; Q11). With `text_min_px: 32` in film.json it gets sent back. The skeleton uses 32px.
2. The colors of `K.ui.aiTile` are hard-coded: navy `#1C2B3A` square, warm orange glow `rgba(255,180,90,0.45)`, text color `#F7F3E8`; they do not follow the world. On the cool stage of launch-keynote it looks warm, and on the light background of flat-infographic the glow is barely visible. To change the colors, file a component request. It writes one asset log entry with the ID `ui.aiTile` (the asset check skips IDs starting with `ui.`), so a contract can use `must_show_asset` to check that it appeared.
3. Text inside a bubble is logged with a height of `size × sc`. The sc of `K.ui.bubble` rebounds from 0.75 to 1 (the eOB of `K.pop` overshoots), so the text height is not stable until the pop is done. Give `within_s` of `must_show` at least the pop duration of 0.5 seconds plus 0.1.
4. The dotted line is drawn by hand with `ctx.setLineDash`; always wrap it in `ctx.save()` / `ctx.restore()`, otherwise every stroke after it becomes dotted (`K.seg` restores by itself, hand-written code does not).
5. `K.radial` for the warm background light accepts only `rgba()` strings: it uses a regular expression to replace the final opacity with 0 as the transparent end of the same color. With a hex such as `"#F2B66B"` the replacement does not work, the end stays opaque, and a solid 2200×2200 square is drawn.
6. Porting code from the finished film: the film's `bubble(x, y, w, h, text, alpha, sc, { tx })` becomes `K.ui.bubble(x, y, w, h, s, { tail, alpha, sc })` (README section 4).
7. In the original film this card and dot-settles-in-chest are the same shot (`scene4`). The contract's `recipe` names the main card ai-companion-dialogue, and the end of line 3 follows the timeline of dot-settles-in-chest. The settle of the two cards must be the same constant, otherwise the point of light flies before the bubbles have left.
8. In the original the entrance is handled by the lamp's circle of light: this shot is drawn inside the clip of `K.iris` and does not go through `K.run`. If you do it as in the original, add `K.rec("shot", { id: "S04", alpha: 1 })` yourself, otherwise `shotCovers` cannot find this shot (see lamp-iris). If you use the `SHOTS.push` in the skeleton, you do not need to care.

## Shot contract example

```json
{
  "id": "S04",
  "lines": [11, 12, 13],
  "owner": "motion-designer",
  "intent": "roles",
  "recipe": "ai-companion-dialogue",
  "fallback_recipes": ["fx-08-typewriter"],
  "camera": {"move": "static"},
  "transition_out": "cross-dissolve",
  "energy": [2, 3],
  "must_show": [
    {"text": "Why?", "at_line": 13, "frac": 0.42, "within_s": 0.6, "min_px": 36},
    {"text": "Based on what?", "at_line": 13, "frac": 0.42, "within_s": 1.3, "min_px": 34}
  ],
  "must_show_asset": [
    {"id": "ui.aiTile", "at_line": 12, "frac": 0.32, "within_s": 0.6}
  ],
  "hold_after_s": 1.5,
  "max_focus": 2,
  "rubric": ["Does the AI appear quietly, rather than like a pop-up window", "After the two bubbles and the source card leave, do the eyes follow the point of light to the chest", "Does the person's expression relax slowly during the line in which the AI appears"]
}
```

Sample moments: "Why?" 66.5 + 0.42 × 9.231 + 0.6 = 70.98 seconds (pops up at 70.38 seconds, finishes popping after 0.5 seconds); "Based on what?" 66.5 + 3.877 + 1.3 = 71.68 seconds; AI square 61.0 + 0.32 × 4.862 + 0.6 = 63.16 seconds. After `hold_after_s` 1.5 these are 72.48 seconds and 73.18 seconds, both before the bubbles start to fade at 73.59 seconds (settle − 0.3); writing 2.0 would fail on the second bubble.

## Implementation skeleton

```js
// ai-companion-dialogue: person on the left, AI on the right, a dotted line, two follow-up bubbles, one source card
// Change L1–L3 to the ids of the three lines of this shot in timeline.json (11, 12, 13 in the original)
const L1 = 11, L2 = 12, L3 = 13;
const AC = {
  px: 900, py: 690, ps: 1.12,              // person: shoulder-line center, scale
  ax: 1380, ay: 500,                        // AI square center
  bulb: [575, 418],                         // bulb (only cinematic-story draws the desk)
  q: ["Why?", "Based on what?"],
  doc: { x: 1110, y: 600, w: 300, h: 170, title: "Source" },
};
const SETTLE = () => S(L3) + D(L3) * 0.8;  // the same moment as in dot-settles-in-chest

function deskBg() {
  if (K.T.id !== "cinematic-story") { K.fill(C.bg); if (K.T.id === "flat-infographic") K.dotGrid(28, 1.4, C.line); return; }
  K.vgrad([[0, "#1F1914"], [1, "#15110D"]]);
  K.radial(AC.bulb[0], AC.bulb[1], 1100, "rgba(242,182,107,0.42)", 1);
  ctx.fillStyle = "#2D231A"; ctx.fillRect(0, 800, K.W, K.H - 800);
  K.seg(0, 800, K.W, 800, "rgba(255,210,150,0.25)", 3);
  ctx.save(); ctx.strokeStyle = ctx.fillStyle = "#3B2E22"; ctx.lineWidth = 12; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(430, 792); ctx.lineTo(470, 560); ctx.lineTo(560, 400); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(430, 796, 78, 14, 0, 0, K.TAU); ctx.fill();
  ctx.translate(575, 395); ctx.rotate(0.35);
  ctx.beginPath(); ctx.moveTo(-40, -36); ctx.lineTo(40, -36); ctx.lineTo(80, 30); ctx.lineTo(-80, 30); ctx.closePath(); ctx.fill();
  ctx.restore();
  K.glowDot(AC.bulb[0] + 8, AC.bulb[1] + 8, 16, 1, K.col("bulb", "#FFE2B0"), 4);
}

function companion(t) {
  const { px, py, ps, ax } = AC, ay = AC.ay + Math.sin(t * 1.3) * 6, st = SETTLE();
  const hope = K.ease.eOC(K.inv(S(L2), E(L2), t));
  K.personFront(px, py, ps, {
    skin: "#E6C7A6", hair: "#2E2219", body: "#5A4535", ldy: 1,
    mouth: K.lerp(-0.2, 0.35, hope), brow: K.lerp(0.5, -0.2, hope), ldx: K.lerp(0, 7, K.inv(S(L2), S(L2) + 1, t)),
    glow: K.ease.eOC(K.inv(st + 0.7, st + 2.0, t)),
  });
  const ap = K.pop(t, S(L2) + D(L2) * 0.32, 0.7);
  K.ui.aiTile(ax, ay, ap.s, ap.a);
  // "the way we work together": the dotted line curves from the person's shoulder to the AI
  const l0 = S(L2) + D(L2) * 0.72, lp = K.ease.eOC(K.inv(l0, l0 + 1.0, t));
  if (lp > 0) {
    const x0 = px + 110, y0 = py - 120, qx = K.lerp(x0, ax - 90, lp), qy = K.lerp(y0, ay, lp);
    ctx.save(); ctx.globalAlpha *= 0.7 * (1 - 0.4 * K.inv(st, st + 0.8, t));
    ctx.strokeStyle = K.col("accent2", "#F2B66B"); ctx.lineWidth = 3; ctx.setLineDash([6, 10]);
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + qx) / 2, Math.min(y0, qy) - 60 * lp, qx, qy); ctx.stroke();
    ctx.restore();
  }
  // helps me question: two bubbles
  const out = 1 - K.inv(st - 0.3, st + 0.3, t), q0 = S(L3) + D(L3) * 0.42;
  const b1 = K.pop(t, q0), b2 = K.pop(t, q0 + 0.7);
  K.ui.bubble(1000, 250, 230, 92, AC.q[0], { tail: 1050, size: 40, alpha: b1.a * out, sc: b1.s });
  K.ui.bubble(1250, 300, 320, 92, AC.q[1], { tail: 1360, size: 38, alpha: b2.a * out, sc: b2.s, fill: "rgba(242,182,107,0.95)" });
  // helps me read the source: the source card, body bars 2 and 3 swept by the highlighter
  const d = AC.doc, dp = K.pop(t, S(L3) + D(L3) * 0.6, 0.5), h0 = S(L3) + D(L3) * 0.62;
  if (dp.a > 0) K.alpha(dp.a * out, () => K.scaled(d.x + d.w / 2, d.y + d.h / 2, dp.s, () => {
    K.rr(d.x, d.y, d.w, d.h, 14, K.col("paper", "#F3EBDD"), { shadow: 0.6 });
    K.text(d.title, d.x + 40, d.y + 38, { size: 32, weight: 900, color: "#1C2B3A", align: "left" });
    [220, 200, 230, 150].forEach((w, i) => {
      const yy = d.y + 78 + i * 22;
      K.rr(d.x + 40, yy, w, 10, 5, "#D7CCBB");
      const hp = i === 1 || i === 2 ? K.ease.eOC(K.inv(h0 + i * 0.25, h0 + i * 0.25 + 0.4, t)) : 0;
      if (hp > 0) K.rr(d.x + 40, yy - 4, w * hp, 18, 5, "rgba(242,182,107,0.55)");
    });
  }));
  // the answer stays: the point of light flies from the AI to the chest (full parameters in dot-settles-in-chest)
  const fp = K.ease.eOC(K.inv(st, st + 1.3, t));
  if (t >= st && fp < 1) K.glowDot(K.lerp(ax - 60, px, fp), K.lerp(ay + 20, py + 120 * ps, fp) - Math.sin(fp * Math.PI) * 80, 13, 1);
  K.vignette(K.T.id === "cinematic-story" ? 0.5 : 0.08);
}

SHOTS.push({
  id: "S04", s: S(L1) - 0.9, e: E(L3) + 0.55, fi: 0.6, fo: 0.6,   // when entering with lamp-iris, change fi to 0.01
  draw: (t, a) => K.alpha(a, () => { deskBg(); companion(t); }),
});
```
