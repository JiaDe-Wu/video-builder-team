---
title: "Recipe card · fx-15-lift: Hover lift"
date: 2026-11-01T01:58:27+08:00
lastmod: 2026-11-01T09:08:08+08:00
tags: [ai-dlc, reference]
status: draft
---

# fx-15-lift: Hover lift

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Changed for form-first v1.0: added the "Applicable forms" and "Engine" rows to the property table; added the version table |

| Property | Value |
|---|---|
| Name | fx-15-lift (hover lift) |
| One-liner | The named card lifts 14px, scales up 3.5% and its shadow deepens, while the other cards dim to 65%, meaning "this one". Whichever card the narration reaches is the one that lifts |
| Applicable intents | I04 Contrast (the chosen side), I06 List (light up each item as the narration reaches it; primary), I09 Division of labor and roles (naming one role) |
| Applicable worlds | launch-keynote, brand-beat, flat-infographic (primary); not for cinematic-story or realistic-drama (a narrative film has no "card" interface language); not for whiteboard-doodle (a whiteboard uses circling or ticking) |
| Applicable forms | ui-walkthrough (Group C), launch-reveal (Group D), before-after (Group B), list-countdown (Group B) |
| Engine | both (the skeleton is canvas-kit; layout, timing and parameters can be copied as they are; a native HyperFrames film rewrites it in a sub-composition with HTML/CSS + GSAP following the parameter table) |
| Duration | Lift 0.45 s; hold until the narration for this item ends; return 0.35 s |
| Energy | Low |
| Status | Sample-verified |
| Reference implementation | `sample-gallery/index.html` → `demos` segment 15 (comment `// 15 hover lift`); `video-dlc/kit/kit.js` → `K.fx.lift` (the cursor uses `K.fx.cursorPath`, `K.fx.drawCursor`) |
| Borrowed from | video-shotcraft `shots/opening/spotlight-hero-card.md` (the shadow must grow with height, and its direction must match the light source), `shots/ui-entrance/card-stack.md` (a pull-out of <40px does not read as selected) (Apache-2.0) |

## Composition

- Far: the world background.
- Middle: 2–4 cards of the same size side by side. The sample film uses three cards of 400×380, x = 330 + k × 440, y = 360, with one title line at the top left inside each card (40px, weight 900).
- The named card: lifts, scales up, shadow deepens. In a dark-stage world (LK) add a ring of accent-color stroke (sample film: `accent2`, opacity 0.6 × lift progress), because a shadow is almost invisible on a dark stage.
- The other cards: the whole card (including its text) is dimmed to 65% opacity.
- Optional: a virtual cursor moves onto the card first, then the card lifts (what the sample film does). Use a cursor only when the film itself is about "interface operation".
- Focus: the card that has lifted, only one.

## Timeline

Item-by-item lighting: lines 1, 2, 3 of this shot each name one card.

| Moment | What happens |
|---|---|
| S(1) − 0.2 | The shot fades in, the three cards are already in place (enter them with fx-14 or fx-16) |
| S(k) + 0.05 | Card k starts to lift, reaches position in 0.45 s; the other cards dim in sync |
| S(k+1) − 0.1 | Card k starts to return (`out`), finishes in 0.35 s; the next card starts to lift at the same time |
| Last card | No `out`; hold until the shot ends; after it settles, wait ≥1 s before cutting |

The sample film is a single naming: the cursor arrives on the card at s + 1.0, the card lifts at s + 1.05 and holds to the end of the segment.

## Parameters

| Parameter | Default | Feel when adjusting |
|---|---|---|
| `dur` (lift duration) | 0.45 (kit default) | <0.3 reads as a jump; >0.7 drags |
| `out` (moment the return starts) | `Infinity` (kit default, no return) | For item-by-item lighting write it as "next line's start − 0.1" |
| Lift amount | 14px (hard-coded) | Only a "hover" magnitude; for a "pulled out" effect multiply `p` by 40–72px yourself (pitfall 1) |
| Scale up | 3.5% (hard-coded) | Together with the lift it gives a sense of volume |
| Shadow | 0.6 → 1.5 (hard-coded; corresponds to `shadowBlur` 26 → 66px, `shadowOffsetY` 8 → 21px) | Enough on a light background; invisible on a dark stage, so add a stroke |
| Dim the other cards | to 65% (sample film) | Without dimming the lifted card does not stand out enough; below 40% it looks like the lights going off, which is the job of the fx-02 spotlight |

## Known pitfalls

1. **The amount is hard-coded.** `K.fx.lift` returns `{ dy: −14p, s: 1 + 0.035p, shadow: 0.6 + 0.9p, p }` and has no amount parameter. For a stronger effect, multiply the returned `p` yourself, e.g. `dy = −48 * L.p`.
2. **`lift` only computes, it does not draw.** You have to wrap the card center with `K.scaled` using `s`, add `dy` to the card's y, and pass `shadow` to `K.ui.card` or `K.rr`. If the scale center is not the card center, the card drifts toward the top left.
3. **`out` is the moment the return starts, not the moment it ends.** The return runs 0.35 s with `eIQ` (hard-coded). For item-by-item lighting, the previous card's `out` must be about 0.1 s earlier than the next card's start, so two cards are never lifted at once during the hand-over.
4. **Text on a dimmed card cannot go into the contract.** In the sample film's frame at 51.6 s, the titles of the two un-named cards have opacity 0.65; their `alpha` in the frame log is <0.85, so a `must_show` on them always fails. The contract lists only the text on the named card.
5. In a dark stage (LK) the shadow color is `rgba(0,0,0,0.6)`, which is almost invisible on a `#0E0F11` background, so the lift is left with only the 3.5% scale-up. The sample film makes up for it with an accent-color stroke; always add the stroke on a dark stage.
6. The lift is hard-coded to `eOC` and does not read the world's `ease_in`; if FI or BB want a rebound, replace `p` with a progress computed from `K.pop` (suggested value, to be tested).
7. When used together with the fx-02 spotlight, lift the card 0.1 s after the spotlight locks on; if both start at the same moment, the viewer cannot tell whether the light or the card is moving.

## Shot contract example

```json
{
  "id": "S10",
  "lines": [17, 18, 19],
  "owner": "motion-designer",
  "intent": "list",
  "recipe": "fx-15-lift",
  "fallback_recipes": ["fx-01-edge-glow"],
  "camera": {"move": "static"},
  "transition_out": "hard-cut",
  "energy": [1, 2],
  "must_show": [
    {"text": "Realistic Drama", "at_line": 17, "frac": 0.5, "within_s": 0.3, "min_px": 40},
    {"text": "Cinematic Story", "at_line": 18, "frac": 0.5, "within_s": 0.3, "min_px": 40},
    {"text": "Flat Infographic", "at_line": 19, "frac": 0.5, "within_s": 0.3, "min_px": 40}
  ],
  "max_focus": 1,
  "rubric": ["When the narration names a card, does exactly that card lift?", "Can you still see the lifted card on a dark stage?"]
}
```

The three samplings each fall in the middle of their line, when that card is lifted and at opacity 1. `hold_after_s` is not written here: it applies to every `must_show` of the shot, and the cards for items 1 and 2 are dimmed when the next line starts, so writing it would always fail.

## Implementation skeleton

```js
// fx-15 hover lift: three cards, lines 1/2/3 each name one card. Change L1–L3 to the line ids of this shot's narration in timeline.json
const L1 = 17, L2 = 18, L3 = 19;
const LF = { names: ["Realistic Drama", "Cinematic Story", "Flat Infographic"], lines: [L1, L2, L3], w: 400, h: 380, gap: 40, y: 360, dim: 0.35, liftPx: 14 };

SHOTS.push({
  id: "S10", s: S(L1) - 0.2, e: E(L3) + 1.2, fi: 0.3, fo: 0.3,
  draw: (t, a) => K.alpha(a, () => {
    K.vgrad([K.col("bg0", C.bg), C.bg, K.col("bg2", C.bg)]);
    const n = LF.names.length, x0 = 960 - (n * LF.w + (n - 1) * LF.gap) / 2, r = K.T.radius || 22;
    const dark = ["launch-keynote", "cinematic-story", "realistic-drama"].includes(K.T.id);
    const lifts = LF.lines.map((id, k) => K.fx.lift(t, S(id) + 0.05, { out: k + 1 < n ? S(LF.lines[k + 1]) - 0.1 : Infinity }));
    const pMax = Math.max(...lifts.map(l => l.p));
    LF.names.forEach((name, k) => {
      const L = lifts[k], x = x0 + k * (LF.w + LF.gap);
      const al = 1 - LF.dim * Math.max(0, pMax - L.p);
      const dy = -LF.liftPx * L.p;                            // for a "pulled out" look raise liftPx to 40–72
      K.scaled(x + LF.w / 2, LF.y + LF.h / 2, L.s, () => {
        K.ui.card(x, LF.y + dy, LF.w, LF.h, { alpha: al, r, shadow: L.shadow });
        if (dark && L.p > 0.01) K.rr(x, LF.y + dy, LF.w, LF.h, r, null, { stroke: K.col("accent2", C.accent), lw: 2, alpha: 0.6 * L.p });
        K.text(name, x + 36, LF.y + dy + 80, { size: 40, weight: 900, color: C.ink, align: "left", alpha: al });
      });
    });
  }),
});
```
