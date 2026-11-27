---
title: "Recipe card · hf-traveler: One continuous shot (the hero passes through stations, the camera follows, pulls back to show the whole route)"
date: 2026-11-01T20:30:00+08:00
lastmod: 2026-11-01T21:30:00+08:00
tags: [ai-dlc, reference]
status: draft
---

# hf-traveler: One continuous shot

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: `kit/hf/components/traveler` (`HF.traveler`), after motion-graphics explainer-engaging; verified in `sample-hf-kit-demo` s3 |

| Property | Value |
|---|---|
| Name | hf-traveler (one continuous shot) |
| One-liner | A dot (or a card) drops in from the previous scene and hops along a workflow station by station; each station lights up or moves when the dot touches it; the camera never cuts and keeps following the dot; at the launch it pulls back so the viewer sees the whole route, then dives back to the end point |
| Applicable intents | I05 cause and process (primary); I17 UI action (several steps in a row); I13 turn (the pull-back is the "so that's how it works" moment) |
| Applicable worlds | flat-infographic, launch-keynote, brand-beat (primary); in cinematic-story use a light dot crossing the scene instead (`dot-pass-through` from Series 1); not for realistic-drama or whiteboard-doodle |
| Applicable forms | Primary: ui-walkthrough, screen-story, concept-explainer (process); scale-journey can borrow the pull-back |
| Engine | hyperframes (`kit/hf/components/traveler`); similar HyperFrames component: `offset-path-traveler` (only moves along a path, no follow camera) |
| Duration | 0.5-0.7 s per station; reveal: pull back 0.9 s + hold ~1 s + dive back 0.9 s; the whole segment 6-9 s |
| Energy | Medium to High (the reveal is the high point of the segment) |
| Status | Sample-verified (`sample-hf-kit-demo` s3 12.2-20.5 s: three question cards -> judge toggle -> slow-motion launch + pull-back -> score panel) |
| Reference implementation | `video-dlc/kit/hf/components/traveler/traveler.js`; sample film `sample-hf-kit-demo/compositions/s3-course.html` |
| Borrowed from | motion-graphics `skills/explainer-engaging/SKILL.md` (MIT): station mechanics table, parabola + constant gravity, impact squash 1.25 × 0.8 for about 60 ms, flight stretch <= 1.15 × 0.9, follow camera (target = hero + 0.15 s velocity lead blended with station framing, critically damped w ≈ 6, precomputed), weights 0.7 / 0.15 / 0.85, pull-back 0.3× + rotateX 15-25°, slow motion 1 − 0.9·sin(πu)^0.6 |

## Composition

- **One large canvas** (the world, about 2-3 times the frame), with the stations fixed in the order they are passed; the route zigzags, down when dropping and up when launching (side view, so gravity makes sense). Sample: 2400 × 1400: a staircase of test-set cards (three 520 × 110 cards, each offset by 600 px, wider than the card, so the hero does not cross a card) -> the toggle at bottom right -> the score panel at bottom left.
- **The hero**: an accent-color circle, 56 px (50-70 px on screen); it is the brightest thing in the frame.
- **Station reactions**: a station lights up only when touched (opacity 0.35 -> 1, a light 10 px press), the toggle's knob is the hero (it slides over and the track turns green), and the score panel's number rolls after the landing.
- **Pull-back reveal**: ease out to a framing that fits the whole route (sample: 0.72×, pitch 10°), the hero scales up 1.6× and gets a glow; then dive back to the end point.

## Timeline

| Moment | What happens |
|---|---|
| M(course) | The canvas fades in with blur (continuing from the previous scene); the hero drops from above the frame (in the previous scene it flew out at the top, with matching x) |
| M(hit1), M(hit2), M(hit3) | Lands on card 1, 2, 3 (parabola, 0.5 s per hop); a 60 ms squash on landing, the card lights up |
| M(toggle) | Hops into the left side of the toggle, holds 0.13 s, then slides to the right side in 0.5 s; at M(toggle-on) the track changes color, "Off -> On" |
| M(launch2) | Launch: the physical flight of 1.15 s is spread over 2.75 s of real time (slowmo 0.7), slowest at the apex |
| M(reveal) -> +0.9 | The camera stops following and eases out to the full-route framing; holds until M(dive) |
| M(dive) -> +0.9 | Dives back to the end point, arriving at the same moment as the hero lands (M(score)) |
| After M(score) | The end point reacts (number rolls); hold >= 1 s |

## Parameters

| Parameter | Default | Feel when adjusting |
|---|---|---|
| `contacts` | — | `[{ t, x, y, move, anchor, zoom, flight, slowmo, squash }]`; the `move` of point i says "how to get here from the previous point": `hop`, `launch`, `slide`, `hold` |
| `g` | 4000 px/s² | Constant for the whole film; in the sample, a 0.5 s hop with a 170 px drop has an apex about 54 px high |
| `flight` | = real duration | Set the physical flight time first from the apex height you want: h = ½·g·t² |
| `slowmo` | — | 0.7: slower by 2.3× on average; 0.9: 10× slower at the apex, 4.6× on average |
| `size` | 56 | 50-70 px on screen (engaging's recommendation) |
| `w` / `lead` | 6 / 0.15 s | The larger w, the tighter the camera; lead makes the camera look a bit further in the direction the hero is heading |
| `anchor` / `zoom` | contact point / 1 | For interaction the station takes half the frame width (sample 1.2-1.25) |
| `reveal` | — | `{ at, dur 0.9, fx, fy, zoom, tilt 15, heroScale 1.6, back }` |

## Known pitfalls

1. **Text gets small on the pull-back.** The engaging original pulls back to 0.3×; our `text_min_px` of 26 does not allow that: at 0.72× card text of 40 px becomes 29 px. Keep station text >= 40 px and do not pull back below 0.65× (see section 4 of `practice-motion-design.md`).
2. **Pitch makes the bottom larger and the top smaller**: at rotateX 10° the bottom edge expands by about 40 px; in the first version of the sample the bottom edge of the score panel was cut off, fixed by changing the framing center fy 700 -> 740 and the zoom 0.75 -> 0.72.
3. **The hero can cross text.** Falling from above to the first station it crossed the "Test set · 50 items" label (fourth pass of the sample); the label was moved below the card. When laying out the route, draw the bounding box of each parabola and avoid all text that has to be read.
4. **Handing the hero over between two scenes**: the dot of the previous scene flies out at the top of the frame and the dot of this scene drops in from the top; the x of leaving and entering must match (sample: s2 leaves at x ≈ 650, s3 enters at x ≈ 648); for the 0.3 s in between there is no hero on screen, which is cleaner than letting it cross the cross-dissolve of the two scenes.
5. **The camera needs history, so precompute it**: integrate at 1/240 s and store a table (about 6000 points for 26 s), and look up and interpolate on seek; if you change a contact point, the whole segment has to be recomputed (the component does this automatically when it is built).
6. **The dive-back passes the earlier stations**: after the launch the camera keeps following the hero, and on the dive back it sweeps over the cards; the sample dims the stations already passed to 0.45 opacity at M(dive), so the end point is the only focus.

## Shot contract example

```json
{
  "id": "S05",
  "lines": [],
  "owner": "motion-designer",
  "intent": "causal",
  "recipe": "hf-traveler",
  "fallback_recipes": ["hf-ui-camera"],
  "camera": {"move": "reveal-pull", "s": [15.3, 17.1], "focus": [1220, 740], "ease": "eIOC"},
  "transition_out": "cross-dissolve",
  "energy": [3, 4],
  "must_show": [
    {"text": "Test set · 50 items (sample)", "at_mark": "hit1", "within_s": 0.3, "min_px": 40},
    {"text": "LLM review", "at_mark": "toggle-on", "within_s": 0.3, "min_px": 40}
  ],
  "max_focus": 1,
  "rubric": ["Can the order of the three stations be read at a glance at the pull-back?", "Does the hero cross any text that has to be read?"]
}
```

## Implementation skeleton

```js
var tv = HF.traveler(sc, {
  world: $("world"), view: $("view"), hero: $("hero"), size: 56, g: 4000, dur: DUR,
  start: [900, 420, 1.2],
  contacts: [
    { t: 0.1, x: 640, y: -150 },
    { t: L("hit1"), x: 640, y: 272, move: "hop", anchor: [900, 420], zoom: 1.2 },
    { t: L("hit2"), x: 1160, y: 442, move: "hop", anchor: [1180, 540], zoom: 1.2 },
    { t: L("toggle"), x: 2100, y: 940, move: "hop", anchor: [2010, 880], zoom: 1.25 },
    { t: L("toggle") + 0.63, x: 2190, y: 940, move: "slide" },
    { t: L("launch2"), x: 2190, y: 940, move: "hold" },
    { t: L("score"), x: 300, y: 872, move: "launch", flight: 1.15, slowmo: 0.7, anchor: [610, 1090], zoom: 1.2 },
  ],
  reveal: { at: L("reveal"), dur: 0.9, fx: 1220, fy: 740, zoom: 0.72, tilt: 10, back: L("dive") },
});
// Station reactions: tween at the contact time (do not tween the transform of world, view or hero; the driver owns them)
var e = HF.springEase(HF.SPRING.settle);
tl.fromTo("#card1", { opacity: 0.35, scale: 0.96 }, { opacity: 1, scale: 1, duration: e.duration, ease: e.ease }, L("hit1"));
```
