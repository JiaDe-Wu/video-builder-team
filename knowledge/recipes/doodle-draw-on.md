---
title: "Recipe card · doodle-draw-on: Hand-drawn stroke growth"
date: 2026-11-01T03:08:50+08:00
lastmod: 2026-11-01T09:08:08+08:00
tags: [ai-dlc, reference]
status: draft
---

# doodle-draw-on: Hand-drawn stroke growth

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Updated for form-first v1.0: property table gets the "Applicable forms" and "Engine" rows; version table added |

| Property | Value |
|---|---|
| Name | doodle-draw-on (hand-drawn stroke growth) |
| One-liner | On a whiteboard, lines are drawn stroke by stroke and handwriting is written out character by character; one screen builds up with the narration, and after it is told the board is cleared and redrawn. A chapter card is a colored round number plus a handwritten title |
| Applicable intents | All intents under the hand-drawn whiteboard. Main ones: I01 hook (a question mark drawn between two teams), I06 list (colored round numbers drawn one by one), I16 chapter, I12 metaphor (an object is drawn), I04 contrast / I13 turn (TBD struck out and a name written in), I15 cta (back to the opening: a name written on the same table) |
| Applicable worlds | whiteboard-doodle (the only one). Not used in other worlds; hand-drawn lines and realistic cut-outs are not mixed (L1 `whiteboard-doodle.md`, taboos) |
| Applicable forms | character-fable (group A), concept-explainer (group B), before-after (group B), timeline-chronicle (group B) |
| Engine | both (the skeleton is canvas-kit; layout, timing and parameters can be copied as they are; a HyperFrames-native film rewrites it in the sub-composition with HTML/CSS + GSAP from the parameter table); similar HyperFrames blocks: `hw-path-text`, `hw-write-title`, `hw-pipeline`, `hw-frame`, `hw-text-cloud` |
| Duration | 10–20 seconds per screen; one element added every 1–2 seconds; one stroke 0.25–1.5 seconds (at a drawing speed of 1600 px/s); handwriting about 8 characters per second (suggested, to be measured); chapter card 1.5–2.5 seconds |
| Energy | Low to Medium |
| Status | To implement |
| Reference implementation | No finished film. Parameters are in `stroke` and `roles` of `video-dlc/kit/worlds/whiteboard-doodle.json`; uses `noise1` and `text` (the `reveal` parameter) of `video-dlc/kit/kit.js` |
| Borrowed from | video-shotcraft `shots/ui-entrance/draw-svg-trace.md` (a stroke under 28 frames does not read as "being drawn", over 60 frames it reads as loading; the stroke corner radius equals the card corner radius), `shots/typography/marker-underline-title.md` (marker underline 10 frames, low on the left and high on the right, variable-width nib, fully smooth reads as a CSS border), `shots/opening/stroke-segment-build.md` (segments not yet drawn are not rendered) (Apache-2.0) |

## Composition

Follows the principles-update layout:

- Background: cream paper `bg` `#F8F7ED`, with a very faint dot grid on top (`K.dotGrid(28, 1.4, "rgba(56,53,61,0.08)")`).
- Top left: title of this section, in the handwriting face (`family: "hand"`, Long Cang), 72px, `ink`; once the title is written, a rose-red `accent` wavy line is drawn under it. Format: "Case 1 · Project tracker", "Mechanism 1 · RACI".
- Top right: corner tag (for example "Day 1 · Theme"), 32px, `sub` color, unchanged for the whole film.
- Middle: the subject. Marker lines (`ink` `#38353D`, line width 4, jitter ±1.6px), character figures (stick-figure head + cylinder body, body color taken from `roles`, with AM / SA / TAM written on the chest), objects (clipboard tracking sheet, fence, broken bridge, spotlight). Plenty of white space, and only one focus at any moment: the stroke just drawn.
- Bottom: subtitle box (`subtitle.card` of the world tokens, white background, black sans text), drawn automatically by `K.subtitles`.
- Chapter card: the screen is cleared; on the left a large colored circle (radius 90) with the number written in it, on the right the handwritten title is written out character by character.

## Timeline

The example is two shots: chapter card S01 (line 1 of this shot) and the Case 1 screen S02 (lines 2–4).

| Time | What happens |
|---|---|
| S(1) − 0.3 | Chapter card: the outline of the colored circle starts to be drawn (about 0.36 seconds to draw 1.06 turns) |
| Outline done | The fill inside the circle fades in over 0.15 seconds |
| S(1) + 0.25 | The number pops up (`K.pop`) |
| S(1) + 0.4 | The handwritten title starts to be written, 8 characters per second |
| E(1) + 0.4 | Chapter card ends; the ink fades out over 0.3 seconds, the paper does not move ("clear the board") |
| S(2) − 0.2 | Case 1 screen: the title starts to be handwritten |
| Title done + 0.1 | The rose-red wavy line is drawn in 0.4 seconds |
| S(2) + D(2) × 0.4 | The outer frame of the clipboard is traced (perimeter about 2,700px, capped at 1.5 seconds) |
| From S(3), every 0.5 apart | The three horizontal table lines are drawn in turn, row names handwritten |
| S(3) + D(3) × 0.6 | The Owner cell of the third row is handwritten "TBD" (rose red) |
| "TBD" done + 0.2 | A rose-red circle is drawn around "TBD" |
| S(4) | A calendar box is drawn on the right, with "9 days" handwritten in it |
| E(4) + 1.2 | The screen has held long enough, is cleared, and the next screen begins |

## Parameters

| Parameter | Default | How it feels when adjusted |
|---|---|---|
| Line width `stroke.width` | 4 | Thin at 1080p and breaks up in a 480px small window; 5–6 for main lines is steadier (suggested, to be measured) |
| Jitter `stroke.jitter` | ±1.6px, along the normal, one point every 10px | >3px looks like a shaky hand; 0 is a machine line |
| Thickness variation | 85%–115% of line width | No variation reads as a CSS border; variation >2× reads as calligraphy |
| Drawing speed `stroke.draw_speed_px_s` | 1600 px/s, stroke duration clamped to 0.25–1.5 seconds | Shorter than 0.25 seconds (about 8 frames) does not read as being drawn; longer than 1.5 seconds reads as loading |
| Handwriting speed | 8 characters per second (suggested, to be measured; the examples below count English characters at this rate) | Too fast looks printed, too slow drags; tune it against the narration pace of about 2.3 words/second (Mandarin narration only: 4.7 characters/second). The figure was first set for Chinese characters, which have more strokes than Latin letters, so a rate for English letters still has to be measured |
| Wavy line | amplitude 5px, period about 100px, rises 2px per 100px | Low on the left, high on the right; drawn the other way round it looks fake at once |
| Circle | drawn 1.06 turns, start and end offset | A perfectly closed circle looks like CSS |
| Fill | fades in 0.15 seconds after the outline is done | Color appearing before the outline reads as a texture |
| Interval between added elements | 1.5 seconds (tokens `motion.build_gap`) | Measured: 1–2 seconds per element |
| Hold after settling | 1.2 seconds (tokens `motion.hold_min`) | Clear the board only after 10–20 seconds have built up on one screen |
| Font size | title 72 (`type.title`), handwritten body 56, chapter title 96, number 110 | The handwriting face looks smaller than a bold sans face at the same size, see known pitfall 5. The sizes (px) were set with `Long Cang` (Chinese handwriting); English text falls back to `fonts.hand_en` (Caveat), so re-check the rendered text height against `text_min_px` |

## Known pitfalls

(To implement: items 1–4 below were checked by reading the code; items 5–10 are expectations from the design stage, to be rewritten from measurements once the first whiteboard film is out.)

1. **kit.js has no stroke growth and no hand-drawn lines.** `wobble`, `drawOn` and `write` in the skeleton are helper functions inside the card, using only the native canvas API, `K.noise1` and `K.text`. When the first whiteboard film is made, file a component request to move them into the kit, then change this card.
2. **Font weight.** In `weights` of `whiteboard-doodle.json`, sans has only 400 / 500 / 700, no 900; hand (Long Cang) has only 400. Writing 900 gets a synthesized bold or a fallback font; use 700 for the number.
3. **The checks do not accept handwriting that is not finished.** When `reveal` of `K.text` is < 1, the `reveal` in the frame log is also < 1, and `must_show` counts the text as not shown. The sample moment (`within_s`) must be >= start offset + number of characters ÷ characters per second.
4. **`reveal` is a rectangle that uncovers from left to right, not stroke-by-stroke writing.** For any language it looks like "a board slowly being uncovered", not like "letters being written one by one". To look more like writing, split the text by word (by letter for a very short title), calling `K.text` for each piece with its own `reveal`. The cost is that the frame log then has one record per piece, and a `must_show` with the whole sentence is not found (the same problem as `K.runs`, README 3.2). Default: titles are uncovered as a whole sentence and `must_show` holds the whole sentence; for a shot that writes piece by piece, change `must_show` to one of the words. Mandarin text only: split by character instead.
5. **The handwriting face looks smaller than a bold sans face at the same font size** (small glyph bodies, thin strokes), while the text-height check goes by font size and not by visual size. Handwritten body >=44px, titles >=72px (suggested, to be measured). Subtitles still use the bold sans face.
6. **The jitter must be deterministic.** `K.noise1` uses a fixed seed, so the same line jitters identically every frame. If you feed the time t into the noise, the line "crawls" every frame. For the boiling line of hand-drawn animation, change the seed with `Math.floor(t * 8)` (8 changes per second), and use it only on the figures.
7. Lines already drawn are redrawn every frame (`drawOn` with p = 1). With a dozen elements and thousands of segments on one screen this may get slow; if it does, merge the finished lines into one path and `stroke` once, and keep the thickness variation only for the stroke being drawn (suggested, to be measured).
8. The dot-grid background draws about 2,700 dots per frame. L1 allows it, but rendering gets a little slower.
9. When "clearing and redrawing", the paper and the corner tag do not move, and only the ink fades out (0.3 seconds). If the whole screen fades together, viewers read it as a new sheet of paper and a new topic.
10. The figures and objects are currently stick figures drawn in code. Open Peeps parts and Rough.js are not yet in the library (a later batch of the asset library); once they are, draw them by asset ID with `K.icon` or `K.sprite` and switch the contract to `must_show_asset`.

**How to draw other common strokes** (all with `wobble` + `drawOn` from the skeleton):
- Tick: `[[x, y], [x + 18, y + 20], [x + 52, y - 26]]`, 0.3 seconds.
- Strike-through: a slightly slanted line across the text, `[[x0 − 10, y + 4], [x1 + 10, y − 6]]`, 0.25 seconds, rose red; after it is struck, handwrite the new text beside it (TBD → name).
- Arrow: draw the main line in one stroke, then add the two arrowhead strokes, 0.15 seconds each.
- Thought cloud: three or four `circlePts` of different radii drawn in turn, 0.12 seconds apart.
- Question mark: a handwritten "?" popped with `K.pop`, rose red; the pop may have a little rebound (a whiteboard allows a slight rebound).

## Shot contract example

```json
[
  {
    "id": "S01",
    "lines": [1],
    "owner": "motion-designer",
    "intent": "chapter",
    "recipe": "doodle-draw-on",
    "camera": {"move": "static"},
    "transition_out": "hard-cut",
    "energy": [1, 2],
    "must_show": [
      {"text": "Owners", "at_line": 1, "frac": 0, "within_s": 1.3, "min_px": 72}
    ],
    "hold_after_s": 1.0,
    "max_focus": 2,
    "rubric": ["Is the circle outlined first and filled afterwards", "Does the title look like it is being written"]
  },
  {
    "id": "S02",
    "lines": [2, 3, 4],
    "owner": "motion-designer",
    "intent": "metaphor",
    "recipe": "doodle-draw-on",
    "camera": {"move": "static"},
    "transition_out": "hard-cut",
    "energy": [2, 3],
    "must_show": [
      {"text": "Case 1", "at_line": 2, "frac": 0, "within_s": 2.0, "min_px": 64},
      {"text": "TBD", "at_line": 3, "frac": 0.6, "within_s": 0.6, "min_px": 48}
    ],
    "hold_after_s": 1.5,
    "max_focus": 1,
    "rubric": ["Does the viewer's eye keep following the stroke that was just drawn", "Are two places ever being drawn at the same moment"]
  }
]
```

Sample moments: the chapter title starts to be written at S(1) + 0.4; 6 characters ÷ 8 characters per second = 0.75 seconds, so it is done at S(1) + 1.15 and is sampled at S(1) + 1.3. The case title starts at S(2) − 0.2; 16 characters (including spaces and the dot) ÷ 8 = 2.0 seconds, so it is done at S(2) + 1.8 and is sampled at S(2) + 2.0. "TBD" starts at S(3) + D(3) × 0.6; 3 characters take 0.38 seconds; it is sampled at + 0.6. The large text in S01 is the number "1" (110px) and the title (96px), so `max_focus` is 2; in S02 only the title is >=64px.

## Implementation skeleton

```js
// doodle-draw-on: chapter card S01 + Case 1 screen S02. Change L1–L4 to the line ids of this shot's narration in timeline.json
const L1 = 1, L2 = 2, L3 = 3, L4 = 4;
const ST = K.T.stroke || {};
const WD = {
  ink: C.ink, red: C.accent, paper: K.col("paper", "#FCEDC7"), sub: C.sub,
  roles: C.roles || ["#5FC7B3", "#83CAEF", "#9682EF", "#F8BD58", "#DF5970", "#496B7E"],
  lw: ST.width || 4, jitter: ST.jitter || 1.6, speed: ST.draw_speed_px_s || 1600, cps: 8,
  tag: "Day 1 · Theme",
};

// Hand-drawn look: subdivide the polyline every 10px and add deterministic jitter along the normal (fixed seed, same every frame, so the line does not crawl)
function wobble(pts, seed) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[i + 1], len = Math.hypot(x2 - x1, y2 - y1) || 1;
    const n = Math.max(1, Math.round(len / 10)), nx = -(y2 - y1) / len, ny = (x2 - x1) / len;
    for (let k = 0; k < n; k++) {
      const u = k / n, j = K.noise1((i * 97 + k) * 0.35, seed) * WD.jitter;
      out.push([K.lerp(x1, x2, u) + nx * j, K.lerp(y1, y2, u) + ny * j]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
const plen = pts => pts.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) : 0), 0);
// Draw the first p part of the path; line width varies with noise between 85% and 115%, like a marker
function drawOn(pts, p, o = {}) {
  const { color = WD.ink, lw = WD.lw, seed = 1, alpha = 1 } = o;
  if (p <= 0 || alpha <= 0.002) return;
  let left = plen(pts) * Math.min(1, p);
  ctx.save(); ctx.globalAlpha *= alpha; ctx.strokeStyle = color; ctx.lineCap = "round"; ctx.lineJoin = "round";
  for (let i = 1; i < pts.length && left > 0; i++) {
    const [x1, y1] = pts[i - 1], [x2, y2] = pts[i], d = Math.hypot(x2 - x1, y2 - y1) || 1, k = Math.min(1, left / d);
    left -= d;
    ctx.lineWidth = lw * (1 + 0.15 * K.noise1(i * 0.2, seed + 7));
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(K.lerp(x1, x2, k), K.lerp(y1, y2, k)); ctx.stroke();
  }
  ctx.restore();
}
// Progress of one stroke: duration = length ÷ drawing speed, clamped to 0.25–1.5 seconds, slow at both ends
const strokeP = (t, t0, pts) => K.ease.eIOC(K.inv(t0, t0 + K.clamp(plen(pts) / WD.speed, 0.25, 1.5), t));
const strokeEnd = (t0, pts) => t0 + K.clamp(plen(pts) / WD.speed, 0.25, 1.5);
// Handwriting: WD.cps characters per second, uncovered from left to right (the reveal of K.text); before it starts reveal = 0 and nothing is logged
const writeDur = s => s.length / WD.cps;
const write = (s, x, y, t, t0, o = {}) =>
  K.text(s, x, y, { family: "hand", weight: 400, color: WD.ink, align: "left", size: 56, ...o, reveal: K.clamp((t - t0) / writeDur(s), 0, 1) });
// Shapes
const rectPts = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y - 3]];
const circlePts = (cx, cy, r, from = -2.2) => Array.from({ length: 49 }, (_, i) => {
  const a = from + (i / 48) * K.TAU * 1.06; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.94];
});
const wavePts = (x0, x1, y) => { const out = []; for (let x = x0; x <= x1; x += 12) out.push([x, y + 5 * Math.sin((x - x0) / 16) - (x - x0) * 0.02]); return out; };

function paper(ink = 1) {
  K.fill(C.bg);
  K.dotGrid(28, 1.4, "rgba(56,53,61,0.08)");
  K.text(WD.tag, 1780, 80, { size: 32, weight: 500, color: WD.sub, align: "right" });
  return ink;
}

// ---------------------------------------------------------------- S01 chapter card
const CH = { num: "1", title: "Owners", cx: 560, cy: 520, r: 90, color: WD.roles[2] };
const CH_RING = wobble(circlePts(CH.cx, CH.cy, CH.r), 11);
SHOTS.push({
  id: "S01", s: S(L1) - 0.4, e: E(L1) + 0.4, fi: 0.15, fo: 0.3,
  draw: (t, a) => { paper(); K.alpha(a, () => {
    const t0 = S(L1) - 0.3, pr = strokeP(t, t0, CH_RING);
    K.alpha(K.ease.eOC(K.inv(strokeEnd(t0, CH_RING), strokeEnd(t0, CH_RING) + 0.15, t)), () => {
      ctx.save(); ctx.fillStyle = CH.color; ctx.beginPath(); ctx.arc(CH.cx, CH.cy, CH.r - 3, 0, K.TAU); ctx.fill(); ctx.restore();
    });
    drawOn(CH_RING, pr, { seed: 11 });
    const pn = K.pop(t, S(L1) + 0.25, 0.4);
    if (pn.a > 0) K.scaled(CH.cx, CH.cy, pn.s, () => K.text(CH.num, CH.cx, CH.cy + 4, { size: 110, weight: 700, color: "#FFFFFF", alpha: pn.a }));
    write(CH.title, CH.cx + CH.r + 60, CH.cy + 4, t, S(L1) + 0.4, { size: 96 });
  }); },
});

// ---------------------------------------------------------------- S02 Case 1 screen: clipboard tracking sheet
const TITLE = "Case 1 · Tracker";
const BOARD = { x: 560, y: 250, w: 800, h: 560 };
const P_BOARD = wobble(rectPts(BOARD.x, BOARD.y, BOARD.w, BOARD.h), 21);
const P_ROWS = [0, 1, 2].map(k => wobble([[BOARD.x + 50, BOARD.y + 200 + k * 110], [BOARD.x + BOARD.w - 50, BOARD.y + 200 + k * 110]], 31 + k));
const P_CAL = wobble(rectPts(1460, 420, 220, 200), 41);
SHOTS.push({
  id: "S02", s: S(L2) - 0.3, e: E(L4) + 1.2, fi: 0.15, fo: 0.3,
  draw: (t, a) => { paper(); K.alpha(a, () => {
    // Title + wavy line
    const tt = S(L2) - 0.2, tw = K.measure(TITLE, 72, 400, "hand");
    write(TITLE, 140, 140, t, tt, { size: 72 });
    const wv = wobble(wavePts(140, 140 + tw, 192), 5);
    drawOn(wv, K.ease.eOC(K.inv(tt + writeDur(TITLE) + 0.1, tt + writeDur(TITLE) + 0.5, t)), { color: WD.red, lw: WD.lw + 1, seed: 5 });
    // Clipboard: trace the outline first, then lay the pale yellow fill once it is traced
    const tb = S(L2) + D(L2) * 0.4;
    K.alpha(0.9 * K.ease.eOC(K.inv(strokeEnd(tb, P_BOARD), strokeEnd(tb, P_BOARD) + 0.15, t)), () =>
      K.rr(BOARD.x + 4, BOARD.y + 4, BOARD.w - 8, BOARD.h - 8, 6, WD.paper));
    drawOn(P_BOARD, strokeP(t, tb, P_BOARD), { seed: 21 });
    // Three table rows
    ["Capacity", "Network", "Rehearsal"].forEach((name, k) => {
      const tr = S(L3) + k * 0.5;
      drawOn(P_ROWS[k], strokeP(t, tr, P_ROWS[k]), { seed: 31 + k, lw: WD.lw - 1 });
      write(name, BOARD.x + 60, BOARD.y + 160 + k * 110, t, tr + 0.2, { size: 48 });
    });
    // Row 3 Owner: TBD, circled in rose red
    const tbd = S(L3) + D(L3) * 0.6, tx = BOARD.x + 520, ty = BOARD.y + 380;
    write("Owner:", tx - 170, ty, t, tbd - 0.6, { size: 44, color: WD.sub });
    write("TBD", tx, ty, t, tbd, { size: 56, color: WD.red });
    const ring = wobble(circlePts(tx + 52, ty, 70), 51);
    drawOn(ring, strokeP(t, tbd + writeDur("TBD") + 0.2, ring), { color: WD.red, seed: 51 });
    // Calendar: 9 days
    const tc = S(L4);
    drawOn(P_CAL, strokeP(t, tc, P_CAL), { seed: 41 });
    write("9 days", 1500, 530, t, strokeEnd(tc, P_CAL) + 0.1, { size: 56 });
  }); },
});
```

In S01, `paper()` is drawn outside `K.alpha(a, …)`: the paper and the corner tag stay between the two shots, and only the ink fades out when the shot changes. This is the "clear and redraw".
