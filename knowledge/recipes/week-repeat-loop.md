---
title: "Recipe card · week-repeat-loop: The same process chain, two weeks in a row"
date: 2026-11-01T01:57:40+08:00
lastmod: 2026-11-01T09:08:08+08:00
tags: [ai-dlc, reference]
status: draft
---

# week-repeat-loop: The same process chain, two weeks in a row

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Updated for form-first v1.0: added the "Applicable forms" and "Engine" rows to the property table; added the version table |

| Property | Value |
|---|---|
| Name | week-repeat-loop (the same process chain, two weeks in a row) |
| One-liner | A row for "Week 1" pops up with a process chain (problem -> ask AI -> get answer); "Week 2" runs exactly the same chain again below it, and a chip "↺ Asking from zero again" is added at the end of the line |
| Applicable intents | I08 timeline, time and progress (primary, "a week later, nothing has changed"); I05 causal, cause chain and process (one chain of 3 nodes) |
| Applicable worlds | flat-infographic, brand-beat (primary, verified); whiteboard-doodle can use three stations on a horizon instead (not yet implemented, see doodle-draw-on) |
| Applicable forms | Group B: timeline-chronicle, before-after, concept-explainer |
| Engine | both (the skeleton is canvas-kit; layout, timing and parameters can be copied as they are, and a HyperFrames-native film rewrites it in a sub-composition with HTML/CSS + GSAP following the parameter table) |
| Duration | 2 narration lines, about 4-5 s; after the final capsule settles, hold >= 0.8 s |
| Energy | Low to Medium |
| Status | Verified |
| Reference implementation | `series1-verify-60s/index.html` -> `sceneWeek`, `chip` (a node card of fixed size 300×100), `arrow` |
| Borrowed from | video-shotcraft `shots/ui-entrance/list-reveal.md` (the relation between per-item stagger and the single-item window: the window must be longer than the interval for neighboring items to connect into a string) (Apache-2.0) |

## Composition

- Far: cream background, no camera movement.
- Two rows, aligned top to bottom: row 1 at y = 380, row 2 at y = 640. At the far left of each row is the week label (x = 200, 42px/900, left-aligned); the week label of row 2 uses the accent color.
- Three node cards per row, left edges at x = 480 / 900 / 1320, width 300, height 100, corner radius 22. The middle one ("Ask AI") uses a dark base with light text, and the other two are white with a soft shadow. Text 40px/900, centered.
- Gray arrows between nodes (from the right edge of the previous card + 18 to the left edge of the next card − 18).
- Bottom right: a light-orange capsule "↺ Asking from zero again", centered at (1490, 792), 360×64.
- Key point: the column positions of the two rows are exactly the same. The viewer reads "one more time" from the fact that the two rows look exactly alike; the second row must not be offset and must not change any word.

## Timeline

The numbers in brackets are the line numbers in the original `series1-verify-60s` (line 10 "What matters more is the next week —", line 11 "The same kind of issue, and again we ask AI from zero.").

| Moment | What happens |
|---|---|
| S(1) − 0.45 | The camera pushes in (final film: a 150px push in from the right + fade-in, 0.42 s) |
| S(1) + 0.1 (original line 10) | "Week 1" fades in; the node cards pop up in turn at S(1) + 0.25, +0.43, +0.61 (0.18 s apart) |
| 0.1 s after the k-th node pops up | The k-th arrow grows over 0.3 s (the original uses +0.25 + k × 0.2 in both rows, see pitfall 4) |
| S(2) + 0.05 (original line 11) | "Week 2" fades in; the node cards pop up in turn at +0.20, +0.52, +0.84 (0.32 s apart, slower than row 1) |
| S(2) + D(2) × 0.55 (S(2) + 1.3 in the original) | The capsule "↺ Asking from zero again" pops up |
| >= 0.8 s after the capsule settles | Still, then the push out |

The interval in row 2 is longer than in row 1 (0.32 against 0.18 s), which is the value in the final film's code: row 1 is "setting the background" and spreads out quickly; the narration for row 2 is saying "the same kind of issue, and again …", so it slows down for the viewer to match the cells with row 1 one by one.

## Parameters

| Parameter | Default | Feel when adjusting |
|---|---|---|
| Row positions | y = 380 / 640 | With row spacing < 200 the arrows and the cards of the next row crowd; > 300 and the eye cannot match the two rows |
| Node card | 300×100, corner radius 22, column left edges 480 / 900 / 1320 | With 4 nodes reduce the card width to 240 and the column spacing to 330; with more than 4 use fx-04-scroll-story |
| Row 1 interval | 0.18 s | Background setting, fast |
| Row 2 interval | 0.32 s | For a sense of urgency, "faster and faster", reverse it (row 2 at 0.12 s); the meaning becomes "more practiced this time" |
| Node pop | `K.pop` 0.38 s, from 0.6× | Use this same setting for the flat-style cards in one film |
| Arrow | `C.faint`, 4px, 0.3 s `eOC` | Arrows are gray so they do not compete with the nodes |
| Capsule moment | S(2) + D(2) × 0.55 | S(2) + 1.3 in the original settles too late, see pitfall 3 |
| Capsule font size | 32px (30px in the original) | Q11 secondary text >= 32px |

## Known pitfalls

1. **"↺" is not in the starter's font subset.** `video-dlc/starter/tools/fetch_fonts.py` only collects characters from U+2E80 up, plus a string of ASCII and Chinese punctuation; "↺" (U+21BA) and "✓" (U+2713) are both outside that range. `series1-verify-60s` can display them because its own `fetch_fonts.py` adds `"0123456789↺✓"` by hand. Before using it, add it to the supplementary string in fetch_fonts, or draw a turn-back arrow with `K.arrow` instead.
2. `K.ui.chip` is a capsule whose width is computed from the text width, so it cannot make equal-width aligned nodes. Lay the node cards out yourself with `K.ui.card` plus `K.text` (`node` in the skeleton).
3. In the original film the capsule pops up at S(2) + 1.3 (26.55 s) and settles at 27.05 s, and the scene starts to push out at 27.52 s, so it holds only about 0.5 s (R1 requires >= 1 s). The skeleton moves the capsule up to D(2) × 0.55 and extends the end of the shot to E(2) + 0.9; in the original there is only a 0.55 s gap between lines 11 and 12, so extending the shot end overlaps the next shot's push-in; the editor must confirm this, or add `"gap": 0.5` to line 12 in `script.json`.
4. The arrow timing in row 2 reused the 0.2 s interval of row 1 while the nodes have a 0.32 s interval: the 2nd arrow grows into an empty slot before the node has popped up (about 0.1 s). In the skeleton the arrow timing follows the interval of its own row.
5. The week label "Week 1" contains a space. `must_show` strips all whitespace before comparing, so writing "Week 1" or "Week1" in the contract both match.
6. The persuasiveness of this card rests entirely on "exactly the same". If row 2 changes one word (for example "Ask AI" to "Ask AI again"), the viewer starts comparing the differences and no longer reads the repetition.

## Shot contract example

```json
{
  "id": "S03",
  "lines": [10, 11],
  "owner": "motion-designer",
  "intent": "timeline",
  "recipe": "week-repeat-loop",
  "fallback_recipes": ["fx-14-stagger"],
  "camera": {"move": "static"},
  "transition_out": "push-slide",
  "energy": [2, 3],
  "must_show": [
    {"text": "Week 1", "at_line": 10, "frac": 0, "within_s": 0.7, "min_px": 40},
    {"text": "Week 2", "at_line": 11, "frac": 0, "within_s": 0.7, "min_px": 40},
    {"text": "Asking from zero again", "at_line": 11, "frac": 0.55, "within_s": 0.5, "min_px": 32}
  ],
  "hold_after_s": 0.8,
  "max_focus": 1,
  "rubric": ["When the second row comes out, can you see at a glance that it is exactly the same as the previous row?"]
}
```

On the original timeline: "Week 1" at 23.5 + 0.7 = 24.2 s; "Week 2" at 25.25 + 0.7 = 25.95 s; the capsule at 25.25 + 2.203 × 0.55 + 0.5 ≈ 26.96 s, and the hold check at 27.76 s. With the skeleton's shot end (E(2) + 0.9 = 28.35 s, leaving at 27.97 s) it passes; with the original's shot end (27.9 s, pushing out from 27.52 s) it would be stopped.

## Implementation skeleton

```js
// week-repeat-loop: L1 is the Week 1 line, L2 the Week 2 line (original lines 10 and 11)
const L1 = 10, L2 = 11;
const WK = {
  cols: [480, 900, 1320], cw: 300, ch: 100,
  rows: [{ label: "Week 1", line: L1, y: 380, lead: 0.1, gap: 0.18 },
         { label: "Week 2", line: L2, y: 640, lead: 0.05, gap: 0.32 }],
  nodes: ["Same issue", "Ask AI", "Get answer"], dark: 1,
  pill: { s: "↺ Asking from zero again", x: 1490, y: 792, w: 360, h: 64, at: 0.55 },
};
const SOFT = K.col("accentSoft", "#F6E3CD"), NAVY = K.col("navy", C.ink);

// Fixed-width node card (the final film's chip)
function node(x, y, label, p, dark) {
  K.scaled(x + WK.cw / 2, y, p.s, () => {
    K.ui.card(x, y - WK.ch / 2, WK.cw, WK.ch, { r: 22, fill: dark ? NAVY : C.surface, shadow: dark ? 0 : 0.5, alpha: p.a });
    K.text(label, x + WK.cw / 2, y + 2, { size: 40, weight: 900, color: dark ? C.cream : C.ink, alpha: p.a });
  });
}

SHOTS.push({
  id: "S03", s: S(L1) - 0.45, e: E(L2) + 0.9, fi: 0.42, fo: 0.38,
  draw: (t, a) => K.alpha(a, () => {
    K.fill(C.bg);
    K.vignette(0.06);
    WK.rows.forEach((r, ri) => {
      const base = S(r.line) + r.lead;
      const pl = K.pop(t, base, 0.38, 0.6);
      K.text(r.label, 200, r.y + 2, { size: 42, weight: 900, align: "left", color: ri ? C.accent : C.ink, alpha: pl.a });
      WK.nodes.forEach((lab, k) => {
        const p = K.pop(t, base + 0.15 + k * r.gap, 0.38, 0.6);
        if (p.a > 0) node(WK.cols[k], r.y, lab, p, k === WK.dark);
        if (k < WK.nodes.length - 1) {
          const t0 = base + 0.25 + k * r.gap;                           // the arrow follows the interval of its own row
          K.arrow(WK.cols[k] + WK.cw + 18, r.y, WK.cols[k + 1] - 18, r.y, C.faint,
            { alpha: p.a, p: K.ease.eOC(K.inv(t0, t0 + 0.3, t)) });
        }
      });
    });
    const P = WK.pill, pp = K.pop(t, S(L2) + D(L2) * P.at, 0.38, 0.6);
    if (pp.a > 0) K.scaled(P.x, P.y, pp.s, () => {
      K.rr(P.x - P.w / 2, P.y - P.h / 2, P.w, P.h, P.h / 2, SOFT, { alpha: pp.a });
      K.text(P.s, P.x, P.y + 1, { size: 32, weight: 900, color: C.accent, alpha: pp.a });
    });
  }),
});
```

A W1-W4 timeline is another use: one row of 4 nodes hung on a `K.ui.progress` line, lighting up the week being discussed (the node switches to a `C.accent` outline). Not verified in a final film; suggested value, to be tested.
