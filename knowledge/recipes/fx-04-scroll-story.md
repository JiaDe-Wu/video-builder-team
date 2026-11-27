---
title: "Recipe card · fx-04-scroll-story: Scroll story"
date: 2026-11-01T01:59:28+08:00
lastmod: 2026-11-01T09:08:08+08:00
tags: [ai-dlc, reference]
status: draft
---

# fx-04-scroll-story: Scroll story

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Updated for form-first v1.0: property table gets the "Applicable forms" and "Engine" rows; version table added |

| Property | Value |
|---|---|
| Name | fx-04-scroll-story (scroll story) |
| One-liner | The layout and the base card stay fixed; the number, title and caption on the card are replaced section by section following the narration, the new one floating up from below and the old one moving up and out |
| Applicable intents | I06 list (3–4 points on one screen, main), I05 causal (steps 1→2→3), I08 timeline (stages explained one by one) |
| Applicable worlds | flat-infographic, launch-keynote, brand-beat (main use); cinematic-story usable (switch to large serif-type paragraphs); realistic-drama usable inside picture-in-picture elements such as a screen or whiteboard; whiteboard-doodle not used (a whiteboard accumulates stroke by stroke, it does not replace) |
| Applicable forms | concept-explainer (group B), list-countdown (group B), ui-walkthrough (group C) |
| Engine | both (the skeleton is canvas-kit; layout, timing and parameters can be copied as they are; a HyperFrames-native film rewrites it in the sub-composition with HTML/CSS + GSAP from the parameter table) |
| Duration | Each section = the duration of its narration line, and ≥ 1 s + word count ÷ 3 s (`craft-playbook.md` 7.3; Mandarin text only: 1 + character count ÷ 5 s); 3–4 sections, whole shot 6–14 s |
| Energy | Low |
| Status | Sample-verified |
| Reference implementation | `sample-gallery/index.html` → `demos` segment 4 (comment `// 04 scroll story`); `video-dlc/kit/kit.js` → `K.fx.scrollStory` |
| Borrowed from | video-shotcraft `shots/typography/title-demote-to-label.md` (handoff between two sections: the old content moves up and leaves first, then the new content grows in), `shots/rhythm/beat-step-list-theme-cycle.md` (hold ≥30f after the last section; a first beat with no lead-in reads as a bug) (Apache-2.0) |

## Composition

- Far: world background (FI adds the dot grid `K.dotGrid`).
- Middle: a fixed base card 520×520, top-left corner (300, 300), holding the big number of each section (260px). To the right of the card, from x = 920, are this section's title (72px) and one line of caption (40px).
- Near: below the title, a row of progress dots (one per section; the dot for the current section lights up), telling the viewer "how many sections in all, and which one we are on".
- Focus: the title of the current section. The base card and progress dots never move; only the content changes.

## Timeline

| Time | What happens |
|---|---|
| S(1) − 0.4 | Shot fades in; base card enters at S(1) − 0.3 |
| S(n) − 0.1 (n = 1, 2, 3) | Section n starts: within 0.35 s it floats up from 50px below, opacity rising linearly to 1 |
| S(n+1) − 0.31 → S(n+1) − 0.1 | Section n exits: within 0.21 s it moves up 50px and fades out (`fade × 0.6`) |
| Last section | No exit; it stays until the shot ends; hold ≥0.8 s after the last line ends |

Each section start hangs on the start of its narration line (0.1 s early, so the text arrives slightly before the voice).

## Parameters

| Parameter | Default | How it feels when adjusted |
|---|---|---|
| `marks` | `S(n) − 0.1` of the narration line of each section | In the sample the interval is only 1.05 s, so each section is fully readable for only about 0.5 s; it can only show the effect and must not be copied into a real film |
| `fade` (enter seconds) | 0.35 | Exit is `fade × 0.6` (0.21 s), hard-coded in the kit; <0.25 reads as a hard swap |
| `travel` (offset px) | 50 | 40–60 at font size 72; >80 reads as sliding in, not as replacing |
| Number of sections | 3–4 | With >4 the viewer cannot remember which one we are on; use checklist-verdicts to lay everything out at once instead |
| Minimum hold per section | 1 s + word count ÷ 3 s | The reading time of `craft-playbook.md` 7.3 (Mandarin text only: 1 + character count ÷ 5 s) |
| Number font | use `serif` if the world has serif font weights, otherwise `sans` 900 | See known pitfall 4 |

## Known pitfalls

1. **At a section change there is a short stretch where both sections are faint.** The old section fades to 0 within the 0.21 s before the next mark, and the new section takes 0.35 s from the mark to fade up to 1, so at the mark frame both are 0. In the sample at 14.05 s (0.1 s after the mark of section 2), section 1 is gone and section 2 is only about 30% opaque. The base card and progress dots do not move, so it does not look "empty"; if the card holds only these lines of text with no fixed element, the change looks like a one-frame flash, so keep at least one fixed element.
2. **`hold_after_s` applies to every `must_show` of the shot.** Each section of a scroll story is replaced by the next, so if the sample time + `hold_after_s` passes the exit time of the next section, the check fails. The condition: `frac × line length + within_s + hold_after_s < line length − 0.3`. On a short line (2.5 s) use `frac` 0.2, `within_s` 0.5, `hold_after_s` 0.8.
3. **The last section never exits** (the kit sets its end to Infinity); the shot's `fo` clears it.
4. **Not every world has serif font weights.** The sample's big numbers use `family: "serif"`; in the tokens of LK, serif has 700 and 900; `weights.serif` of FI and BB is empty, `fetch_fonts.py` does not download a serif font, and the text falls back to the system serif font. The skeleton chooses automatically from the tokens.
5. **Use `active` to light up the progress dots, not to control opacity**: it switches hard at the mark; for opacity use the returned `a`.
6. Put only a title + one line of caption in each section. A caption longer than one line makes the line spacing collide during the `travel` offset; use `fx-12-scroll-reveal` or split the section.
7. `max_focus`: the big number (260px) and the title (72px) are both large text ≥64px, so one section already has 2 focus points; write 2 in the contract.

## Shot contract example

```json
{
  "id": "S03",
  "lines": [4, 5, 6],
  "owner": "motion-designer",
  "intent": "list",
  "recipe": "fx-04-scroll-story",
  "fallback_recipes": ["checklist-verdicts"],
  "camera": {"move": "static"},
  "transition_out": "push-slide",
  "energy": [2, 3],
  "must_show": [
    {"text": "Define", "at_line": 4, "frac": 0.2, "within_s": 0.5, "min_px": 64},
    {"text": "Build", "at_line": 5, "frac": 0.2, "within_s": 0.5, "min_px": 64},
    {"text": "Evaluate", "at_line": 6, "frac": 0.2, "within_s": 0.5, "min_px": 64}
  ],
  "hold_after_s": 0.8,
  "max_focus": 2,
  "rubric": ["Can the viewer say which section we are on now", "Does each section stay long enough to read its caption"]
}
```

## Implementation skeleton

```js
// fx-04 scroll story: three sections, each hung on one narration line. Change L1–L3 to the line ids of this shot's narration
const L1 = 4, L2 = 5, L3 = 6;
const SS = {
  big: ["1", "2", "3"], head: ["Define", "Build", "Evaluate"],
  line: ['Write "right" down as a standard', "Build the agent to that standard", "Score it against the standard"],
  fade: 0.35, travel: 50,
};

SHOTS.push({
  id: "S03", s: S(L1) - 0.4, e: E(L3) + 0.8, fi: 0.4, fo: 0.35,
  draw: (t, a) => K.alpha(a, () => {
    K.fill(C.bg);
    const serif = ((K.T.weights && K.T.weights.serif) || []).length ? "serif" : "sans";
    const marks = [L1, L2, L3].map(id => S(id) - 0.1);
    const sec = K.fx.scrollStory(t, marks, { fade: SS.fade, travel: SS.travel });
    K.ui.card(300, 300, 520, 520, { alpha: Math.min(1, K.fx.enter(t, S(L1) - 0.3)), shadow: 1 });
    sec.forEach((q, k) => {
      K.text(SS.big[k], 560, 560 + q.dy, { size: 260, weight: 900, color: K.col("accent2", C.accent), alpha: q.a, family: serif });
      K.text(SS.head[k], 920, 480 + q.dy, { size: 72, weight: 900, color: C.ink, align: "left", alpha: q.a });
      K.text(SS.line[k], 920, 570 + q.dy, { size: 40, weight: 500, color: C.ink2, align: "left", alpha: q.a });
    });
    // progress dots: a fixed element, so the picture is not empty at a section change
    sec.forEach((q, k) => K.rr(920 + k * 44, 660, 32, 8, 4, q.active ? C.accent : C.faint));
  }),
});
```
