---
title: "Recipe card · hf-cursor-click: Cursor click (arc, early arrival, press, ripple, hover state)"
date: 2026-11-01T20:30:00+08:00
lastmod: 2026-11-01T21:30:00+08:00
tags: [ai-dlc, reference]
status: draft
---

# hf-cursor-click: Cursor click

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: `kit/hf/components/cursor-click` (`HF.cursor`), numbers taken from motion-broll and teardown; verified with the "Start eval" click in `sample-hf-kit-demo` s2 |

| Property | Value |
|---|---|
| Name | hf-cursor-click (cursor click) |
| One-liner | An ordinary macOS arrow comes in along a slight arc, pauses before the click, shrinks a little when pressed while the button is pressed down too, a ripple spreads from the click point, and the button changes to its next state |
| Applicable intents | I17 UI action (primary); I15 call to action (pressing the main button) |
| Applicable worlds | flat-infographic, launch-keynote, brand-beat (primary); in cinematic-story and realistic-drama only inside a picture-in-picture screen; not for whiteboard-doodle (use a hand-drawn hand) |
| Applicable forms | Group C: ui-walkthrough, screen-story (primary); can be borrowed for a product segment in launch-reveal |
| Engine | hyperframes (`kit/hf/components/cursor-click`); canvas-layer counterparts: `K.fx.cursorPath`, `K.fx.drawCursor`, card `fx-07-magnet` |
| Duration | Move 0.6 s, pause 0.16 s before the click, pause 0.22 s after the click before leaving; ripple 0.55 s; the result of every click holds >=2.5 s (a UI state the viewer must be able to read) |
| Energy | Medium |
| Status | Sample-verified (`sample-hf-kit-demo` s2: click at 8.0 s, press, ripple, hover brightens, the button turns into "Evaluating") |
| Reference implementation | `video-dlc/kit/hf/components/cursor-click/cursor-click.js`; `core.js` -> `HF.path`, `HF.presses`; sample film `sample-hf-kit-demo/compositions/s2-console.html` |
| Borrowed from | motion-graphics `skills/motion-broll/engine/motion.js` `M.path` (quintic smoothing + arc 0.06), `M.presses`, the arrow path in `build.py`; `explainer-default/SKILL.md` "arriving a beat before it clicks, with a small press dip and a soft ripple on the clicked control. Hover states change."; teardown `sims/cessna-shared/film.js` `makeCursor` (arrives 0.16 s early, pauses 0.22 s, ripple 0.55 s), `console.js` `pointer` (MIT) |

## Composition

- The cursor sits on a layer in **screen space** (outside the camera world) and keeps its size on screen (44 px wide); the button is in the world, and the component uses `camera.toScreen` to convert the click position to screen coordinates.
- Arrow: black fill, white stroke 2.6, light drop shadow; the tip is at (3, 3), and on press the arrow scales around the tip.
- Ripple: a 3 px ring in the accent color, diameter 64, spreading from the click point.
- The clicked button: gets the class `is-hover` during hover (write the style yourself, for example 12% brighter); on press it is pushed down 3.5% (use the CSS `scale` property, so it does not take over `transform`).
- After the click the cursor moves out of the frame; do not leave it parked on text that has to be read.

## Timeline

| Moment | What happens |
|---|---|
| M(click) − 0.16 − 0.6 | The cursor leaves its previous position (the first segment enters from outside the bottom right of the frame) |
| M(click) − 0.16 | Reaches the button and stops (the hover state starts at M(click) − 0.21) |
| M(click) − 0.07 | The press starts (spring [45, 1]); the cursor shrinks to 0.87 and the button to 0.965 |
| M(click) | The ripple starts; the button's state change is anchored on this moment (the seq of `hf-state-morph`) |
| M(click) + 0.035 | Spring back (spring [22, 0.72]) |
| M(click) + 0.22 | The cursor leaves |
| M(click) + 0.55 | The ripple is gone |

## Parameters

| Parameter | Default | Feel when adjusting |
|---|---|---|
| `taps` | none | `[{ t, x, y, el, hover }]`; write x, y in world coordinates (when there is a `camera`) |
| `size` | 44 | 40-48 on a 1920-wide frame; do not enlarge the cursor even when the camera pushes in close |
| `arc` | 0.06 | Arc height = 0.06 x distance; 0 is a straight line (looks like a machine), > 0.12 looks like it is drawing an arc |
| `arrive` / `leave` | 0.16 / 0.22 | "Arrive a beat early": at 120 BPM a beat is 0.5 s, and 0.16 s is the shortest time in which the pause can be seen |
| `travel` | 0.6 | Duration of each move; > 1.0 looks hesitant |
| `ripple` | `{ dur: 0.55, d: 64 }` | The ripple scales 0.35 -> 1.25, opacity 0.85 -> 0 |
| `start` / `exit` / `show` | outside bottom right / none / whole shot | Hidden outside `show: [a, b]`; `exit: [t, x, y]` moves the cursor out after the click |

## Known pitfalls

1. **Do not write the press squash twice.** `hf-state-morph` also has a `presses` parameter; if the button is pressed both by the cursor's `taps.el` and by the shape's `presses`, it is squashed by 7%. The sample film kept only the cursor's.
2. **Do not put the cursor inside the camera world**, otherwise it grows with the camera push (motion-broll Gotchas: "Keep the cursor inside the frame at every camera zoom").
3. **The layout check reports the cursor as "escaped_container"** (info level): the cursor's coordinates are screen coordinates and are outside its parent element's bounds; this is normal.
4. **The hover state cannot use a CSS transition** (lint reports `css_transition_used`); it can only be a hard switch between two states or be handed to the timeline.
5. **Let the result hold long enough**: for UI actions, "a state that has to be understood holds >=2.5 s" (`_router.md` I17). In the sample film, three verdict rows take 2.5 s after the click to finish appearing, and then hold another 1.5 s.

## Shot contract example

```json
{
  "id": "S04",
  "lines": [],
  "owner": "motion-designer",
  "intent": "ui-action",
  "recipe": "hf-cursor-click",
  "fallback_recipes": ["fx-07-magnet"],
  "camera": {"move": "push", "s": [6.6, 7.6], "focus": [800, 230], "ease": "eIOC"},
  "energy": [2, 3],
  "must_show": [
    {"text": "Start eval", "at_mark": "glide", "within_s": 1.0, "min_px": 40},
    {"text": "Evaluating", "at_mark": "run", "within_s": 0.6, "min_px": 40}
  ],
  "rubric": ["Does the cursor pause before it clicks?", "Is the button's change after the click visible at a glance?"]
}
```

## Implementation skeleton

```html
<div class="hf-cam-view"><div id="world"> … sample UI (the button #run is in the world) … </div></div>
<div id="cursor-layer"></div>
<style> #run.is-hover { filter: brightness(1.12); } </style>
<script>
  (function () {
    var T0 = 4.6, L = function (n) { return M(n) - T0; }, DUR = 8.1;
    var tl = gsap.timeline({ paused: true }), sc = HF.scene(tl, DUR);
    var cam = HF.camera(sc, document.getElementById("world"), { keys: [[0, 800, 230, 1.25]] });
    HF.cursor(sc, document.getElementById("cursor-layer"), {
      camera: cam, start: [1720, 760],
      taps: [{ t: L("click"), x: 1262, y: 222, el: document.getElementById("run") }],
      exit: [L("click") + 1.3, 1950, 980], show: [L("click") - 1.0, L("click") + 1.4],
    });
    sc.done();
    window.__timelines["s2"] = tl;
  })();
</script>
```
