---
title: "Recipe card · root-cause-grid: Question demoted to a title, then 2×2 root-cause cards"
date: 2026-11-01T01:56:40+08:00
lastmod: 2026-11-01T09:08:08+08:00
tags: [ai-dlc, reference]
status: draft
---

# root-cause-grid: Question demoted to a title, then 2×2 root-cause cards

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Updated for form-first v1.0: added the "Applicable forms" and "Engine" rows to the property table; added the version table |

| Property | Value |
|---|---|
| Name | root-cause-grid (question demoted to a title, 2×2 root-cause cards) |
| One-liner | A question is first the centered hero; after holding a beat it shrinks to the top-left to become the title, and four root-cause cards pop up one by one, one per narration line, in a Z order |
| Applicable intents | I06 list: N points (primary; 3-4 reasons, elements or methods); I05 causal ("why" -> a few reasons) |
| Applicable worlds | flat-infographic, brand-beat (primary, verified); launch-keynote usable (cards switch to dark `surface`, to be tested) |
| Applicable forms | Group B: concept-explainer, list-countdown |
| Engine | both (the skeleton is canvas-kit; layout, timing and parameters can be copied as they are, and a HyperFrames-native film rewrites it in a sub-composition with HTML/CSS + GSAP following the parameter table); similar HyperFrames block: `mk-placeholder-grid` |
| Duration | 1 line for the question + 1 line per card, 9-12 s for the whole shot; after the last card settles, hold >= 1 s |
| Energy | Medium |
| Status | Verified |
| Reference implementation | `series1-verify-60s/index.html` -> `sceneRoot` (the question moves from (960, 500) at 96px to (200, 170) at 54px; four cards of 730×200 with an orange bar on the left edge, a label and body text) |
| Borrowed from | video-shotcraft `shots/typography/title-demote-to-label.md` style A (the big title holds a beat, then shrinks and slides into a section label, with the content growing beneath it; hold >= 18 frames, a demotion < 14 frames reads as being knocked away, a label < 40px is unreadable) (Apache-2.0) |

## Composition

- Far: cream background with a faint vignette; the camera does not move during the shot.
- The question: centered at the start, 96px/900, laid out left-aligned but visually centered (x = 960 − text width/2, y = 500). After the demotion it sits at the top-left (200, 170), 54px, and is the title of this screen.
- Four cards: each 730×200, corner radius 22, white with a soft shadow. Left column x = 200, right column x = 990; top row y = 290, bottom row y = 540. Inside a card: an 8px orange bar on the left edge (28 margin top and bottom), a label 32px/900 orange with letter-spacing 4 (x + 52, y + 64), body text 40px/700 (x + 52, y + 134).
- Reading order: Z (top-left -> top-right -> bottom-left -> bottom-right), the same as the narration order.
- Bottom edge: the lowest card's bottom edge is at y = 740, leaving enough room from the subtitle area (y >= 900).

## Timeline

The numbers in brackets are the line numbers in the original `series1-verify-60s` (line 14 is the question, lines 15-18 the four reasons).

| Moment | What happens |
|---|---|
| S(1) − 0.4 (original line 14) | The camera pushes in (in the final film: a 150px push in from the right + fade-in, 0.42 s) |
| S(1) + 0.02 | The question fades in (fade only, no scale), 96px centered |
| S(2) − 0.45 -> S(2) − 0.05 (before original line 15) | The question demotes: 0.4 s `eIOC`, font size 96 -> 54, position moves to the top-left |
| S(2) + 0.02 | Card 1 pops up: 0.38 s, from 0.6× to 1× with a bounce, scaled about the card center |
| S(3) + 0.02, S(4) + 0.02, S(5) + 0.02 | Cards 2, 3, 4 pop up in turn (original lines 16, 17, 18) |
| E(5) -> end of shot | All four cards sit still on a full board for >= 1 s, then the shot pushes out |

## Parameters

| Parameter | Default | Feel when adjusting |
|---|---|---|
| Question hold | S(1) + 0.02 to S(2) − 0.45, about 0.78 s in the original | < 0.6 s (18 frames) and the viewer is taken away before finishing reading |
| Demotion duration | 0.4 s (original) | 0.4 s = 12 frames, which by the shotcraft precedent is on the fast side and feels knocked away; 0.5-0.6 s recommended, to be tested |
| Font size at end of demotion | 54px | < 40px is hard to read as a title; > 64px counts as large text in `max_focus` |
| Cards | 730×200, gap 60 (columns) / 50 (rows) | With card height < 180 the body text touches the edge |
| Card entrance | `K.pop` 0.38 s, from 0.6× | The same feel as checklist-verdicts; keep it consistent within one film |
| Label size | 32px (30px in the original) | See pitfall 3 |
| Body text | 40px/700, <= 28 characters (4-5 words) per card | Beyond 28 characters one line does not fit (usable width in a card is about 640px; an estimate, to be tested); to wrap, make the card 240 tall. Mandarin text only: <= 15 Chinese characters per card |
| Dimming non-current cards | 1 (the original does not dim) | `craft-playbook.md` 4.1 recommends lighting the card being talked about and dropping the others to 35-50%, with all restored once the board is full; suggested value 0.5, to be tested |

## Known pitfalls

1. The question's font size and position are interpolated on the same curve (font size 96 -> 54 moves together with the coordinates), and the start x is computed from the width of the text at 96px. When you change the default font size, change both ends, or the last frame of the demotion will jump.
2. During the 0.4 s of demotion the text is shrinking, and the text height in the frame log changes too. The `must_show` sampling for the question must fall before the demotion (within line 1); if it falls during the demotion it is judged by the text height at that time.
3. The label in the original film is 30px, below the 32px minimum for secondary text in `craft-playbook.md` (Q11), and `text_min_px: 32` sends it back. The skeleton uses 32px.
4. The body text on a card is a shortened version of the narration while the subtitle shows the full line, so viewers see two different texts at once. Both sides must use the same key words ("verify", "probe", "handed in?", "I get it"); shortening only drops function words and does not change the wording.
5. Line 17 is only 1.07 s long, so cards 3 and 4 pop up only 1.25 s apart. On short lines the card text must be shorter (<= 3 words; Mandarin text only: <= 10 characters), otherwise the next card arrives before the previous one is read.
6. When all four cards are equally bright, the eye is still on card 1 while card 3 is being discussed. The original film does not dim; for the next film turn on `focusDim`.
7. The subtitle for the question line is also shown. That is allowed in a fast-talk style; if the whole line already stays on screen as large text, per `craft-playbook.md` section 2 this line can be set to `nosub`.

## Shot contract example

```json
{
  "id": "S06",
  "lines": [14, 15, 16, 17, 18],
  "owner": "motion-designer",
  "intent": "list",
  "recipe": "root-cause-grid",
  "fallback_recipes": ["checklist-verdicts", "fx-04-scroll-story"],
  "camera": {"move": "static"},
  "transition_out": "push-slide",
  "energy": [3, 3],
  "must_show": [
    {"text": "Why does it keep happening?", "at_line": 14, "frac": 0, "within_s": 0.5, "min_px": 80},
    {"text": "Mindset", "at_line": 15, "frac": 0, "within_s": 0.6, "min_px": 32},
    {"text": "Skill", "at_line": 16, "frac": 0, "within_s": 0.6, "min_px": 32},
    {"text": "Process", "at_line": 17, "frac": 0, "within_s": 0.6, "min_px": 32},
    {"text": "Motivation", "at_line": 18, "frac": 0, "within_s": 0.6, "min_px": 32}
  ],
  "hold_after_s": 1.0,
  "max_focus": 1,
  "rubric": ["Does the question hold a beat before giving way?", "After reading the four cards, can you restate the four reasons?"]
}
```

On the original timeline: the question is sampled at 34.5 + 0 + 0.5 = 35.0 s (the demotion starts at 35.3 s); the four cards are sampled at 36.35, 39.1, 41.35 and 42.6 s (0.58 s after each pops up, already settled). Hold check: at 36.0 s the question has already demoted to a 54px title, and only opacity is checked, so it passes; for the last card at 43.6 s, the scene does not leave until 45.45 s. `max_focus: 1` because at the midpoint of line 14 the question is the only large text (>= 64px), and after the demotion there is no large text on the whole screen.

## Implementation skeleton

```js
// root-cause-grid: L0 is the question, L1-L4 are the lines for the four cards, LN is the first line of the next shot (fixes the end of this shot)
const L0 = 14, L1 = 15, L2 = 16, L3 = 17, L4 = 18, LN = 19;
const RG = {
  q: "Why does it keep happening?", qSize: 96, qY: 500, labelSize: 54, labelX: 200, labelY: 170, demote: 0.4,
  cards: [[L1, "Mindset", "Checking feels like a burden"], [L2, "Skill", "No idea where to check"],
          [L3, "Process", "Reviews ask only \"Handed in?\""], [L4, "Motivation", "Smooth answers fake \"I get it\""]],
  w: 730, h: 200, xs: [200, 990], ys: [290, 540], tagSize: 32, bodySize: 40,
  focusDim: 1,                       // the original does not dim; suggested 0.5, to be tested
};

SHOTS.push({
  id: "S06", s: S(L0) - 0.4, e: S(LN) - 0.05, fi: 0.42, fo: 0.38,
  draw: (t, a) => K.alpha(a, () => {
    K.fill(C.bg);
    K.vignette(0.06);
    // The question: first centered and holding, demoted to the top-left before S(L1)
    const m = K.ease.eIOC(K.inv(S(L1) - RG.demote - 0.05, S(L1) - 0.05, t));
    const pq = K.pop(t, S(L0) + 0.02, 0.38, 0.6), tw = K.measure(RG.q, RG.qSize, 900);
    K.text(RG.q, K.lerp(960 - tw / 2, RG.labelX, m), K.lerp(RG.qY, RG.labelY, m),
      { size: K.lerp(RG.qSize, RG.labelSize, m), weight: 900, color: C.ink, align: "left", alpha: pq.a });
    // Four cards: Z order
    const n = RG.cards.length, cur = RG.cards.reduce((k, c, i) => (t >= S(c[0]) ? i : k), -1);
    const allOn = t >= E(RG.cards[n - 1][0]) + 0.3;
    RG.cards.forEach(([id, tag, body], i) => {
      const p = K.pop(t, S(id) + 0.02, 0.38, 0.6);
      if (p.a <= 0) return;
      const x = RG.xs[i % 2], y = RG.ys[i < 2 ? 0 : 1], { w, h } = RG;
      const al = p.a * (allOn || i === cur ? 1 : RG.focusDim);
      K.scaled(x + w / 2, y + h / 2, p.s, () => {
        K.ui.card(x, y, w, h, { r: 22, shadow: 0.6, alpha: al });
        K.rr(x, y + 28, 8, h - 56, 4, C.accent, { alpha: al });
        K.text(tag, x + 52, y + 64, { size: RG.tagSize, weight: 900, color: C.accent, align: "left", spacing: 4, alpha: al });
        K.text(body, x + 52, y + 134, { size: RG.bodySize, weight: 700, color: C.ink, align: "left", alpha: al });
      });
    });
  }),
});
```

Dark-stage (launch-keynote) changes: the card `fill` uses `C.surface`; the body color `C.ink` is already light in dark worlds, so it needs no change; the orange bar becomes `C.accent2`.
