---
title: "Recipe card · checklist-verdicts: checklist items and verdict words"
date: 2026-11-01T01:55:35+08:00
lastmod: 2026-11-01T09:08:08+08:00
tags: [ai-dlc, reference]
status: draft
---

# checklist-verdicts: checklist items and verdict words

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Updated for form-first v1.0: property table gets the "Applicable forms" and "Engine" rows; version table added |

| Property | Value |
|---|---|
| Name | checklist-verdicts (checklist items and verdict words) |
| One-liner | One narration line pops up one checklist item; when the narration reaches the verdict word, an orange verdict word is added at the end of the line and a thin line grows under it |
| Applicable intents | I06 list, N points (main); can also do the "what should be done / what was done" version of I04 contrast |
| Applicable worlds | flat-infographic, brand-beat (main use, verified); whiteboard-doodle usable (the handwriting has to be drawn by hand, see known pitfall 4; to implement) |
| Applicable forms | Group B: list-countdown, concept-explainer, before-after |
| Engine | both (the skeleton is canvas-kit; layout, timing and parameters can be copied as they are; a HyperFrames-native film rewrites it in the sub-composition with HTML/CSS + GSAP from the parameter table); similar HyperFrames block: `mk-specs-list` |
| Duration | One line per item, 2–4 items; 5–9 seconds for the whole shot; hold >=1 second after the last verdict word has settled |
| Energy | Medium |
| Status | Verified |
| Reference implementation | `series1-verify-60s/index.html` → the `rows` segment in `sceneDoc` (three-item checklist, verdict words popping up separately, underline growing); `video-dlc/kit/kit.js` → `ui.checkRow` |
| Borrowed from | video-shotcraft `shots/ui-entrance/list-reveal.md` (item-by-item entrance: the window of a single item is longer than the interval, and the overshoot is so small it is barely visible) (Apache-2.0) |

## Composition

- Far: cream background, the same base color as the previous shot (usually follows doc-card-stamp).
- Left: the plan card that the previous shot moved aside (card center x = 590) with the stamp already on it, standing still, only as context.
- Right: the checklist, left edge x = 1000, first row y = 330, row spacing 150, at most 4 rows (row 4 at y = 780; more would hit the subtitle area).
- Each row: hollow circle (radius 20, gray outline 4px) + label 46px/900 dark + verdict word 46px/900 orange (right after the label, gap 28) + a 2px thin line (from the label start to the verdict word end, y + 46).
- Focus: the row being spoken. Earlier rows stay as they are, not dimmed (with only three rows, dimming makes people look for them). With more than 3 rows, non-current rows drop to 50%.
- Keep label + verdict word short (English text is wider than the same count of Chinese characters at 46px); the example uses single words.

## Timeline

The numbers in brackets are the line numbers of the original film `series1-verify-60s` (lines 5–7: "Sources, unread;" "Figures, unchecked;" "Report, copied.").

| Time | What happens |
|---|---|
| Before S(1) − 0.45 | The plan card of the previous shot has already moved to the left (doc-card-stamp yields) |
| S(n) + 0.02 (original lines 5, 6, 7) | Row n pops up: hollow circle + label, 0.38 seconds, scale 0.6→1 with a rebound |
| S(n) + D(n) × 0.62 | The verdict word appears (fade-in only, no scaling, 0.3 seconds) and at the same time the thin line grows from left to right over 0.3 seconds |
| E(last line) + >=1.0 | Everything stands still and holds; only then does it leave |

The verdict word sits at D × 0.62 because in these lines the verdict words come at the end of the line ("Sources, unread;"). When the sentence is structured differently, use the moment the narration says the verdict word minus 0.2 seconds (`craft-playbook.md` 7.3: the key word is already on screen 0.2 seconds before it is spoken).

## Parameters

| Parameter | Default | How it feels when adjusted |
|---|---|---|
| Row spacing | 150 | Under 120 the underline and the next row's circle crowd together; over 170 four rows do not fit |
| Font size | 46px, 900 | Same level as the title of the card on the left (44); the verdict word has the same size and differs only in color |
| Row entrance | `K.pop` 0.38 seconds, from 0.6× | A flat style wants a "pop"; do not use this card in realistic or cinematic styles |
| Verdict word moment | S(n) + D(n) × 0.62 | Too early (<0.4) and viewers read the conclusion before the narration gets there; too late and the verdict word collides with the next row |
| Verdict word entrance | Fade-in only, 0.3 seconds | If the verdict word also pops it competes with the row entrance; it is "an addition to the line", not a new element |
| Thin line | 2px, `C.line`, 0.3 seconds `eOC` | The line is the full stop of "this item is done"; thicker than 3px reads as a strikethrough |
| Dimming non-current rows | None up to 3 rows; 50% from 4 rows | Suggested, to be measured |

## Known pitfalls

1. **`K.ui.checkRow` does not behave like the finished film**: in checkRow the `verdict` appears together with the label at the same opacity; in the finished film the verdict word arrives late, fades in on its own, and there is an extra thin line. To get the film's effect, do not pass `verdict` to `checkRow`, and draw the verdict word yourself with `K.text`, x = row x + 70 + label width + 28 (get the label width with `K.measure(label, 46, 900)`).
2. checkRow has no scale parameter, so wrap it in `K.scaled(x, y, s, …)` for the pop. Its tick color is hard-coded to `accent`; for a green "done ✓", either accept orange, or use `done: 0` and draw your own tick.
3. In the original timeline, after the last item (the "copied" row) settles it holds only about 0.4 seconds before it starts leaving (line 8 comes 0.7 seconds after line 7, and the scene starts its exit at 15.22 seconds), which does not satisfy R1 "hold still >=1 second after settling". The contract example below is written with `hold_after_s: 1.0`; the original timeline would be stopped by it, which is correct. Fix: add `"gap": 0.6` to line 8 in `script.json`, or extend the end of the shot to E(last line) + 1.2 (this overlaps the next shot's fade-in by 0.5 seconds; the editor has to confirm).
4. The font of checkRow is fixed to `sans`, with no `family` parameter. A hand-drawn whiteboard needs handwriting, so do not use checkRow there: draw the circle with `ctx.arc` (or with a stroke-growth draw-on as in doodle-draw-on) and the label with `K.text(…, { family: "hand" })`.
5. When the verdict word is a quote from the narration, the subtitle and the picture show the same word twice. In the fast-talking style (FI) this is intended, the subtitle being the fallback; in the cinematic-story style set these lines to `nosub`.
6. The pop-up of row n hangs on S(n). When the gap between lines is too short (<0.3 seconds), the previous row's verdict word and the next row's entrance happen almost together and cannot be read. Leave a gap between lines of >=0.25 seconds already in the read-through timing stage.

## Shot contract example

```json
{
  "id": "S02",
  "lines": [5, 6, 7],
  "owner": "motion-designer",
  "intent": "list",
  "recipe": "checklist-verdicts",
  "fallback_recipes": ["fx-14-stagger", "fx-04-scroll-story"],
  "camera": {"move": "static"},
  "transition_out": "push-slide",
  "energy": [2, 3],
  "must_show": [
    {"text": "unread", "at_line": 5, "frac": 0.62, "within_s": 0.4, "min_px": 44},
    {"text": "unchecked", "at_line": 6, "frac": 0.62, "within_s": 0.4, "min_px": 44},
    {"text": "copied", "at_line": 7, "frac": 0.62, "within_s": 0.4, "min_px": 44}
  ],
  "hold_after_s": 1.0,
  "max_focus": 2,
  "rubric": ["Does each verdict word appear only when the narration says it", "After the three items, can the viewer say which three steps were not done"]
}
```

On the original timeline: "unread" 9.5 + 1.638 × 0.62 + 0.4 ≈ 10.92 seconds; "unchecked" 11.25 + 2.24 × 0.62 + 0.4 ≈ 13.04 seconds; "copied" 13.75 + 1.294 × 0.62 + 0.4 ≈ 14.95 seconds, and the hold check is at 15.95 seconds. In the original the scene has already pushed out at 15.6 seconds, so it fails (see known pitfall 3).

## Implementation skeleton

```js
// checklist-verdicts: follows doc-card-stamp. L1–L3 are the three lines of this shot (lines 5–7 of the original film)
const L1 = 5, L2 = 6, L3 = 7;
const CL = {
  x: 1000, y0: 330, gap: 150, size: 46,
  rows: [[L1, "Sources", "unread"], [L2, "Figures", "unchecked"], [L3, "Report", "copied"]],
  verdictAt: 0.62, dimOthers: 0.5,
  card: { cx: 590, cy: 165, cw: 520, ch: 640, title: "Cloud plan", stamp: "ADOPTED" },
};
const BAR = K.col("bar", "#E6E0D4");

// Left: the plan card moved aside by the previous shot, standing still (drawn the same way as in doc-card-stamp, so there is no jump at the join)
function parkedCard() {
  const { cx, cy, cw, ch } = CL.card, x0 = cx - cw / 2;
  K.ui.card(x0, cy, cw, ch, { r: 20, shadow: 1 });
  K.text(CL.card.title, x0 + 52, cy + 78, { size: 44, weight: 900, color: C.ink, align: "left" });
  K.seg(x0 + 52, cy + 180, x0 + cw - 52, cy + 180, C.line, 2);
  for (let i = 0; i < 10; i++) K.rr(x0 + 52, cy + 228 + i * 38 + (i >= 4 ? 22 : 0) + (i >= 8 ? 22 : 0), (cw - 104) * (i % 4 === 3 ? 0.55 : 0.88), 14, 7, BAR);
  K.ui.stamp(CL.card.stamp, cx, cy + 400, 1, 0, { size: 64, rot: -0.12 });   // t0 is earlier than t: drawn as already stamped
}

SHOTS.push({
  id: "S02", s: S(L1) - 0.45, e: E(L3) + 1.2, fi: 0.01, fo: 0.38,
  draw: (t, a) => K.alpha(a, () => {
    K.fill(C.bg);
    K.vignette(0.06);
    parkedCard();
    const n = CL.rows.length;
    const cur = CL.rows.reduce((k, r, i) => (t >= S(r[0]) ? i : k), -1);
    CL.rows.forEach(([id, label, verdict], k) => {
      const p = K.pop(t, S(id) + 0.02, 0.38, 0.6);
      if (p.a <= 0) return;
      const y = CL.y0 + k * CL.gap, x = CL.x;
      const dim = n > 3 && k !== cur && t < E(CL.rows[n - 1][0]) ? CL.dimOthers : 1;
      K.scaled(x, y, p.s, () => K.ui.checkRow(x, y, label, { size: CL.size, done: 0, alpha: p.a * dim }));
      const lw = K.measure(label, CL.size, 900), tv = S(id) + D(id) * CL.verdictAt;
      const pv = K.ease.eOC(K.inv(tv, tv + 0.3, t));
      K.text(verdict, x + 70 + lw + 28, y + 2, { size: CL.size, weight: 900, color: C.accent, align: "left", alpha: pv * dim });
      const vw = K.measure(verdict, CL.size, 900);
      K.seg(x + 70, y + 46, x + 70 + (lw + 28 + vw) * pv, y + 46, C.line, 2, p.a * dim);
    });
  }),
});
```

"Done" variant: pass `done: K.ease.eOC(K.inv(tv, tv + 0.3, t))` to `checkRow` and change the verdict word to the green of `K.col("ok", "#2E9E6B")` (the tick itself is still the `accent` color, see known pitfall 2).
