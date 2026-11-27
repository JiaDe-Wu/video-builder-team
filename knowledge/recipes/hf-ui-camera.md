---
title: "Recipe card · hf-ui-camera: Product UI close-up camera (push in, follow the typing, pull back to the full view)"
date: 2026-11-01T20:30:00+08:00
lastmod: 2026-11-01T21:30:00+08:00
tags: [ai-dlc, reference]
status: draft
---

# hf-ui-camera: Product UI close-up camera

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: `kit/hf/components/ui-camera` (`HF.camera`), after "the camera is the editor" in motion-graphics explainer-default; verified in `sample-hf-kit-demo` s2 |

| Property | Value |
|---|---|
| Name | hf-ui-camera (product UI close-up camera) |
| One-liner | The UI is built at its native size; the camera gets close to one control, follows the typing to the right, pulls back to the full view once the result is out, then glides to the next feature; the whole segment has no cut |
| Applicable intents | I17 UI action (primary); I03 subject entrance (the UI); I18 chart (push in to a single readout) |
| Applicable worlds | flat-infographic, launch-keynote, brand-beat (primary); in cinematic-story and realistic-drama the UI appears only in a picture-in-picture screen, with `slow-push` |
| Applicable forms | Group C: ui-walkthrough, screen-story (primary); data-story can borrow the push-in to a readout |
| Engine | hyperframes (`kit/hf/components/ui-camera`); the canvas-layer equivalent is `K.cam`; there is no matching HyperFrames block (the UI blocks in the registry come with a fixed camera) |
| Duration | 0.6-1.2 s per move; after pushing in, hold until the action is done; after pulling back, hold >= 1 s so the viewer knows where they are |
| Energy | Medium |
| Status | Sample-verified (`sample-hf-kit-demo` s2 4.6-12.7 s: 1.7× close on the input box -> follow the caret -> 1.25× glide to the button -> 1.25× framing the table) |
| Reference implementation | `video-dlc/kit/hf/components/ui-camera/ui-camera.js`; sample film `sample-hf-kit-demo/compositions/s2-console.html` |
| Borrowed from | motion-graphics `skills/explainer-default/SKILL.md` (MIT): "The camera is the editor. No hard cuts.", "Camera moves are smooth eases (ease over 0.6–1.2 s) or heavily damped springs (z ≥ 0.95); nothing bounces", "the camera follows the caret", "the camera eases out to show the whole screen for a beat"; the conversion formula comes from motion-broll `M.scene`: screen = center + s × (world − focus) |

## Composition

- **The UI is built at 1:1 native size in the world** (sample: a 1500 × 860 sample console: title bar, input box, button, three result rows, one basis line); all text has a native size >= 28 px, larger once zoomed in.
- **Mark a fake UI as fake**: the title bar says "Sample UI" and under the data rows it says "Sample data: … not real results". Do not use screenshots of a real product.
- The camera has a single transform layer (translate + scale, origin 0 0), with no rotation or tilt (a UI with text is shown face-on, `craft-playbook.md` section 2).
- One camera position looks at one thing: the input box / the button / the table. Do not stop halfway through a push, between two controls.

## Timeline

| Moment | What happens |
|---|---|
| M(console) | The camera is at 1.7× against the input box (the dot from the previous scene lands in the status slot) |
| M(type) -> typing done | Follow: focus x = max(330, caret x + 120), blended in and out over 0.3 s at each end |
| Done + 0.5 | Hold 0.5 s, then move (explainer-default: hold 0.5 s after each result) |
| M(glide) -> +1.0 | Glide to the button: (800, 230) at 1.25×, easeInOutCubic |
| M(pull) -> +1.0 | Pull back: (750, 500) at 1.25×, the title bar just leaves the frame and the basis line is in the frame |
| After that | Hold and look at the result until the next scene |

## Parameters

| Parameter | Default | Feel when adjusting |
|---|---|---|
| `keys` | — | `[[t, fx, fy, s, ease?]]`; between two keys the default is easeInOutCubic |
| `spring` | — | If given, switches to springs for changing targets (default [8, 0.97]); z < 0.95 wobbles, do not |
| `follow` | — | `[{ from, to, fx, fy, blend 0.3 }]`: during this period the focus is given by a function (`caretX` of `hf-type-caret`) |
| `center` | [960, 540] | Where in the frame the focus lands; if the UI is in the left half use [1100, 540] |
| `drift` | 0 | Breathing push: fraction of zoom added per second, 0.004 ≈ 4% per 10 seconds |
| Zoom factor | 1.25-1.9 | The control takes 60-80% of the frame width; text height = native size × s, and must still be >= `text_min_px` after the pull-back |

## Known pitfalls

1. **The text you must read is smallest at the pull-back.** The first version of the sample pulled back to 1.12×, the table text went 36 px -> 40 px, and it could not be read on the phone-width (360 px) contact sheet; changed to 1.25× framing only the table. The full view of a UI and the details to read often cannot both be there: give the full view one beat, then push in to the detail.
2. **Text is cut at the edge of the frame.** When the pull-back frames the table, half the title-bar text was in the frame (frame at 9.55 s in the sixth pass of the sample); the focus y was changed from 470 to 500 so the whole title bar leaves the frame.
3. **The focus before and after the typing follow must connect**: the kf value at the moment typing ends must equal the follow function's value (786 in the sample), otherwise the camera snaps back when the follow ends.
4. **The cursor and ripples are not in the world**; convert them with the returned `toScreen` (see `hf-cursor-click`).
5. **Do not give the world `will-change`** (motion-broll Gotchas: things scaled by the camera get blurry if you add it).
6. Full-screen blur and large drop shadows are slower after zooming in; put the shadow on the cards, not on the world.

## Shot contract example

```json
{
  "id": "S03",
  "lines": [],
  "owner": "motion-designer",
  "intent": "ui-action",
  "recipe": "hf-ui-camera",
  "camera": {"move": "push", "s": [5.5, 7.6], "focus": [800, 230], "ease": "eIOC"},
  "transition_out": "in-shot",
  "energy": [2, 3],
  "must_show": [
    {"text": "Eval console · sample UI", "at_mark": "console", "within_s": 0.5, "min_px": 40},
    {"text": "Sample data: 3 of 50 items, not real results", "at_mark": "done", "within_s": 0.3, "min_px": 30}
  ],
  "rubric": ["Does each camera position look at only one thing?", "At the pull-back beat, can you tell it is the same UI?"]
}
```

## Implementation skeleton

```js
var ty = HF.typeOn(sc, $("q"), { at: L("type"), cps: 25, caret: $("caret"), x0: 132, x1: 666 });
var cam = HF.camera(sc, $("world"), {
  keys: [
    [0, 330, 208, 1.7],
    [L("type"), 330, 208, 1.7],
    [ty.end, 786, 208, 1.7],                 // same as the follow function's value at the moment typing ends
    [L("glide"), 786, 208, 1.7],
    [L("glide") + 1.0, 800, 230, 1.25],
    [L("pull"), 800, 230, 1.25],
    [L("pull") + 1.0, 750, 500, 1.25],
  ],
  follow: [{ from: L("type"), to: ty.end, fx: function (t) { return Math.max(330, ty.caretX(t) + 120); } }],
});
// cam.toScreen(t, x, y) computes screen positions for the cursor and for the dot handed over from the previous scene
```
