---
title: "Recipe card · dot-pass-through: A point of light passes through a person"
date: 2026-11-01T02:01:25+08:00
lastmod: 2026-11-01T09:08:08+08:00
tags: [ai-dlc, reference]
status: draft
---

# dot-pass-through: A point of light passes through a person

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Updated for form-first v1.0: property table gets the "Applicable forms" and "Engine" rows; version table added |

| Property | Value |
|---|---|
| Name | dot-pass-through (a point of light passes through a person) |
| One-liner | A point of light that stands for "the answer" enters from the left, passes through the person's chest and leaves on the right; the dashed container in the person's chest stays empty |
| Applicable intents | I12 metaphor (main: the answer does not stay), I05 causal (comes out of the AI → passes through you → gone) |
| Applicable worlds | cinematic-story (verified, `series1-story-v2` act 2); flat-infographic, brand-beat (verified, `series1-verify-60s` cream-background version) |
| Applicable forms | Group A: first-person-monologue, character-fable; can be borrowed as a metaphor in concept-explainer, not the first choice |
| Engine | canvas-kit (per-pixel effects: glow, particles, gradient light, characters drawn on canvas; a HyperFrames-native film puts it into a sub-composition as one canvas layer) |
| Duration | The cinematic version covers 3 lines, about 12 seconds (20.1–33.3 seconds in the original film); the flat version covers 2 lines, about 3.8 seconds (48.85–53.3 seconds in the original film) |
| Energy | Low (the stream of light points is the set-up; the conflict is left to the later "settles in the chest") |
| Status | Verified |
| Reference implementation | `series1-story-v2/index.html` → `scene2` (first point of light, calendar page flip, the "same question" bubbles, the stream of points); `series1-verify-60s/index.html` → `scenePass` |
| Borrowed from | video-shotcraft `shots/effects/glow-flyline-moves.md` style B "bright head + comet tail" (follow it if you want a trail on the point) and "on a light background the white line must get a dark backing" (Apache-2.0) |

## Composition

**Cinematic version**
- Far: deep blue gradient `#121C27 → #0E151D`, a patch of cold light in the middle (`K.radial` 900px), vignette 0.6.
- Middle: a front-facing half-length figure (`K.personFront`) at (960, 640), scale 1.2, cold grey skin, mouth corners down (`mouth −0.55`), frowning, eyes looking down; in the chest a dashed circle (`vessel`) whose opacity rises and falls slowly between 0.3 and 0.7, standing for "an empty container".
- Line 2: the figure moves left to x = 600 to make room on the right; on the right a calendar card (1190, 240, 360×320, orange header), whose "Week 1" turns into "Week 2"; below the calendar two overlapping "Same question" bubbles, the back one at only 0.3 opacity, like a ghost image.
- Line 3: a stream of light points (40 of them, 0.13 seconds apart) crosses chest height from left to right at 760px/second, offset up and down by ±70px.
- The height of the light-point path is the chest: `y + 120 × s` (the same formula `personFront` uses to draw `vessel` and `glow`), so the points always pass through that dashed circle.

**Flat / brand version**
- Left: an AI tile (160×160 dark blue rounded square, white "AI" at 64px) at (330, 520).
- Middle: a hollow stick-figure outline of "You" (outline only, line width 7) at (1000, 530), with "You" at 46px below.
- Light points: 60 solid orange dots (r 11, 0.1 seconds apart), leaving the right side of the AI tile at 1000px/second, passing through the figure and leaving on the right.
- Top right: "Passed through you" in 52px orange text, with an arrow growing under it in 0.4 seconds.

## Timeline

Cinematic version (the numbers in brackets are original-film line numbers; lines 1–3 of this shot = lines 4–6 of the original film):

| Time | What happens |
|---|---|
| S(1) − 0.5 | The shot fades in over 0.3 seconds (follows screen-to-dot) |
| S(1) − 0.4 | The first point of light starts at (250, 560), drops to chest height within 1.2 seconds, then crosses to x = 1760; it fades out once x > 1350 |
| S(1) − 0.3 → + 0.6 | The figure fades in |
| S(2) − 0.2 → + 0.5 | The figure moves left to x = 600 |
| S(2) + 0.1 → + 0.5 | The calendar card fades in |
| S(2) + 0.6 → + 1.1 | Calendar page flip: squashed along the horizontal axis and expanded again; at the halfway point "Week 1" is replaced by "Week 2" |
| S(2) + 1.7 | The ghost bubble "Same question" (opacity 0.3) pops up |
| S(2) + 2.0 | The solid bubble "Same question" pops up, offset 18px from the ghost |
| S(3) − 0.3 → + 0.4 | The figure returns to the middle; the calendar and bubbles leave |
| S(3) + 0.2 → E(3) + 0.3 | Stream of points: one released every 0.13 seconds |
| E(3) + 1.3 (original film S(7) − 0.1) | The shot ends, slow dissolve into the rainy window (glass-writing) |

Flat version (lines 1 and 2 of this shot = lines 20 and 21 of the original film):

| Time | What happens |
|---|---|
| S(1) − 0.1 | The AI tile and the figure pop up |
| S(1) + 0.15 → E(2) + 1.2 | Stream of points: one every 0.1 seconds |
| S(2) + 0.5 | "Passed through you" pops up |
| S(2) + 0.6 → + 1.0 | The arrow grows |
| S(3) − 0.2 (before the first line of the next shot) | The shot ends |

## Parameters

| Parameter | Default | How it feels when adjusted |
|---|---|---|
| First point of light | radius 14, 3.4 seconds to travel 250→1760 | Too fast and it does not read as "passing through"; it must finish its whole path within line 1 |
| Drop to the chest | 1.2 seconds | The original film drops linearly and flattens abruptly at that height; the skeleton adds eIOC (suggested, to be measured) |
| Interval of the stream | cinematic 0.13 seconds, flat 0.1 seconds | About 16 on screen at once; an interval <0.08 seconds joins them into one line, and it is no longer "answers, one by one" |
| Speed of the stream | cinematic 760px/second, flat 1000px/second | Match it to the narration "comes fast and goes fast"; do not make the cinematic version faster |
| Offset up and down | ±70px, `sin(k × 1.9)` | All on one horizontal line reads as a laser |
| Point size | alternating 9 / 11 / 13 (`9 + (k % 3) × 2`) | Equal sizes look mechanical |
| Fade in / fade out | fades in over 120px after the start, fades out over 320px after x > 1380 | Without a fade-out before leaving the picture, the right edge cuts a point in half |
| Container breathing | `vessel = 0.5 + 0.2 × sin(t × 2.2)` | Without breathing it is a still texture |
| Calendar page flip | 0.5 seconds, `scale(1, |cos(πp)|)` | Flipping too fast and the change of text cannot be seen |
| Ghost bubble | opacity 0.3, offset (18, −14), 0.3 seconds earlier than the solid bubble | Reads as "seems familiar"; a ghost opacity >0.4 is taken as two sentences |

## Known pitfalls

1. **When the page flip squashes the text, the text height is logged as very small, and the text-height check rejects it.** The text on the calendar is drawn inside `scale(1, sy)`; `sy` is close to 0 in the middle of the flip, and the text height written to the frame log is 76 × sy. The check samples every 2 seconds (0.5, 2.5, 4.5 …); in the original film 24.5 seconds falls right in the middle of the flip: `sy ≈ 0.31`, the "Week 1" label is logged as 23.5px, which is rejected outright in a film with `text_min_px` >= 24. When `sy < 0.95` the skeleton sets this text's `role` to `"texture"`, and both the text-height check and `must_show` skip it.
2. **In the verify version the light points assign `ctx.globalAlpha = a` directly** (in `scenePass`), which overrides the outer shot opacity, so the points do not fade with the scene when it leaves. The skeleton nests `K.alpha` instead.
3. **For the points to pass through the chest, use the same formula for the coordinates.** Chest = `(px, py + 120 × s)`; if the figure changes scale or position, compute the points' y from it and do not hard-code 784. The later dot-settles-in-chest also stops at this point.
4. **While the figure moves left the points still cross horizontally**, but no longer through the person. In the original film the stream has not started in line 2, so the problem is not visible; if you bring the stream forward into line 2, the figure must return to the middle first.
5. The "AI" text of the flat version is 64px and counts as large text (>=64px) in `max_focus`; leave `max_focus` at 2 or more in the contract.
6. The hollow figure and the AI tile of the flat version are not kit components: the figure is stroked with `ctx` (no text, does not affect the checks), and the AI tile uses `K.rr` + `K.text` (`K.ui.aiTile` has a ring of warm glow, which suits cinematic-story but not a cream background).
7. The halo color of `K.glowDot` is hard-coded warm orange `rgba(255,200,120,0.55)`; the `color` parameter changes only the point itself. If a cool-toned world needs cool light points, the only way is to draw the halo yourself with `K.radial`.
8. The light points are not written to the frame log. For the contract to find them, add `K.rec("asset", { id: "ui.answerDot", x, y, alpha })` when drawing the point (see known pitfall 7 of screen-to-dot).
9. Subtitles: all three lines of this shot have subtitles; the text on the calendar and bubbles is only fragments and does not count as "the whole line is already written on screen", so do not put them in `nosub`.

## Shot contract example

Cinematic version (lines 4–6 of the Series 1 sincere-narrative version):

```json
{
  "id": "S02",
  "lines": [4, 5, 6],
  "owner": "motion-designer",
  "intent": "metaphor",
  "recipe": "dot-pass-through",
  "camera": {"move": "static"},
  "transition_out": "cross-dissolve",
  "energy": [2, 3],
  "must_show": [
    {"text": "Week 2", "at_line": 5, "frac": 0.4, "within_s": 0.3, "min_px": 60},
    {"text": "Same question", "at_line": 5, "frac": 0.65, "within_s": 0.3, "min_px": 36}
  ],
  "must_show_asset": [
    {"id": "ui.answerDot", "at_line": 4, "frac": 0.1, "within_s": 0.3}
  ],
  "hold_after_s": 1.0,
  "max_focus": 2,
  "rubric": ["Can the viewer read it as 'the answer passed through and did not stay'", "Is it clear that the calendar page flip changed to 'Week 2'"]
}
```

Sample moments: 23.7 + 0.4 × 3.544 + 0.3 = 25.42 seconds (the flip ends at 24.8 seconds); 23.7 + 0.65 × 3.544 + 0.3 = 26.30 seconds (the solid bubble pops up at 25.7 seconds and settles at 26.2 seconds); adding the 1.0 second hold gives 26.42 / 27.30 seconds, and the calendar only starts to leave at 27.5 seconds. Light point: 20.6 + 0.1 × 2.556 + 0.3 = 21.16 seconds.

Flat version (lines 20 and 21 of the Series 1 60-second light version):

```json
{
  "id": "S08",
  "lines": [20, 21],
  "owner": "motion-designer",
  "intent": "metaphor",
  "recipe": "dot-pass-through",
  "camera": {"move": "static"},
  "transition_out": "dip-to-dark",
  "energy": [2, 3],
  "must_show": [
    {"text": "Passed through you", "at_line": 21, "frac": 0.5, "within_s": 0.3, "min_px": 44}
  ],
  "hold_after_s": 0.8,
  "max_focus": 2,
  "rubric": ["Does the point of light come out of the AI, pass through the person and leave, with all three stages clearly visible"]
}
```

Sample moments: 51.25 + 0.5 × 1.319 + 0.3 = 52.21 seconds (pops up at 51.75 seconds, settles at 52.13 seconds); adding 0.8 seconds gives 53.01 seconds; the shot starts to fade out at 52.92 seconds, when the opacity is about 0.95.

## Implementation skeleton

```js
// A point of light passes through a person. VARIANT: "cinematic" (lines 4–6 of the original film) / "flat" (lines 20–21 of the original film, cream background)
const VARIANT = "cinematic";
const LN = VARIANT === "flat" ? [20, 21] : [4, 5, 6];
const L1 = LN[0], L2 = LN[1], L3 = LN[2] || LN[1];
const DP = { dot0: [250, 560], dotR: 14, py: 640, ps: 1.2 };
const dpChest = (px, py, s) => [px, py + 120 * s];   // same formula as the vessel / glow of personFront

// A stream of light points: release one every `every` seconds, crossing at `speed` pixels/second; alphaOf(x) sets the fade in and out
function dpStream(t, o) {
  const { t0, t1, every, speed, x0, xEnd, y, amp, freq, r, solid, alphaOf } = o;
  for (let k = 0; ; k++) {
    const ts = t0 + k * every;
    if (ts > t1 || ts > t) break;
    const x = x0 + (t - ts) * speed; if (x > xEnd) continue;
    const yy = y + Math.sin(k * freq) * amp, al = alphaOf(x), rr = r(k);
    if (al <= 0.002) continue;
    if (solid) K.alpha(al, () => { ctx.fillStyle = solid; ctx.beginPath(); ctx.arc(x, yy, rr, 0, K.TAU); ctx.fill(); });
    else K.glowDot(x, yy, rr, al);
  }
}
function dpCinematic(t) {
  K.vgrad(["#121C27", "#0E151D"]); K.radial(960, 520, 900, "rgba(70,95,125,0.25)", 1);
  const away = K.ease.eIOC(K.inv(S(L2) - 0.2, S(L2) + 0.5, t)) * (1 - K.ease.eIOC(K.inv(S(L3) - 0.3, S(L3) + 0.4, t)));
  const px = K.lerp(960, 600, away), [, cy] = dpChest(px, DP.py, DP.ps);
  K.personFront(px, DP.py, DP.ps, { skin: "#C3C9D1", hair: "#232C36", body: "#33404E", mouth: -0.55, ldy: 6, brow: 0.8,
    vessel: 0.5 + 0.2 * Math.sin(t * 2.2), alpha: K.ease.eOC(K.inv(S(L1) - 0.3, S(L1) + 0.6, t)) });
  // First point of light: the handover point from screen-to-dot
  const d0 = S(L1) - 0.4, d1 = S(L1) + 3.0;
  if (t >= d0 && t <= d1 + 0.4) {
    const x = K.lerp(DP.dot0[0], 1760, K.inv(d0, d1, t)), y = K.lerp(DP.dot0[1], cy, K.ease.eIOC(K.inv(d0, d0 + 1.2, t)));
    const al = K.clamp((1650 - x) / 300, 0, 1);
    K.glowDot(x, y, DP.dotR, al); K.rec("asset", { id: "ui.answerDot", x, y, alpha: al });
  }
  // Week 2: calendar page flip + ghost bubble
  const ca = K.ease.eOC(K.inv(S(L2) + 0.1, S(L2) + 0.5, t)) * (1 - K.inv(S(L3) - 0.3, S(L3) + 0.2, t));
  if (ca > 0.002) {
    const fp = K.inv(S(L2) + 0.6, S(L2) + 1.1, t), sy = Math.max(0.02, Math.abs(Math.cos(fp * Math.PI)));
    K.alpha(ca, () => {
      ctx.save(); ctx.translate(1370, 400); ctx.scale(1, sy); ctx.translate(-1370, -400);
      K.rr(1190, 240, 360, 320, 18, "#F3EEE6", { shadow: 0.8 });
      K.rr(1190, 240, 360, 76, [18, 18, 0, 0], K.col("accent", "#D97A1C"));
      K.text(fp < 0.5 ? "Week 1" : "Week 2", 1370, 440, { size: 76, weight: 900, color: "#1C2B3A", role: sy < 0.95 ? "texture" : "text" });
      ctx.restore();
    });
    const gb = K.pop(t, S(L2) + 1.7), bb = K.pop(t, S(L2) + 2.0);
    K.ui.bubble(1168, 596, 420, 96, "Same question", { tail: 1260, alpha: gb.a * 0.3 * ca, sc: gb.s, size: 44, color: "#1C2B3A" });
    K.ui.bubble(1150, 610, 420, 96, "Same question", { tail: 1240, alpha: bb.a * ca, sc: bb.s, size: 44, color: "#1C2B3A" });
  }
  // The answer comes fast and goes fast
  dpStream(t, { t0: S(L3) + 0.2, t1: E(L3) + 0.3, every: 0.13, speed: 760, x0: 120, xEnd: 1850, y: cy, amp: 70, freq: 1.9,
    r: k => 9 + (k % 3) * 2, alphaOf: x => K.clamp((1700 - x) / 320, 0, 1) * K.clamp((x - 120) / 120, 0, 1) });
  K.vignette(0.6);
}
function dpFlat(t) {
  K.fill(C.bg);
  const ax = 330, ay = 520, px = 1000, pa = K.pop(t, S(L1) - 0.1, 0.38, 0.6);
  K.scaled(ax, ay, pa.s, () => {
    K.rr(ax - 80, ay - 80, 160, 160, 36, K.col("navy", C.ink), { alpha: pa.a, shadow: 0.6 });
    K.text("AI", ax, ay + 3, { size: 64, weight: 800, color: K.col("cream", "#F7F3E8"), alpha: pa.a });
  });
  K.alpha(pa.a, () => {                       // Hollow stick-figure outline (stroke only, no text)
    const r = 78, y = ay + 10; ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(px, y - r * 0.95, r, 0, K.TAU); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px - r * 1.8, y + r * 2.0); ctx.quadraticCurveTo(px - r * 1.8, y + r * 0.3, px, y + r * 0.3);
    ctx.quadraticCurveTo(px + r * 1.8, y + r * 0.3, px + r * 1.8, y + r * 2.0); ctx.stroke(); ctx.restore();
  });
  K.text("You", px, ay + 250, { size: 46, weight: 900, color: C.ink, alpha: pa.a });
  K.alpha(pa.a, () => dpStream(t, { t0: S(L1) + 0.15, t1: E(L2) + 1.2, every: 0.1, speed: 1000, x0: ax + 100, xEnd: 1860,
    y: ay - 20, amp: 70, freq: 1.7, r: () => 11, solid: K.col("accent", "#D97A1C"), alphaOf: x => K.clamp((1780 - x) / 300, 0, 1) }));
  const p2 = K.pop(t, S(L2) + 0.5, 0.38, 0.6);
  K.scaled(1560, 330, p2.s, () => K.text("Passed through you", 1560, 330, { size: 52, weight: 900, color: K.col("accent", "#D97A1C"), alpha: p2.a }));
  K.arrow(1430, 390, 1700, 390, K.col("accent", "#D97A1C"), { alpha: p2.a, p: K.ease.eOC(K.inv(S(L2) + 0.6, S(L2) + 1.0, t)) });
}

const DP_WIN = VARIANT === "flat" ? { s: S(L1) - 0.65, e: E(L2) + 0.73, fi: 0.42, fo: 0.38 }
                                  : { s: S(L1) - 0.5, e: E(L3) + 1.3, fi: 0.3, fo: 1.1 };
SHOTS.push({
  id: VARIANT === "flat" ? "S08" : "S02", ...DP_WIN,
  draw: (t, a) => K.alpha(a, () => (VARIANT === "flat" ? dpFlat : dpCinematic)(t)),
});
```
