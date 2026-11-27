---
title: "Recipe card · dawn-statement: daybreak big line"
date: 2026-11-01T02:01:31+08:00
lastmod: 2026-11-01T09:26:48+08:00
tags: [ai-dlc, reference]
status: draft
---

# dawn-statement: daybreak big line

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Updated for form-first v1.0: property table gets the "Applicable forms" and "Engine" rows; version table added; intensity converted to the 0–5 scale (`craft-playbook.md` 3.0) |

| Property | Value |
|---|---|
| Name | dawn-statement (daybreak big line) |
| One-liner | In a daybreak picture a lead-in line comes first, the key line goes from faint to solid and lands in the middle; after enough hold it moves up and shrinks to make room for two explanation lines below, each with a small graphic on its left |
| Applicable intents | I14 quote (main); after the epiphany, two contrasting lines unpack the key line |
| Applicable worlds | cinematic-story (main use); realistic-drama (a variant where a word lights up on the glass, verified, `sample-e2e-opener` S04); brand-beat (usable: replace the sky with a cream background + warm light, and set the big text in sans 900, because brand-beat does not load a serif weight) |
| Applicable forms | Group A: first-person-monologue, character-fable |
| Engine | canvas-kit (per-pixel effects: glow, particles, gradient light, characters drawn on canvas; a HyperFrames-native film puts it into a sub-composition as one canvas layer) |
| Duration | 3 lines: lead-in 1.8 seconds + key line 1.4 seconds + explanation 6.5 seconds; the shot in the original is 94.2–106.9 seconds, about 12.7 seconds |
| Energy | High (climax of the film, intensity 5; 0–5 scale, v0.2 labeled it 9) |
| Status | Verified |
| Reference implementation | `series1-story-v2/index.html` → `scene7`, `dawnSky`; for the lines without subtitles see `NOSUB` in the same file |
| Borrowed from | video-shotcraft `shots/typography/blur-slide.md` (offset, blur and opacity on the same ease-out curve; blur no more than about 12% of the font size), `shots/typography/title-demote-to-label.md` (the big text first stands firm for one beat before it is demoted; without that beat viewers have not finished reading it before it runs away), Apache-2.0 |

## Composition

- Far: `dawnSky`. A vertical three-color gradient `#F4D3B4` (dawn0) → `#F7E9DA` (dawn1, stop at 0.55) → `#F7F3E8` (cream); the sun = warm light of radius 700 `rgba(255,206,150,0.75)` + a solid circle of radius 120 `#FFE6C4` (opacity 0.9), the circle center y rising from 840 to 720 with lift; below y = 800 a solid cream ground + a `rgba(28,43,58,0.10)` horizon line. Half of the sun is buried under the horizon.
- Middle:
  - Lead-in "In the age of AI, I wonder:" serif 500, 44px, `sub` gray, at (960, 300).
  - Key line "Slow is fast." serif 900, 160px, at (960, 470); "fast" in `accent` orange, the rest in `ink`. The text is about 960px wide and takes 50% of the picture (`craft-playbook.md` 4.1, key line 40–70%).
- Near (from line 3): the key line moves up to y 350 and shrinks to 120px, the lead-in moves up to y 200; below, two left-aligned lines with the text starting at x = 760, y = 560 / 680, 46px serif:
  - "What slows down: " (500, sub) + "each exchange with AI" (700, ink); on the left at x = 610 a small graphic: a small point of light walks back and forth between two dots (interaction).
  - "What speeds up: " (500, sub) + "my growth, and what I gain" (700, accent); on the left a curve that rises faster and faster, and a dot lights up at its end when it is drawn (growth).
- Focus: only one element enters at any moment. Lines 16–18 have no subtitles (they are in `NOSUB`); the text on the picture is the subtitle, so its height has to be sufficient.

## Timeline

Lines 1, 2, 3 of this shot = lines 16, 17, 18 of the original film.

| Time | What happens |
|---|---|
| S(1) − 1.0 | Fade in over 1.0 second, crossing with the previous shot, network-growth (dark to light) |
| S(1) − 1 → start of the first line of the next shot | lift 0 → 1: the sun rises 120px, across this shot and the next (`inv(S(16) − 1, S(19))` in the original) |
| S(1) → + 0.7 | The lead-in fades in (eOC) |
| S(2) − 0.05 → + 0.7 | The key line goes from faint to solid: opacity 0 → 1, blur 12 → 0px (eOC). Two piano notes land at S(2) + 0.05 and + 0.75 (`craft-playbook.md` 4.3) |
| S(2) + 0.7 → S(3) − 0.2 | The key line holds still. The original has only 1.2 seconds, which needs changing, see known pitfall 1 |
| S(3) − 0.2 → + 0.6 | The key line moves up 120px and shrinks from 160 to 120, the lead-in moves up 100px (eIOC, 0.8 seconds) |
| S(3) + 0.1 → + 0.8 | The first row "What slows down: …" fades in |
| FAST = S(3) + D(3)×0.52 | The second row fades in over 0.6 seconds, and the growth curve is drawn in 0.9 seconds. At 103.0 seconds in the original, as the narration says "what speeds up" |
| Last 0.7 seconds of the shot | Fade out, handing over to constellation-pullback |

## Parameters

| Parameter | Default | How it feels when adjusted |
|---|---|---|
| Key-line size | 160px, 120px after moving up | Below 100px it is no longer a key line |
| Faint to solid | 0.75 seconds, blur 12px → 0 | With blur over 12% of the font size the middle frames smear into a color block (shotcraft blur-slide) |
| Key-line hold (until the move up) | >=2.0 seconds (1.2 seconds in the original) | A line of intensity 5 holds 2–4 seconds (`craft-playbook.md` 3.4, 0–5 scale) |
| Move up | 0.8 seconds eIOC, Δy −120, font size ×0.75 | Stand firm first, then make room; a move up <0.5 seconds looks like being flicked away |
| Explanation rows | 46px, text left-aligned at x 760, row spacing 120 | The two rows start at the same point, so that "slow" and "fast" are one above the other |
| Second-row moment | D(3)×0.52 (as it says "what speeds up") | Set by the key word in the line, not by a fixed number of seconds |
| Interaction point of light | Back and forth between two dots, `sin(1.3t)`, radius 5 | Too fast looks like a loading animation |
| Growth curve | `y − u^2.6 × 70`, 0.9 seconds, 5px `accent` | The larger the exponent, the more it looks like "suddenly takes off at the end" |
| Sun rise | 120px, across two shots | When both shots use `dawnSky`, lift has to be computed as one curve, otherwise the sun jumps in the crossing |

## Known pitfalls

1. **The key-line hold is not long enough (needs changing)**: in the original the key line "Slow is fast." is fully clear at 98.2 seconds and starts moving up at 99.4 seconds, so it holds alone for about 1.2 seconds, below the rule "intensity 5 (9 in v0.2) holds 2–4 seconds" of `craft-playbook.md`. Hold = D(2) + gap before line 3 − 0.9 seconds. Two ways to fix it:
   - (a) Recommended: in `tools/script.json` raise the `gap` of line 3 to 1.6 seconds (about 0.73 seconds in the original); hold = 1.371 + 1.6 − 0.9 ≈ 2.1 seconds. The whole film gets 0.9 seconds longer; the composer re-pins the hit points of this section and leaves one more breath.
   - (b) Do not change the timeline: write it in this film's notes: `Violation: craft-playbook 3.4 intensity 5 holds 2–4 seconds | Location: S07 line 17 | Why: <one sentence> | Approved by: Director`.
   - The checks do not cover this one: `hold_after_s` only looks at "is the text still there", and after the move up the text is still there, so the original would pass even with `hold_after_s: 2.0`. How long it stood still can only be judged by the review rubric.
2. **`K.runs` logs one record per segment**: "Slow is / fast / ." is three records. A `must_show` with the whole sentence "Slow is fast." is never found; write it by segment ("Slow is", "fast"). `max_focus` also counts by segment: the key line alone counts as 3 places of large text >=64px, so write 3 in the contract.
3. A `must_show` for "fast" can also match other text that contains it (matching is by containment). In the Chinese original the single-character word for "fast" also matched the phrase "what speeds up" in the second row; in the English example above "fast" does not occur in the second row, but keep `min_px: 120` anyway so that any 46px text is excluded; `min_px` cannot be left out.
4. Serif weights: cinematic-story loads only 500/700/900 (`weights.serif` of `cinematic-story.json`); do not use 400 or 600. `weights.serif` of `brand-beat.json` is an empty array, so Noto Serif SC is not loaded at all and `family: "serif"` falls back to the system serif: for brand-beat use sans 900 instead, or ask the Art Director to add serif weights to the world.
5. The `blur` of `K.text` uses `ctx.filter = blur()`, which is re-rasterized every frame, so 160px text renders more slowly during the 0.75 seconds of faint-to-solid. Pass blur only during the entrance; `(1 − p) × 12` is 0 at p = 1, and the kit does not set the filter when blur <= 0.4, so it is unaffected after settling.
6. The parameter order of `K.runs` differs from the `runs` in the finished film: the film has `runs(parts, x, y, common)`, the kit has `K.runs(parts, x, y, common, align)` (README section 4).
7. The three-color gradient of `dawnSky` must be written as `K.vgrad([[0, …], [0.55, …], [1, …]])`; if you pass three color strings directly, the kit puts the middle stop at 0.5 and the colors near the horizon change.
8. The `K.radial` for the sun's warm light must be given an `rgba()` string; with a hex it draws a solid square (the end stays opaque).
9. No subtitles: both the `nosub` of `K.subtitles` and `subtitle.nosub` in `spec/film.json` must list these three lines, otherwise the big text and the subtitle duplicate each other. The no-subtitle lines of the original are 7, 16, 17, 18, 19, 20, 21.

## Shot contract example

`spec/film.json` must contain `"subtitle": {"min_px": 40, "nosub": [7, 16, 17, 18, 19, 20, 21]}`, so that the subtitle check skips these lines.

```json
{
  "id": "S07",
  "lines": [16, 17, 18],
  "owner": "motion-designer",
  "intent": "quote",
  "recipe": "dawn-statement",
  "fallback_recipes": ["slam-title-period"],
  "camera": {"move": "static"},
  "transition_out": "cross-dissolve",
  "energy": [5, 5],
  "must_show": [
    {"text": "In the age of AI, I wonder:", "at_line": 16, "frac": 0, "within_s": 0.7, "min_px": 40},
    {"text": "Slow is", "at_line": 17, "frac": 0, "within_s": 0.75, "min_px": 120},
    {"text": "fast", "at_line": 17, "frac": 0, "within_s": 0.75, "min_px": 120},
    {"text": "each exchange with AI", "at_line": 18, "frac": 0.2, "within_s": 0.6, "min_px": 44},
    {"text": "my growth, and what I gain", "at_line": 18, "frac": 0.52, "within_s": 0.8, "min_px": 44}
  ],
  "hold_after_s": 2.0,
  "max_focus": 3,
  "rubric": ["After \"Slow is fast.\" lands, does it make people stop (still >=2 seconds)", "When it moves up to make room, does it look like being flicked away", "Are \"slows\" and \"speeds\" in the two explanation rows aligned one above the other, so the contrast is seen at a glance"]
}
```

Sample moments: lead-in 95.2 + 0.7 = 95.9 seconds (the fade-in has just finished); key line 97.5 + 0.75 = 98.25 seconds (fully clear at 98.2 seconds), plus 2.0 seconds is 100.25 seconds, when the text has moved up but is still there at height 120, so the hold check passes; first row 99.6 + 0.2 × 6.458 + 0.6 = 101.49 seconds (faded in by 100.4 seconds); second row 99.6 + 0.52 × 6.458 + 0.8 = 103.76 seconds (faded in by 103.56 seconds), plus 2.0 seconds is 105.76 seconds, before this shot starts fading at 106.2 seconds.

## Implementation skeleton

```js
// dawn-statement: daybreak, the key line lands, then makes room for two explanation rows
// Change L1–L3 to the ids of the three lines of this shot (16, 17, 18 in the original); NEXT is the first line of the next shot (the sun keeps rising until then)
const L1 = 16, L2 = 17, L3 = 18, NEXT = 19;
const DW = {
  lead: "In the age of AI, I wonder:",
  hero: [{ s: "Slow is " }, { s: "fast", hl: true }, { s: "." }],
  rows: [["What slows down: ", "each exchange with AI"], ["What speeds up: ", "my growth, and what I gain"]],
  fastAt: 0.52,                  // where in line 3 the second row hangs (as it says "what speeds up")
  rise: () => S(L3) - 0.2,       // the key line starts moving up; hold = rise − (S(L2) + 0.7), must be >=2 seconds
};
const fam = K.T.weights && K.T.weights.serif && K.T.weights.serif.length ? "serif" : "sans";

function dawnSky(lift) {
  if (K.T.id === "brand-beat") { K.fill(C.bg); K.radial(960, K.lerp(820, 700, lift), 800, "rgba(255,206,150,0.45)", 1); return; }
  K.vgrad([[0, K.col("dawn0", "#F4D3B4")], [0.55, K.col("dawn1", "#F7E9DA")], [1, K.col("cream", "#F7F3E8")]]);
  K.radial(960, K.lerp(820, 700, lift), 700, "rgba(255,206,150,0.75)", 1);
  K.alpha(0.9, () => { ctx.fillStyle = "#FFE6C4"; ctx.beginPath(); ctx.arc(960, K.lerp(840, 720, lift), 120, 0, K.TAU); ctx.fill(); });
  ctx.fillStyle = K.col("cream", "#F7F3E8"); ctx.fillRect(0, 800, K.W, K.H - 800);
  K.seg(0, 800, K.W, 800, "rgba(28,43,58,0.10)", 2);
}

function statement(t) {
  dawnSky(K.inv(S(L1) - 1, S(NEXT), t));
  const up = K.ease.eIOC(K.inv(DW.rise(), DW.rise() + 0.8, t));
  K.text(DW.lead, 960, K.lerp(300, 200, up), { size: 44, weight: 500, family: fam, color: C.sub, alpha: K.ease.eOC(K.inv(S(L1), S(L1) + 0.7, t)) });
  const p = K.ease.eOC(K.inv(S(L2) - 0.05, S(L2) + 0.7, t));
  K.runs(DW.hero.map(h => ({ s: h.s, color: h.hl ? C.accent : C.ink })), 960, K.lerp(470, 350, up),
    { size: K.lerp(160, 120, up), weight: 900, family: fam, alpha: p, blur: (1 - p) * 12 });

  const vx = 610, tx = 760, FAST = S(L3) + D(L3) * DW.fastAt;
  const r1 = K.ease.eOC(K.inv(S(L3) + 0.1, S(L3) + 0.8, t)), r2 = K.ease.eOC(K.inv(FAST, FAST + 0.6, t));
  if (r1 > 0) {                                   // first row: a small point of light going back and forth between two dots = interaction
    const y = 560, ph = (Math.sin((t - S(L3)) * 1.3) + 1) / 2;
    K.glowDot(vx - 60, y, 12, r1, C.ink, 1.6); K.glowDot(vx + 60, y, 12, r1, C.accent, 2.4);
    K.seg(vx - 48, y, vx + 48, y, "rgba(28,43,58,0.25)", 3, r1);
    K.glowDot(K.lerp(vx - 48, vx + 48, ph), y, 5, r1, K.col("accent2", "#F2B66B"), 2);
    K.text(DW.rows[0][0], tx, y, { size: 46, weight: 500, family: fam, color: C.sub, align: "left", alpha: r1 });
    K.text(DW.rows[0][1], tx + K.measure(DW.rows[0][0], 46, 500, fam), y, { size: 46, weight: 700, family: fam, color: C.ink, align: "left", alpha: r1 });
  }
  if (r2 > 0) {                                   // second row: a curve rising faster and faster = growth
    const y = 680, k = K.ease.eOC(K.inv(FAST, FAST + 0.9, t));
    ctx.save(); ctx.globalAlpha *= r2; ctx.strokeStyle = C.accent; ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.beginPath();
    for (let i = 0; i <= 30; i++) { const u = (i / 30) * k, xx = vx - 70 + u * 140, yy = y + 30 - Math.pow(u, 2.6) * 70; i ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); }
    ctx.stroke(); ctx.restore();
    if (k > 0.95) K.glowDot(vx + 70, y - 40, 8, r2, C.accent, 2.4);
    K.text(DW.rows[1][0], tx, y, { size: 46, weight: 500, family: fam, color: C.sub, align: "left", alpha: r2 });
    K.text(DW.rows[1][1], tx + K.measure(DW.rows[1][0], 46, 500, fam), y, { size: 46, weight: 700, family: fam, color: C.accent, align: "left", alpha: r2 });
  }
}

SHOTS.push({
  id: "S07", s: S(L1) - 1.0, e: S(NEXT) - 0.2, fi: 1.0, fo: 0.7,
  draw: (t, a) => K.alpha(a, () => statement(t)),
});
// subtitles: in draw() call K.subtitles(t, TL.lines, { dur: DUR, nosub: new Set([L1, L2, L3]) })
```

## Measured record

- 2026-11-01, `sample-e2e-opener` S04 (realistic variant): the sky is not changed; on the same pane of glass the word "Evaluate" lights up (150px, 900, accent orange, glow 0.8, with an orange radial light behind it); the three questions before it first gather together and fade out. A bell tone lands on the word. Contract: `must_show` text height >= 90, `max_focus: 1`, hold 1 second, all passed.
