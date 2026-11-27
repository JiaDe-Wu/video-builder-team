---
title: "Recipe card · final-two-dots-card: Closing two points of light"
date: 2026-11-01T02:03:59+08:00
lastmod: 2026-11-01T09:26:48+08:00
tags: [ai-dlc, reference]
status: draft
---

# final-two-dots-card: Closing two points of light

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Updated for form-first v1.0: property table gets the "Applicable forms" and "Engine" rows; version table added; intensity converted to the 0–5 scale (`craft-playbook.md` 3.0) |

| Property | Value |
|---|---|
| Name | final-two-dots-card (closing two points of light) |
| One-liner | On a warm white background one point of light splits into two side by side (a dark one for the person, an orange one for the AI) and they breathe gently; the final invitation lands below, going from faint to solid, the small signature text comes last, and the picture holds |
| Applicable intents | I15 cta (main) |
| Applicable worlds | cinematic-story (main use); brand-beat (usable: use `bg` for the background and change the large text to sans 900, because brand-beat has no serif weight loaded) |
| Applicable forms | Group A: first-person-monologue |
| Engine | canvas-kit (per-pixel effects: glow, particles, gradient light, characters drawn on canvas; a HyperFrames-native film puts it into a sub-composition as one canvas layer) |
| Duration | 1 line (line 21 of the original film, 2.0 seconds) + a still frame of 2.6 seconds after the line; the shot runs from 110.7 seconds to the end of the film at 116.2 seconds, about 5.5 seconds |
| Energy | Medium ("resolute", intensity 3, 2 below the climax; 0–5 scale, marked 6 in v0.2) |
| Status | Verified |
| Reference implementation | `series1-story-v2/index.html` → `scene9`; film length `DUR` (= E(21) + 2.6) |
| Borrowed from | video-shotcraft `shots/outro/logo-shrink-wordmark-lockup.md` (closes into "icon + main line + footnote": the footnote fades in as a whole line, not letter by letter, because it is a footnote and not the lead; the ending is followed by a still frame), `shots/typography/paper-title-card.md` (one emphasis word per sentence; two emphases mean none), Apache-2.0 |

## Composition

- Far: vertical gradient `#F7EADB → #F7F3E8`; a warm glow `rgba(255,206,150,0.55)` centered at (960, 420), radius 900.
- Middle: two points of light at y = 360. They start stacked at x = 960 and separate to 925 (`ink`, radius 18, halo 1.5×) and 995 (`accent`, radius 16, halo 3.2×), with a 60px thin line `rgba(217,122,28,0.5)` between them. Both points breathe together: radius × (1 + 0.06 sin(1.6 (t − S(1)))), period about 3.9 seconds. The dark one is the person and the orange one is the AI, consistent with the point-of-light motif of the whole film.
- Middle: the invitation line "Let it be your partner." in serif 900, 112px, at (960, 520); only "partner" uses `accent`. Width is about 23 characters × 58 ≈ 1330px, about 69% of the screen (near the upper edge of the 40–70% range for a quote line).
- Near: the small signature text, at (960, 660), sans 500, letter spacing 3, `sub` grey; 26px in the original film, changed to 32px (see known pitfall 1).
- Focus: the two points → the invitation line → the signature. The last emphasis word of the film is "partner", the same color and the same word as the "partner" in the second line of the previous shot, so the two echo each other. Line 21 has no subtitle.

## Timeline

Line 1 of this shot = line 21 of the original film, "Let it be your partner."

| Time | What happens |
|---|---|
| S(1) − 0.9 | Fades in over 0.8 seconds, crossing with constellation-pullback |
| S(1) − 0.5 → + 0.5 | One point splits into two (eOC) and the thin line appears at the same time; by the time the narration says "your partner" the two points are already side by side |
| S(1) → + 0.9 | The invitation line goes from faint to solid (opacity 0 → 1, blur 12px → 0) |
| S(1) + 1.2 → + 2.0 | The small signature text fades in |
| E(1) → E(1) + 2.6 (end of film) | Still frame; only the two points breathe. From the invitation line being fully sharp (S(1) + 0.9) to the end of the film is about 3.7 seconds of stillness |
| End of film | No fade to black: leave a 3-second still frame at the end so the presenter on stage can pick up. A version screened on its own gets an extra 1.5–2.5 second fade to black |

## Parameters

| Parameter | Default | How it feels when adjusted |
|---|---|---|
| Separation distance | 960 → 925 / 995 (70px in total) | <40px reads as one point; >120px reads as two unrelated points |
| Separation duration | 1.0 seconds, across the start of the line (S − 0.5 → S + 0.5) | If they separate only after the narration says "partner", the picture trails the narration |
| Breathing | ±6%, period 3.9 seconds (`sin(1.6t)`) | The only motion in the still frame; >10% looks like a heartbeat effect |
| Invitation line | 112px serif 900, faint to solid in 0.9 seconds, blur 12px | Blur should not exceed about 12% of the font size (shotcraft blur-slide) |
| Signature | 32px (26px in the original film), letter spacing 3, fades in over 0.8 seconds | Q11: the closing signature or call to action is the last line in the film that should be small |
| Still frame after the line | >=3 seconds (3.7 seconds in the original film) | Film length = E(last line) + 2.6, set in `duration` of `timeline.json` |

## Known pitfalls

1. The signature was 26px in the original film, below the 32px for auxiliary text (`craft-playbook.md` section 2 (text), Q11). With `text_min_px: 32` in film.json it would be rejected; the skeleton uses 32px.
2. **`K.runs` writes one log record per segment**: "Let it be your / partner / ." is 3 records of text >=64px, so write `max_focus` 3 in the contract; write `must_show` by segment, because the whole sentence is not found.
3. Text that must be read during the still frame must be fully still: the breathing acts only on the two points; do not wrap the large text in the breathing scale, or the text trembles and its height changes.
4. The halo of `K.glowDot` is hard-coded warm orange: the dark person point also gets a ring of warm light. The original film is the same, looks like "being lit up", and is kept.
5. When the film does not fade to black, the last frame is the picture the player freezes on. Breathing uses `sin`, so the point size in the last frame depends on the film length; look at the last frame after changing the film length.
6. brand-beat has no serif weight loaded (`weights.serif` in `brand-beat.json` is an empty array), so `family: "serif"` falls back to a system serif. In the BB version change to sans 900.
7. The signature must not contain a company name, product name or real person's name; write only a team name or a topic.
8. `hold_after_s` applies to every `must_show` of the shot: the signature finishes fading in at 113.6 seconds, plus 2.5 seconds gives 116.1 seconds, close to the film end at 116.2 seconds. Writing 3.0 would reach 116.6 seconds, beyond the film length: `sampleTimes` does not sample outside the film length, and the hold check uses the nearest sample point instead (measured at 115.5 seconds, which happens to pass), so it does not really check up to the end of the film.
9. Porting from a finished film: `T(s, x, y, { fam: SERIF })` → `K.text(s, x, y, { family: "serif" })`; `runs(parts, x, y, common)` → `K.runs(parts, x, y, common)` (README section 4).

## Shot contract example

```json
{
  "id": "S09",
  "lines": [21],
  "owner": "motion-designer",
  "intent": "cta",
  "recipe": "final-two-dots-card",
  "fallback_recipes": ["slam-title-period"],
  "camera": {"move": "static"},
  "transition_out": "hard-cut",
  "energy": [3, 4],
  "must_show": [
    {"text": "Let it be your", "at_line": 21, "frac": 0, "within_s": 0.9, "min_px": 100},
    {"text": "partner", "at_line": 21, "frac": 0, "within_s": 0.9, "min_px": 100},
    {"text": "Series 1 · Verify what AI generates", "at_line": 21, "frac": 0, "within_s": 2.0, "min_px": 32}
  ],
  "hold_after_s": 2.5,
  "max_focus": 3,
  "rubric": ["Can the last frame serve as the backdrop for the presenter to pick up: text still, only the points breathing", "Is 'partner' the last emphasis in the film, and the only one in this frame", "Were the two points already side by side before the narration says 'partner'"]
}
```

Sample moments: the invitation line 111.6 + 0.9 = 112.5 seconds (just fully sharp); the signature 111.6 + 2.0 = 113.6 seconds (the fade-in has just finished; 32px is required, and the original 26px would fail). With `hold_after_s` 2.5 the moments are 115.0 and 116.1 seconds, both within the film length of 116.2 seconds. The signature on screen is "Series 1  ·  Verify what AI generates  ·  Stay curious"; the check removes spaces and then matches by containment, so writing the first half is enough. `transition_out` is `hard-cut`: the film stops on this frame; for a version screened on its own change it to `dip-to-dark`. Line 21 is in `subtitle.nosub` of film.json.

## Implementation skeleton

```js
// final-two-dots-card: two points of light breathe side by side, the final invitation lands, and the picture holds
// Change L1 to the id of the last line (21 in the original film); leave E(L1) + 2.6 in timeline.json for the film length
const L1 = 21;
const FD = {
  y: 360, split: 35,                      // the two points separate from 960 to 960 ± 35
  line: [{ s: "Let it be your " }, { s: "partner", hl: true }, { s: "." }],
  sign: "Series 1  ·  Verify what AI generates  ·  Stay curious",
  tail: 2.6,                              // seconds of still frame after the line
};
const fam = K.T.weights && K.T.weights.serif && K.T.weights.serif.length ? "serif" : "sans";

SHOTS.push({
  id: "S09", s: S(L1) - 0.9, e: E(L1) + FD.tail + 1, fi: 0.8, fo: 0.01,
  draw: (t, a) => K.alpha(a, () => {
    if (K.T.id === "brand-beat") K.fill(C.bg); else K.vgrad([[0, "#F7EADB"], [1, K.col("cream", "#F7F3E8")]]);
    K.radial(960, 420, 900, "rgba(255,206,150,0.55)", 1);
    // Two points of light: one splits into two and they breathe side by side (only the points breathe, the text does not move)
    const br = 1 + 0.06 * Math.sin((t - S(L1)) * 1.6), lp = K.ease.eOC(K.inv(S(L1) - 0.5, S(L1) + 0.5, t));
    K.seg(960 - 30, FD.y, 960 + 30, FD.y, "rgba(217,122,28,0.5)", 3, lp);
    K.glowDot(K.lerp(960, 960 - FD.split, lp), FD.y, 18 * br, 1, C.ink, 1.5);
    K.glowDot(K.lerp(960, 960 + FD.split, lp), FD.y, 16 * br, 1, C.accent, 3.2);
    // Invitation line: from faint to solid
    const p = K.ease.eOC(K.inv(S(L1), S(L1) + 0.9, t));
    K.runs(FD.line.map(q => ({ s: q.s, color: q.hl ? C.accent : C.ink })), 960, 520,
      { size: 112, weight: 900, family: fam, alpha: p, blur: (1 - p) * 12 });
    // Signature: comes last, 32px (26px in the original film is not enough)
    K.text(FD.sign, 960, 660, { size: 32, weight: 500, color: C.sub, spacing: 3, alpha: K.ease.eOC(K.inv(S(L1) + 1.2, S(L1) + 2.0, t)) });
  }),
});
// Subtitles: add L1 to the nosub of K.subtitles
```
