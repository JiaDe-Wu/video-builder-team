---
title: "Recipe card · fx-12-scroll-reveal: Scroll reveal"
date: 2026-11-01T01:55:27+08:00
lastmod: 2026-11-01T09:08:08+08:00
tags: [ai-dlc, reference]
status: draft
---

# fx-12-scroll-reveal: Scroll reveal

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Updated for form-first v1.0: property table gets the "Applicable forms" and "Engine" rows; version table added |

| Property | Value |
|---|---|
| Name | fx-12-scroll-reveal (Scroll reveal) |
| One-liner | A long list moves up slowly and evenly in a fixed viewport; each item fades in and rises only as it crosses the bottom edge of the viewport, and fades out as it nears the top edge |
| Applicable intents | I06 list (long lists of 6 or more items, long documents; main), I08 timeline (a process moving down step by step) |
| Applicable worlds | flat-infographic, launch-keynote, brand-beat (main use); cinematic-story, realistic-drama, whiteboard-doodle not used (a scrolling list in a narrative film looks like a UI demo, and a whiteboard does not scroll) |
| Applicable forms | list-countdown (group B), timeline-chronicle (group B), screen-story (group C) |
| Engine | both (the skeleton is canvas-kit; layout, timing and parameters can be copied as they are; a HyperFrames-native film rewrites it in the sub-composition with HTML/CSS + GSAP from the parameter table); similar HyperFrames block: `mk-specs-list` |
| Duration | about 0.35–0.45 s per extra item; 8 items take about 3–4 s, plus a hold of >=0.8 s |
| Energy | Low |
| Status | Sample-verified |
| Reference implementation | `sample-gallery/index.html` → `demos` segment 12 (comment `// 12 scroll reveal`, items use `darkCard` from the same file); `video-dlc/kit/kit.js` → `K.fx.reveal` |
| Borrowed from | video-shotcraft `shots/ui-entrance/list-reveal.md` (the displacement of one item must be smaller than the row pitch; per-item entrance and overall drift are two unrelated layers of motion), `shots/data/scroll-brake-moves.md` (a long scroll decelerates to a stop) (Apache-2.0) |

## Composition

- Far: the world background.
- Middle: a fixed viewport; the content moves up inside it and nothing is drawn outside it. The sample film uses x 460, y 300, 1000×560; the skeleton raises the height to 590 (bottom edge y 890, still above the subtitle area) and the total travel from 420 to 440, so that when it stops the last 4 items sit completely outside the fade bands. The viewport itself has no border; the appearing and disappearing of the items makes the boundary felt.
- Near: the items, each a horizontal card 960×96 (x 480), row pitch 120, with one line of 38px text on the left of the card (x 530).
- Optional: a fixed title on the right or above (it does not scroll; the text layer stays still).
- Focus: the one or two items in the middle of the viewport. At most 5 items are readable on one screen.

## Timeline

| Time | What happens |
|---|---|
| S(1) − 0.2 | The shot fades in; the first 4–5 items (those inside the viewport from the start) fade in from S(1) + 0.2, staggered by 0.1 s |
| S(1) + 0.3 | The list starts to move up, with `eIOC` until S(1) + 3.1 (total travel 440px in the skeleton, 420px in the sample film) |
| T(k): the moment item k crosses "viewport bottom edge − 48px" | Item k starts fading in and rising, settling in 0.45 s; T(k) is solved backwards from the real scroll curve (known pitfall 1) |
| Item within 60px of the viewport's top edge | Opacity drops linearly with distance from the top edge, reaching 0 at the edge |
| >=0.8 s after the scroll ends | Hold still (`hold_min` of FI) |

The narration does not read every item: the scrolling segment gets one summarizing sentence ("from audience and purpose all the way to the animatic"); to read item by item, use fx-04 scroll story or checklist-verdicts instead.

## Parameters

| Parameter | Default | How it feels when adjusted |
|---|---|---|
| `dur` (fade-in of one item) | 0.45 (kit default 0.5) | <0.3 reads as a flash; >0.6 the item has scrolled to the middle before it lights up |
| `dy` (rise of one item) | 40 (kit default 36) | must be less than half the row pitch (120), otherwise items interleave |
| Total scroll travel | 440px over 2.8 s (sample film 420px) | text stays readable while peak speed <= 1/6 of the frame height per second (about 180px/s); the sample film averages 150px/s with a peak of about 225px/s, which is fast in the middle (suggested, to be measured) |
| Scroll easing | `eIOC` | constant speed reads as a screensaver; slow at both ends feels like "scroll here and stop" |
| Trigger line | 48px above the viewport's bottom edge | the lower it is, the dimmer an item is when it enters; the higher it is, the longer an item waits idle in the viewport |
| Top fade band | 60px | 0 is a hard crop (known pitfall 2) |

## Known pitfalls

1. **In the sample film the trigger moments of the items do not match the real scroll.** The sample film estimates trigger moments with a linear ratio: `enterT = s + 0.2 + max(0, (330 + k·120 − 820) / 420) × 2.8`, but the scroll runs on `eIOC`. Measured (computed every 0.01 s with the sample parameters): item 6 has already finished fading in at s + 1.38 and enters the viewport only at s + 1.46, so it arrives fully lit and you cannot see "appears when it enters"; item 8 is already in the viewport at s + 2.17 but starts to fade in only at s + 2.53, sits empty in the viewport for 0.36 s and then suddenly pops up. The skeleton solves each item's crossing moment (`crossT`) backwards from the real scroll curve by bisection.
2. **Hard cropping at the top and bottom of the viewport cuts text in half.** The sample film only clips with `ctx.rect`; in the frame at 41.6 s the item at the top is cut off and a half "Shot list" shows at the bottom, which is the Final Reviewer's H5 "half-cut element". The skeleton adds a position-based fade to every item: opacity drops with distance within 60px of the top edge and within 48px of the bottom edge, and the clip is only a safety net.
3. `K.fx.reveal` hard-codes `eOC` and does not read the world's `ease_in`; for a rebound feel in FI or BB, replace `fx.reveal` with `K.pop`.
4. `K.fx.reveal` handles only the entrance, not the exit; write the fade-out for items scrolling off the top yourself (pitfall 2).
5. An item inside a fade band has opacity <0.85, so the `must_show` sample must be taken at a moment when that item is in the middle of the viewport, otherwise it is bound to fail.
6. When it stops, the last few items must not sit inside a fade band. The sample film's viewport (560 high) with 420px of travel, plus the fade, leaves the last item inside the bottom fade band at only about 30% opacity; compute the viewport height and the total travel together: every item that must be readable when it stops needs top edge >= viewport top + 60 and bottom edge <= viewport bottom − 48.
7. The card shadow of an item is drawn outside the viewport and then clipped, leaving a hard shadow edge on the clip line; this is not noticeable on dark scenes, but on light backgrounds turn the shadow off (`shadow: 0`) or widen the clip box by 30px at top and bottom.

## Shot contract example

```json
{
  "id": "S05",
  "lines": [9, 10],
  "owner": "motion-designer",
  "intent": "list",
  "recipe": "fx-12-scroll-reveal",
  "fallback_recipes": ["fx-04-scroll-story", "checklist-verdicts"],
  "camera": {"move": "static"},
  "transition_out": "push-slide",
  "energy": [1, 2],
  "must_show": [
    {"text": "Emotion curve", "at_line": 10, "frac": 0.5, "within_s": 0.2, "min_px": 36}
  ],
  "hold_after_s": 0.8,
  "max_focus": 1,
  "rubric": ["Does each item light up only at the moment it enters the viewport?", "Is any text cut in half?"]
}
```

`must_show` picks an item that rests in the middle of the viewport after the scroll ends; items that only pass through during the scroll are not written into the contract.

## Implementation skeleton

```js
// fx-12 scroll reveal: an 8-item list moves up in a viewport and appears only after crossing the bottom edge. Change L1, L2 to the line ids of this shot's narration
const L1 = 9, L2 = 10;
const SR = {
  items: ["Audience and purpose", "One-line core", "Story structure", "Script", "Read-through timing", "Emotion curve", "Shot list", "Animatic"],
  win: { x: 460, y: 300, w: 1000, h: 590 }, rowX: 480, rowW: 960, rowH: 96, pitch: 120, top0: 330,
  travel: 440, scroll0: 0.3, scrollDur: 2.8, trigger: 48, fadeTop: 60, dur: 0.45, dy: 40,
};
const scrollAt = (t, t0) => -SR.travel * K.ease.eIOC(K.inv(t0 + SR.scroll0, t0 + SR.scroll0 + SR.scrollDur, t));
// The moment the top edge of item k crosses "viewport bottom edge − trigger": solved by bisection on the real scroll curve
function crossT(k, t0) {
  const y0 = SR.top0 + k * SR.pitch, line = SR.win.y + SR.win.h - SR.trigger;
  if (y0 <= line) return t0 + 0.2 + k * 0.1;                  // already in the viewport from the start
  if (y0 + scrollAt(1e9, t0) > line) return Infinity;         // never gets in, even after the scroll ends
  let lo = t0, hi = t0 + SR.scroll0 + SR.scrollDur;
  for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (y0 + scrollAt(m, t0) > line) lo = m; else hi = m; }
  return hi;
}

SHOTS.push({
  id: "S05", s: S(L1) - 0.2, e: E(L2) + 1.0, fi: 0.3, fo: 0.3,
  draw: (t, a) => K.alpha(a, () => {
    K.vgrad([K.col("bg0", C.bg), C.bg, K.col("bg2", C.bg)]);
    const t0 = S(L1), sc = scrollAt(t, t0), W0 = SR.win, r = K.T.radius || 22;
    ctx.save(); ctx.beginPath(); ctx.rect(W0.x, W0.y - 30, W0.w, W0.h + 60); ctx.clip();
    SR.items.forEach((name, k) => {
      const rv = K.fx.reveal(t, crossT(k, t0), { dur: SR.dur, dy: SR.dy });
      const y = SR.top0 + k * SR.pitch + sc + rv.dy;
      const edge = Math.min(1, K.clamp((y - W0.y) / SR.fadeTop, 0, 1), K.clamp((W0.y + W0.h - (y + SR.rowH)) / SR.trigger, 0, 1));
      const al = rv.a * edge;
      if (al <= 0.002) return;
      K.ui.card(SR.rowX, y, SR.rowW, SR.rowH, { alpha: al, r: Math.min(r, 20), shadow: 0.4 });
      K.text(name, SR.rowX + 50, y + SR.rowH / 2, { size: 38, weight: 800, color: C.ink, align: "left", alpha: al });
    });
    ctx.restore();
  }),
});
```
