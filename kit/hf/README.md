---
title: "kit/hf: HyperFrames-native component library (13 components, interfaces, matching forms)"
date: 2026-11-01T19:40:00+08:00
lastmod: 2026-11-02T00:30:00+08:00
tags: [ai-dlc, reference]
status: draft
---

# kit/hf: HyperFrames-native component library

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: 13 components (the closed-form spring in core + 12 component directories), ported from three open-source repositories (MIT): claude-motion, teardown, motion-graphics; numbers as in the original repositories; the sample film `sample-hf-kit-demo` (26.1 s) uses all 13 |
| v0.2 | 2026-11-02 | On-screen text and aspect ratio (section 1 addendum): `HF.text(id, version?)` and `HF.fill(root)` take text from `tools/content.json`; `mask-reveal`, `beat-type`, `type-caret`, `highlight-sweep`, `roll-number` take one more id parameter, existing parameters unchanged; `HF.frame()` and `HF.byAspect()` read the aspect ratio; the `ui-camera` target point, the `traveler` viewport and the `.hf-row` width now follow the aspect ratio by default |

Pick a component and set its parameters here first; write from scratch only if none fits, and propose any general-purpose piece you write to the orchestrator for the library. Each component has a recipe card (`knowledge/recipes/hf-*.md`, indexed in section 2.4 of `knowledge/recipes/README.md`).

## 1. How to use

1. Install into a project: `python3 <video-dlc>/kit/hf/use.py <project-dir>` (the world comes from `world` in `project.json`, or add `--world`). It writes `assets/hf/hf.js`, `hf.css`, `world.css`, `world.js`. Re-run after changing the component library or the world.
2. Reference them in the `<head>` of `index.html` in this order (the sample film `../sample-hf-kit-demo/index.html` does exactly this):

   ```html
   <script src="https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js"></script>
   <link rel="stylesheet" href="assets/hf/world.css" />
   <link rel="stylesheet" href="assets/hf/hf.css" />
   <script src="assets/hf/world.js"></script>
   <script src="assets/hf/hf.js"></script>
   ```

3. In every sub-composition: build your own paused timeline `tl`; hang the components that compute per frame on a scene driver `sc = HF.scene(tl, DUR)`; finish with `sc.done()`; then register `window.__timelines["<id>"] = tl`. Times are the sub-composition's local seconds; take film-level times from the marks `M("name")` and subtract the host's `data-start` (in the sample film: `L = name => M(name) - T0`).
4. In every component directory, `<name>.html` is a snippet you can copy directly (HTML + a call); the parameters are documented in the header comment of `<name>.js`.

## 1 addendum. On-screen text and aspect ratio (v0.2)

**Text to be read on screen comes only from `tools/content.json`** (each entry has `text`, an optional `alt` per version, and, for numbers, a `source`). Before rendering, `tools/inject_data.py` writes it into `window.CONTENT` in `index.html`, and the current version into `window.VARIANT`; the `<head>` of `index.html` must contain these three marker pairs (the starter's `index.html` has them; keep them when you rewrite it):

```html
<script>
  window.MARKS = /*MARKS-BEGIN*/{}/*MARKS-END*/;
  window.CONTENT = /*CONTENT-BEGIN*/{}/*CONTENT-END*/;
  window.VARIANT = /*VARIANT-BEGIN*/null/*VARIANT-END*/;
</script>
```

| Usage | What it does |
|---|---|
| `HF.text("c01.title")` | Text for the current version: if `alt` has the version in `window.VARIANT` it is used, otherwise `text`; an unknown id throws |
| `HF.text("c01.title", "B")`, `HF.text(id, null)` | Pick the version; only the original text |
| `<div id="c01-t" data-text="c01.title"></div>` + `HF.fill("#c01")` | At build time, fill every `data-text` inside a DOM block. Do it before the components that split text (`maskReveal` splits the filled text) |
| `HF.maskReveal(tl, "#c01-t", { text: "c01.title" })` | Mask reveal takes the id directly; for several lines pass an array, one id per line |
| `HF.beatType(tl, root, { words: [{ id: "c01.w1", beats: 2 }] })` | Each word of the beat-synced type gets an id (no `text`) |
| `HF.typeOn(sc, el, { text: "c02.query" })` | The full text to type |
| `HF.highlight(tl, el, { text: "c04.key" })` | The text under the highlight (when combined with `maskReveal`, call `HF.fill` first and pass no id to either component) |
| `HF.rollNumber(sc, el, { id: "c03.score" })` | The end value and decimals come from the first number in that text ("86 / 100" -> 86); the number's source is in `source` in content.json, so the number on screen and the claims table are the same one |

The old parameters that give text or numbers directly still work. Take text only at build time; do not call `HF.text` inside scene-driver callbacks.

**Aspect ratio**: `tools/inject_data.py` writes `<html data-aspect>` and the viewport from `VDLC_ASPECT` (`aspect` in `tools/versions.json`, by default derived from `size` in `project.json`), rewrites the full-frame composition nodes in `index.html` and `compositions/*.html` to 1920x1080, 1080x1920 or 1080x1080, and adds `data-aspect` to those nodes. Layout changes per aspect ratio; nothing is cropped:

- CSS: write `[data-aspect="9:16"] #c04-title { top: 760px; font-size: 84px; }` in the sub-composition's own `<style>`. HyperFrames prefixes every selector of a sub-composition with its own prefix, so `html[data-aspect...]` does not work; write it as above (the attribute is on the sub-composition's root node). Full-frame sizes in `index.html` use `var(--vdlc-w)` and `var(--vdlc-h)`.
- JS: `HF.frame()` -> `{ aspect, w, h, cx, cy, portrait, square }`; `HF.byAspect({ "16:9": 0.72, "9:16": 0.44 })` takes the parameter for this aspect ratio (camera zoom, station coordinates); an aspect ratio you do not list uses the 16:9 value. It reads the attribute and does not measure the DOM.
- Component defaults follow the aspect ratio: the `ui-camera` target point is the frame center, the `traveler` viewport is the frame size, the `.hf-row` width is the frame width. Replace hand-written 960, 540, 1920 with values from `HF.frame()`.

What changes for each aspect ratio (side by side becomes stacked, safe areas, font sizes): see `knowledge/versions/README.md`.

## 2. Component list

"Form" uses the short names in `knowledge/forms/`; "Generic" = not tied to a form. The sample column says which part of `sample-hf-kit-demo` uses the component.

| Component | What it does | Main parameters (defaults) | Form | Source | Sample |
|---|---|---|---|---|---|
| `spring` (in `core.js`) | Closed-form spring: use as a GSAP ease (`HF.springEase`), or stack into a value with several target changes (`HF.track`); any seek gives the same result | Presets `HF.SPRING.*`: MORPH [15, 0.84], FAST [27, 0.86], SLOW [12.5, 0.9], CAM [7.5, 1], settle (6.3% overshoot), heavy (4.2%), pop (30%) ...; `HF.fromRemotion(d, k, m)` | Generic | motion-broll `motion.js`; claude-motion motion-design section 3 | whole film |
| `mask-reveal` | Text slides up from below a clipping box and rotates from 5 degrees to straight; by line / word / character; on exit it keeps sliding up and out | `mode` word, `stagger` 0.09, `dur` 0.8, `tilt` 5, `travel` 118%, `out`, `outDur` 0.45 | Generic (mainly for titles in Group D and Group B) | claude-motion `Mask`, `EffortVideo` title | end of s4 |
| `roll-number` | Odometer-style rolling digits (one 0-9 strip per digit, with carry), motion-blurred when rolling fast; `HF.rollSwap` flips between two values vertically | `to`, `from` 0, `at`, `dur` 1.2, `ease` out, or `steps` + spring; `decimals`, `blur` 6 | Generic (mainly data-story, before-after) | claude-motion `Sanitizer` counter, `Roll`; explainer-high-energy | s2 counter, s3 score, s3 off -> on |
| `drift-grid` | Background: a dot grid drifting up-left at 4 and 7 px/s, solid in the center, faded at the edges; the glow follows the state; vignette | `vx` 4, `vy` 7, `spacing` 36, `r` 1.15 (dark) / 2.2 (light), `glow` 0..1, `glowX/Y` | Generic | claude-motion `Background` | root composition |
| `grain-boil` | Film grain (a small seeded-noise image rotated at 30 Hz); hand-drawn line wobble (feTurbulence, seed changes at 12 Hz) that fades out as quality rises | Grain `opacity` 0.09 (dark) / 0.05 (light); wobble `amount` (number or f(t)), `freq` 0.022, `scale` 9 | grain generic; wobble: character-fable, concept-explainer, before-after (draft state) | claude-motion `Grain`, `WobbleFilter`; explainer-high-energy | root composition grain; s1 "going by gut feel?" wobble |
| `cursor-click` | Cursor: arc movement, arrives 0.16 s before the click, press squashes 13%, ripple of 0.55 s at the click, hover state; can convert world coordinates to screen coordinates per camera | `taps [{t, x, y, el}]`, `size` 44, `arc` 0.06, `arrive` 0.16, `leave` 0.22, `camera` | ui-walkthrough, screen-story; the product segment of launch-reveal | motion-broll `M.path`, `M.presses`; teardown `makeCursor` | s2 click on "Start evaluation" |
| `state-morph` | One shape without a cut: width, height, radius and fill change by spring; text enters after the container moves, and leaves before the next morph; `HF.liquid` indicator with a fast leading edge and slow trailing edge | `states`, `seq`, `spring` MORPH, `vis {din 0.07, lin 0.26, lout 0.12, blur 12}`; liquid `lead` FAST, `trail` SLOW | ui-walkthrough, screen-story; launch-reveal | motion-broll `M.scene`, `M.vis`, Liquid indicator | s2 button in three states (liquid only snapshot-tested) |
| `beat-type` | Beat-synced kinetic type: each word gets N beats, its own treatment and background, word changes are hard cuts on the beat; blocks are staggered by 1/16 notes, slide in with blur, settle with 6.8% overshoot | `bpm` 120, `at`, `words [{text, beats, look: plain/invert/accent/bracket, out}]`, `dx` 140, `blur` 14, `spring` impact | Group D: launch-reveal, kinetic-manifesto, beat-montage | explainer-high-energy Kinetic triplet | s1 opening four words |
| `traveler` | One continuous shot: the protagonist passes through a series of stations, jumping and landing on a parabola (constant gravity), squashing 1.25 x 0.8 on impact, stretching <= 1.15 in flight; the camera follows with critical damping (precomputed at 1/240 s); pulls back to reveal the whole route, with tilt | `contacts [{t, x, y, move, flight, slowmo, anchor, zoom}]`, `g` 4000, `w` 6, `lead` 0.15, `reveal {at, fx, fy, zoom, tilt, back}` | ui-walkthrough, screen-story, concept-explainer (process); scale-journey can borrow it | explainer-engaging | s3 test set -> review switch -> score |
| `ui-camera` | Interface close-up camera: push in on a control, follow the typing, pull back to the full view; keyframe easing or heavily damped spring; `toScreen` converts for the cursor | `keys [[t, fx, fy, s, ease]]`, `spring` (z >= 0.95), `follow [{from, to, fx}]`, `center` | ui-walkthrough, screen-story; data-story (push in to one readout) | explainer-default camera; motion-broll conversion formula | whole of s2 |
| `type-caret` | Type out character by character + caret (steady while typing, toggles every 1/2.4 s once stopped); gives the camera a caret x | `at`, `cps` 25, `caret`, `blink` 2.4, `x0/x1` | screen-story, ui-walkthrough; kinetic-manifesto | explainer-default; claude-motion PromptBar | s2 input box |
| `highlight-sweep` | A light accent-colored block sweeps left to right behind a keyword (or a marker covering the lower half) | `at`, `dur` 0.5, `alpha` 0.18, `mode` box / marker, `out` | Group B, Group C; the end cards of launch-reveal and kinetic-manifesto | explainer-default | s4 "measure first" |
| `blur-dissolve` | Scene handover: the previous layer fades out with blur (0.35 s), the next fades in with blur (0.4 s); can do only one half | `dur` 0.35, `inDur` 0.4, `inDelay` 0.05, `blur` 12 | Group A; timeline-chronicle; can be borrowed for the "title -> interface" handover in Group C | explainer-default; motion-broll `M.vis` | s2 in and out, s3 in and out, s4 in |

## 3. Rules (break them and rendering fails)

- **The picture is a pure function of time.** No Math random functions, no reading the current time, no `requestAnimationFrame`, no CSS `transition` / `animation` (the HyperFrames lint reports them). For randomness use `HF.rng(seed)` (mulberry32) or `HF.hash(n)`.
- **The scene driver covers [0, dur] with one tween.** The renderer triggers onUpdate on seek (`suppressEvents=false`), and several render processes seek in their own order, so every callback must compute from t from scratch and not read the previous frame's state. Things that need "history" (the follow camera of `traveler`) are precomputed at 1/240 s at build time and stored in a table.
- **One property has one writer.** For elements whose `transform` the driver writes (camera world, protagonist, the shape of `state-morph`), do not also tween their transform with GSAP; to fade in or out, wrap them in an outer shell (the sample film's s3 `#s3-fade`). The press squash of `cursor-click` writes the CSS `scale` property and does not use `transform`.
- **Do not measure the DOM in callbacks** (`getBoundingClientRect` and `getComputedStyle` get lint warnings, and the seek order differs per process). Use hard-coded coordinates. For English, glyph widths differ, so measure each line once outside the callbacks (at build time) and store the coordinates; do not read them from the DOM in a callback. Mandarin text only: a full-width character is 1 em wide, so positions can be computed directly (in the sample film's s1, the position of the full stop is computed this way).
- **Text to be read stays in the DOM**, and its size is counted in rendered pixels (camera zoom x font size), not below `text_min_px` in `spec/film.json`.
- **When the same element enters and then leaves**, add `immediateRender: false` to the exit tween (`blur-dissolve` already does), otherwise the exit tween's start values override the pre-entry state at build time and frame 0 is wrong.
- **Render with the chrome-headless-shell that ships with HyperFrames.** When the sample film was made on 2026-11-01, `hyperframes@0.8.133 render` with `HYPERFRAMES_BROWSER_PATH` pointing at the system Chrome cropped the bottom 86 px off the rendered sub-compositions (viewport 1920 x 994), and neither `check` nor `snapshot` showed it. Retries with a minimal case (with and without a sub-composition) did not reproduce it, and the bottoms of two older films, vdlc-hf-flat and vdlc-hf-keynote, are intact, so the cause is unknown. Without this variable both cases work, so the starter's `npm run render` no longer sets it; for the final film, still pull frames from the encoded file and check the bottom, following `practice-review-loop.md`.

## 4. What was not ported

| Item | Where | Why it was not moved |
|---|---|---|
| The Remotion components themselves (React + `useCurrentFrame`) | claude-motion `src/` | Our engine is HyperFrames; only the numbers and the method were taken, rewritten as GSAP timelines |
| 3D machines, the three.js stage, bloom, GTAO, the `warm.js` shader warm-up | teardown `sims/`, claude-motion `sims/kit/stage3d.js` | Short corporate films have no use for realistic 3D machinery; the rules (bloom below 1.0, roughness >= 0.45) are in `knowledge/books/practice-motion-design.md` |
| `capture.mjs`, `sheet.mjs`, `render.mjs` (frame-by-frame screenshots + motion blur) | the three repositories | HyperFrames renders itself; for contact sheets use our `tools/vsheet.py`. Motion blur (sub-frame tmix) was not moved, see section 5 |
| Procedurally synthesized sound (`sfx/`, `buildAudio`) | claude-motion, teardown, motion-graphics | Sound belongs to the Composer and Sound Designer; the sample film has its marks ready in `tools/marks.json` |
| 3D cube field, particle flow gathering into a ring, liquid morph (the "signature visual" of high-energy) | explainer-high-energy | Each is custom imagery for a single film, so parameterizing it pays off little; when needed, write it from the card's description and propose it to the component library afterwards |
| HUD viewfinder (`SCENE 02 / 07`, timecode, 12-14 px) | explainer-high-energy | The size is below our `text_min_px` of 26, and it reads as a "sample film" rather than a corporate film; `beat-type` kept only the four-corner viewfinder |
| Handwriting that draws itself (the fourth kind in the kinetic triplet) | explainer-high-energy | It needs stroke-by-stroke path data; the whiteboard-doodle world has the `doodle-draw-on` card and the registry's `hw-*` block |
| The interface "thinking" shimmer, stacked result cards with depth-of-field blur | explainer-default | The shimmer exists as `fx-10-shimmer`; full-screen blurred screenshots are slow, so no component |
| Loop seam (`track` period, `seek(t % duration)`) | motion-broll, explainer-engaging | `HF.track` supports a period parameter; we have no use for looping the whole film, so no scene-level loop |

## 5. Still open

- Motion blur: all three repositories use sub-frame accumulation (4-8 sub-frames, tmix); the render of HyperFrames 0.8.133 has no sub-frame option. Fast movement (the protagonist's flight, a sharp camera push) currently has no trail.
- The DOM probe does not read these components yet (M2): the cells of `roll-number` and the blocks of `beat-type` need `must_show` written per unit; for now check them yourself with the contact sheet.
- When `traveler` pulls back to reveal, the text at the stations is shown at 0.72x; in the sample film card text goes from 40 px to about 29 px. If station text must be smaller than that, enlarge the font or pull back less.
