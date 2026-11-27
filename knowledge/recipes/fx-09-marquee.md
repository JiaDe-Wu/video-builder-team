---
title: "Recipe card · fx-09-marquee: Marquee"
date: 2026-11-01T02:03:09+08:00
lastmod: 2026-11-01T09:08:08+08:00
tags: [ai-dlc, reference]
status: draft
---

# fx-09-marquee: Marquee

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Updated for form-first v1.0: property table gets the "Applicable forms" and "Engine" rows; version table added |

| Property | Value |
|---|---|
| Name | fx-09-marquee (Marquee) |
| One-liner | Two rows of tags loop sideways at constant speed in opposite directions as a background layer; one main line of copy settles in the foreground |
| Applicable intents | I09 roles (team lists, role tables; main), I06 list (background layer for a capability list), I15 cta (the lingering moment before the ending) |
| Applicable worlds | brand-beat, launch-keynote (main use); flat-infographic usable; cinematic-story use with care (only for an ending credits list); realistic-drama, whiteboard-doodle not used |
| Applicable forms | launch-reveal (group D), beat-montage (group D), list-countdown (group B) |
| Engine | both (the skeleton is canvas-kit; layout, timing and parameters can be copied as they are; a HyperFrames-native film rewrites it in the sub-composition with HTML/CSS + GSAP from the parameter table); similar HyperFrames block: `news-ticker` |
| Duration | 2.5–5 seconds; the tag layer does not need to settle; hold >=1 s after the foreground copy settles |
| Energy | Medium (continuous flow, no impact point) |
| Status | Sample-verified |
| Reference implementation | `sample-gallery/index.html` → `demos` segment 9 (comment `// 09 marquee`); `video-dlc/kit/kit.js` → `K.fx.marquee`, `K.ui.chip` |
| Borrowed from | video-shotcraft `shots/outro/neon-triple-marquee.md` (odd and even rows run in opposite directions; three rows at the same speed in the same direction read as the whole sheet panning; keep spare copies at `ceil(1920 / width of one set) + 3`; if copies run short when wrapping, the right side shows a gap) (Apache-2.0) |

## Composition

- Far: the world background.
- Middle: two rows of tags (`K.ui.chip`, 36px / 700), at y = 430 and 560. The first row moves left at 90px/s, the second moves right at 70px/s; the second row's tag order is shifted by 7 so the rows do not line up. Every third tag has an accent-color fill.
- Near: the foreground main copy (72px / 900), y = 760, centered, at least 1.5 times larger than the tags. The tag layer as a whole is dimmed to 75% opacity so the main copy is the lead.
- Focus: the main copy. The tags give the atmosphere of "many people, many things"; they are not meant to be read one by one.

## Timeline

| Time | What happens |
|---|---|
| S(1) − 0.3 | The shot fades in, the two rows of tags already moving (positions are computed from in-shot time) |
| S(1) − 0.2 | The tag layer fades in to 75% over 0.6 s |
| S(1) + 0.3 | The main copy fades in (a little before the narration says "14") |
| >=1 s after the main copy settles | The tags keep moving, the main copy is still; then cut (`push-slide` recommended, in the direction of the first row) |

## Parameters

| Parameter | Default | How it feels when adjusted |
|---|---|---|
| `speed` | first row 90, second row 70 (px/s) | at 36px text, 60–100 still lets words be read; >150 leaves only a sense of flow (suggested, to be measured); two rows at the same speed in the same direction read as the whole sheet panning |
| Direction | the second row is mirrored (`1920 − x − w`) to run backwards | do not pass a negative `speed` (known pitfall 3) |
| `gap` | 28 | spacing between tags >= 0.6 times the font size |
| Tag width | `K.measure(label, 36, 700) + 2 × padX` (padX 26) | must match the font size, weight and `padX` of `K.ui.chip` (known pitfall 2) |
| Total width of one set | >= 1920 | if too short, repeat the list several times (`reps` in the skeleton) |
| Tag layer opacity | 0.75 | 0.6–0.8; at 1.0 it competes with the main copy |
| Time offset of the second row | `+30` seconds | only to shift the phase so the two rows never line up on the same frame |

## Known pitfalls

1. **The right side shows a gap when one set is not wide enough.** The kit lays out only 2 copies, starting at `x0 − off` (`off` loops between 0 and the total width of one set), so the right end of the visible range reaches only `x0 + total width of one set` at minimum. The total width of one set must therefore be >= 1920 (when `x0 = 0`), otherwise a blank block appears on the right when it wraps. In the sample film the 14 role labels (Chinese) total about 2780px, which is enough; when there are few tags, repeat the list several times before passing it in.
2. **The width table must match how the chips are drawn, one table per row.** `K.fx.marquee` only positions things from the widths you pass in; the real width is measured by `K.ui.chip` itself. If the font size, weight or `padX` differ, or if the two rows share one width table but use different tag orders, the tags overlap. In the existing `sample-gallery.mp4` (rendered at 01:23), at 31.1 s the second row's "Motion Designer / Composer and Sound Designer / Art Director" and "Script Reviewer / Voice Director" press on each other. The last modification time of `index.html` is 01:25, later than this render, and the current code computes widths per row (the comment there says "each row uses its own tag order and widths, otherwise shifted tags overlap"). I checked this by reading the frame log of the current code at 31.1 s in headless Chrome with a probe: neighboring tags in the second row are all 28px apart, so no more overlap. The sample film has not been re-rendered with the current code (the render log warned that only 0.2GB of disk was left), so when you watch the sample film, do not take this overlap as the current result.
3. **Do not pass a negative speed for the reverse direction.** `off = (t × speed) % total width`; JS `%` returns a negative value for a negative number, so `off` goes negative, the first copy starts to the right of `x0`, and a large blank block appears on the left. Always use a positive speed plus the mirror `1920 − x − w` for the reverse direction.
4. **Tags in both copies are drawn every frame**, including off-screen ones, so the frame log gets dozens of extra chip records. The skeleton skips tags that are completely off screen.
5. **Constant speed is allowed** (the exception to R2: marquee, progress bar), but it must not be the star of the picture: the same shot needs a still main copy where the eye can rest.
6. Tags are text with `kind: "chip"`, so they go into the text-height check and the forbidden-word check; a 36px tag is >= the usual `text_min_px` (22). The list must not contain real names or customer names (write roles only).
7. Positions are computed from in-shot time (`t − shot start`), so changing the shot's start does not make them jump.

## Shot contract example

```json
{
  "id": "S10",
  "lines": [18],
  "owner": "motion-designer",
  "intent": "roles",
  "recipe": "fx-09-marquee",
  "fallback_recipes": ["fx-14-stagger"],
  "camera": {"move": "static"},
  "transition_out": "push-slide",
  "energy": [2, 3],
  "must_show": [
    {"text": "14 Agents", "at_line": 18, "frac": 0.2, "within_s": 0.6, "min_px": 64}
  ],
  "hold_after_s": 1.0,
  "max_focus": 1,
  "rubric": ["Do the tags overlap each other, or leave a gap on the right?", "Is the main copy the first thing the eye sees?"]
}
```

`max_focus` is 1: the 36px tags do not count as large text, and the main copy is the only text >=64px on screen.

## Implementation skeleton

```js
// fx-09 marquee: two rows of role tags loop in opposite directions, one main line in the foreground. Change L1 to the line id of this shot's narration
const L1 = 18;
const MQ = {
  roles: ["Producer", "Coordinator", "Screenwriter", "Fact Checker", "Voice Director", "Script Reviewer", "Director", "Art Director", "Composer and Sound Designer", "Motion Designer", "Editor", "Technical QA", "Final Reviewer", "Screening Audience"],
  size: 36, weight: 700, padX: 26, gap: 28, title: "14 Agents",
};

// One row: its own tag order and its own width table; repeat if one set is narrower than 1920
function marqueeRow(lt, labels, y, speed, dir, alpha) {
  const w1 = labels.map(s => K.measure(s, MQ.size, MQ.weight) + MQ.padX * 2);
  const one = w1.reduce((s, w) => s + w + MQ.gap, 0), reps = Math.max(1, Math.ceil(1920 / one));
  let row = [], ws = [];
  for (let i = 0; i < reps; i++) { row = row.concat(labels); ws = ws.concat(w1); }
  const xs = K.fx.marquee(lt, ws, { speed, gap: MQ.gap });
  xs.forEach((x, k) => {
    const w = ws[k % ws.length], xx = dir < 0 ? 1920 - x - w : x;
    if (xx > 1920 || xx + w < 0) return;                         // do not draw what is off screen
    K.ui.chip(xx, y, row[k % row.length], {
      size: MQ.size, weight: MQ.weight, padX: MQ.padX, alpha, color: C.ink,
      fill: k % 3 ? K.col("surface2", C.surface) : "rgba(228,197,138,0.22)",
    });
  });
}

SHOTS.push({
  id: "S10", s: S(L1) - 0.3, e: E(L1) + 1.0, fi: 0.4, fo: 0.35,
  draw: (t, a) => K.alpha(a, () => {
    K.vgrad([K.col("bg0", C.bg), C.bg, K.col("bg2", C.bg)]);
    const lt = t - (S(L1) - 0.3), ba = 0.75 * Math.min(1, K.fx.enter(t, S(L1) - 0.2));
    marqueeRow(lt, MQ.roles, 430, 90, 1, ba);
    marqueeRow(lt + 30, MQ.roles.slice(7).concat(MQ.roles.slice(0, 7)), 560, 70, -1, ba);
    K.text(MQ.title, 960, 760, { size: 72, weight: 900, color: C.ink, alpha: Math.min(1, K.fx.enter(t, S(L1) + 0.3)) });
  }),
});
```
