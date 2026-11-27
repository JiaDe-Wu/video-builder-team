---
title: "Recipe card · fx-14-stagger: Stagger"
date: 2026-11-01T01:57:45+08:00
lastmod: 2026-11-01T09:08:08+08:00
tags: [ai-dlc, reference]
status: draft
---

# fx-14-stagger: Stagger

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Updated for form-first v1.0: property table gets the "Applicable forms" and "Engine" rows; version table added |

| Property | Value |
|---|---|
| Name | fx-14-stagger (Stagger) |
| One-liner | A group of similar elements pops out one by one in reading order, with shorter and shorter intervals; once the board is full the whole group holds still for >=0.5 s |
| Applicable intents | I06 list (card walls, checklists; main), I09 roles (a row of role cards) |
| Applicable worlds | All. Tempo follows the world: flat-infographic and brand-beat fast (span 0.8–1.5 s); launch-keynote medium; cinematic-story and realistic-drama slow with at most 3 elements; whiteboard-doodle slows down to "one drawn every 1–2 seconds" and does not accelerate |
| Applicable forms | universal |
| Engine | both (the skeleton is canvas-kit; layout, timing and parameters can be copied as they are; a HyperFrames-native film rewrites it in the sub-composition with HTML/CSS + GSAP from the parameter table) |
| Duration | entrance span 0.8–1.8 s + 0.45 s for the last one to pop + still for >=0.5 s once the board is full |
| Energy | Medium |
| Status | Sample-verified |
| Reference implementation | `sample-gallery/index.html` → `demos` segment 14 (comment `// 14 stagger`, cards use `darkCard` from the same file); `video-dlc/kit/kit.js` → `K.fx.stagger`, `K.pop` |
| Borrowed from | video-shotcraft `references/aesthetic-rules.md` R2 (the sense of speed comes from acceleration: a batch entrance gets faster and faster, hold 0.5 s when the board is full), `shots/ui-entrance/card-stack.md` (entrance span 40 frames; an arithmetic distribution reads as calling the cards one by one), `shots/ui-entrance/list-stack-press.md` (up to 5 cards can be evenly spaced; only a large batch needs progressive acceleration) (Apache-2.0) |

## Composition

- Far: the world background.
- Middle: a grid; the sample film uses 4 columns × 3 rows, 12 cards in all, each 280×150, column pitch 320, row pitch 190, top-left corner at (340, 320), the whole centered.
- Each card holds one line of title (40px) and one body bar.
- Order: numbered in reading order, row first (left → right, top → bottom).
- Focus: the one or two cards currently popping out; once the board is full, focus goes to the group as a whole, and the next narration line uses fx-15 to lift whichever card it talks about.

## Timeline

| Time | What happens |
|---|---|
| S(1) − 0.15 | The shot fades in |
| S(1) + 0.3 | Card 0 starts to pop (`K.pop`, 0.45 s) |
| `K.fx.stagger(i, n, S(1) + 0.3, span, { accel })` | Card i starts to pop; `span` defaults to 1.5 s |
| S(1) + 0.3 + span + 0.45 | The last card settles |
| >=0.5 s after that | The whole group holds still (R2); nothing may move during this time |

Narration: this line summarizes ("twelve shots") instead of reading each card; to read them one by one, change each card's start to "the moment each ordinal word begins" (`craft-playbook.md` 8.3) and do not use acceleration.

## Parameters

| Parameter | Default | How it feels when adjusted |
|---|---|---|
| `span` (start interval from the first card to the last) | 1.5 (sample film) | up to 12 cards 0.8–1.5; >2.0 and the second half is still appearing while the narration has moved on to the next line |
| `accel` | 0.6 (kit default; sample film 0.7) | 0 is evenly spaced; 0.4–0.7 is the comfortable zone for "faster and faster"; only 0–1 is allowed (known pitfall 2) |
| One card popping | `K.pop(t, st, 0.45)`, scale 0.75→1 with a light rebound | below 0.3 it reads as a flash; >0.6 too many cards are moving at once and it turns into a lump |
| Hold when the board is full | >=0.5 s (R2) | if you do not leave it and cut straight away, the viewer has not seen the whole picture |
| Number of cards | 4–12 | <4 cards: just call them out one by one, no stagger needed; >12 cards: consider a panning card wall or fx-12 |

## Known pitfalls

1. **There is no "rest at the end" parameter.** The kit's comment says "leave rest seconds still at the end", but `K.fx.stagger(i, n, t0, span, { accel })` only has `accel`. Leave the rest yourself: `t0 + span + one card's duration + 0.5 <= end of the shot or the start of the next action`. In the contract, use `hold_after_s` to make this 0.5 s a hard metric.
2. **With `accel` >= 1.67 the first card never appears.** The exponent is `1 − 0.6 × accel`; at `accel` 1.67 the exponent is <=0, and for card 0 it computes `Math.pow(0, negative) = Infinity`. Measured with `accel` 1.7, 12 cards, span 1.5: the start times are `Infinity 1.57 1.55 1.54 …`, so the first card vanishes and the rest crowd together around 1.5 s. Use `accel` only in 0–1.
3. **The first interval is much larger than the later ones.** With `accel` 0.7, 12 cards and span 1.5, the intervals are 0.37, 0.18, 0.15, 0.13 … 0.08 s, so the first interval is 4.6 times the last. In the sample film's frame at 47.4 s (0.8 s after the start of segment 14) only 2 of the 12 cards are out, and the impression is "one comes out, a pause, then the rest all rush out". To make the beginning less empty, lower `accel` to 0.4–0.5 (first interval about 0.24–0.28 s), or space the first two evenly by hand.
4. **Up to 5 cards, use even spacing (`accel: 0`).** With few cards the acceleration cannot be perceived and instead makes the rhythm look wrong (shotcraft `list-stack-press.md`).
5. While popping, the text inside a card is inside `K.scaled`, so the text height in the frame log grows from 0.75 times to about 1.02 times. The `must_show` sample must be later than the settling of the last card.
6. No more than 5–6 cards may be moving at the same time. If the span is too short and a single pop too long, too many cards pop on one screen and "stagger" becomes "all appear together".
7. Sound: when each card gets a pop, alternate two samples with decreasing volume, and let the interval speed up with the pops (S2); otherwise it sounds like a machine gun.
8. A hand-drawn whiteboard does not use this card's acceleration: a whiteboard is "say one line, draw one item", and the tempo follows the narration.

## Shot contract example

```json
{
  "id": "S08",
  "lines": [14],
  "owner": "motion-designer",
  "intent": "list",
  "recipe": "fx-14-stagger",
  "fallback_recipes": ["fx-12-scroll-reveal"],
  "camera": {"move": "static"},
  "transition_out": "in-shot",
  "energy": [2, 3],
  "must_show": [
    {"text": "Shot 12", "at_line": 14, "frac": 0.7, "within_s": 0.4, "min_px": 36}
  ],
  "hold_after_s": 0.5,
  "max_focus": 1,
  "rubric": ["Does the entrance get faster and faster?", "Does it pause when the board is full, so the viewer can see the whole picture?"]
}
```

With a 3-second line, the sample is taken at S(1) + 2.5, later than S(1) + 2.25 when the last card settles; `hold_after_s` 0.5 requires the last card still to be there at S(1) + 3.0.

## Implementation skeleton

```js
// fx-14 stagger: a 4×3 card wall pops out faster and faster, then holds when full. Change L1 to the line id of this shot's narration in timeline.json
const L1 = 14;
const SG = { n: 12, cols: 4, w: 280, h: 150, dx: 320, dy: 190, x0: 340, y0: 320, span: 1.5, accel: 0.6, pop: 0.45, at: 0.3 };

SHOTS.push({
  id: "S08", s: S(L1) - 0.15, e: E(L1) + 1.0, fi: 0.3, fo: 0.3,
  draw: (t, a) => K.alpha(a, () => {
    K.fill(C.bg);
    const t0 = S(L1) + SG.at, r = Math.min(K.T.radius || 22, 20);
    for (let i = 0; i < SG.n; i++) {
      const st = K.fx.stagger(i, SG.n, t0, SG.span, { accel: SG.accel }), p = K.pop(t, st, SG.pop);
      if (p.a <= 0) continue;
      const x = SG.x0 + (i % SG.cols) * SG.dx, y = SG.y0 + Math.floor(i / SG.cols) * SG.dy;
      K.scaled(x + SG.w / 2, y + SG.h / 2, p.s, () => {
        K.ui.card(x, y, SG.w, SG.h, { alpha: p.a, r, shadow: 0.5 });
        K.text(`Shot ${i + 1}`, x + 32, y + 56, { size: 40, weight: 800, color: C.ink, align: "left", alpha: p.a });
        K.rr(x + 32, y + SG.h - 44, SG.w * 0.55, 12, 6, C.line, { alpha: p.a });
      });
    }
  }),
});
// Moment the board is full = t0 + SG.span + SG.pop; the shot end e must be at least 0.5 s after it
```
