---
title: "L2 transition selection: choose by form group first, then by emotional function; how to do it with the kit and HyperFrames blocks, durations, and rules against overuse"
date: 2026-11-01T01:56:50+08:00
lastmod: 2026-11-01T09:14:27+08:00
tags: [ai-dlc, reference]
status: draft
---

# L2 transition selection

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: 9 transitions (match cut, iris open from a light source, cross dissolve, push, white flash, line carry, foreground occlusion hiding the cut, dip to dark, relight on the same composition), plus the hard cut and in-shot change; a selection table by emotional function, implementation snippets, whole-film budget |
| v0.2 | 2026-11-01 | Reworked for form-first v1.0: selection now starts from the form group (A/B/C/D); the table by emotional function states that it mainly serves group A; added two transitions: `grow-from` (the next picture grows out of the previous one, first choice for groups B/C/D) and `beat-cut` (cut on the beat, landing on the bar line, for group D and the loop type of group C); new section 6 mapping to HyperFrames transition blocks, shader transitions count toward the full-frame impacts <= 3; examples are labeled with their form; time points are written as hanging on anchors (audit 4.6) |

In 2.5 the Director writes a `transition_out` for each shot, and the Editor finalizes it in 3.4 (transitions between acts belong to the Editor). `craft-playbook.md` section 6 is the overall guideline, and this file goes into implementation. For the conventions of names such as `S, E, D, C, ctx` and `L1` in the snippets see `../recipes/README.md` 3.3; functions such as `drawScene` and `drawDesk` stand for your own scene drawing functions.

Time points hang on anchors (line, beat, unit, marker). `S(L1)` and `E(L1)` in the snippets are line anchors; in a film without narration the cut points hang on beats (`B(bar, beat)`) or units (`U(id)`). **The check chain currently supports line anchors only**; beat, unit and marker anchors are M2 work.

Forms of the examples: Series 1 (`series1-story-v2`) is a first-person monologue; `series1-verify-60s` is a concept explainer; `sample-agent-30s` is a launch reveal (120 BPM, no narration).

## 1. Choose by form group first, then by emotional function

### 1.1 Look at the form group first

| Form group | First choice | Alternatives | Use sparingly |
|---|---|---|---|
| A follows the person | Choose by the emotional-function table in 1.2: `match-cut`, `cross-dissolve`, `light-iris`, `relight`, `dip-to-dark` | `occlusion-cut`, `grow-from` | Full-screen push, white flash (read as slide deck or variety show in CS and RD) |
| B follows the content | `grow-from` (the same picture morphs in place or gains a layer, few full-screen changes, form survey 4.5); to change topic use `push-slide` or a chapter card | `hard-cut`, `line-carry`, `match-cut` | Dissolve (in an explainer it reads as "time has passed"; except for time passing in the timeline form); 3D flip |
| C follows the interface | `grow-from` (one shape, never cut, morphing between states, `twoclipping-402193`); the camera pushes and pulls continuously over one desktop, no hard cuts (`jake11moran-414633`) | `beat-cut` (loop type, one state per beat), `hard-cut` | Dissolve, white flash |
| D follows the rhythm | `beat-cut` (cut points land on the beat, the transition no longer than half a beat); `grow-from` (the transition itself demonstrates a feature) | `match-cut` (the gold dot swallows the picture), `push-slide` (half-beat version), `white-flash` (counted toward <= 3) | Slow dissolve across beats |

### 1.2 Then choose by emotional function (mainly serves group A)

The table below chooses by "which way the audience's thought has to go", comes from the editing experience of narrative films, and mainly serves group A (films with an emotion curve). Groups B, C and D use its rows "change topic", "time passing", "echo" and "ending"; for the rest, 1.1 applies.

| At this cut point, which way the audience's thought has to go | First choice | Alternative | Do not use |
|---|---|---|---|
| Continue (the next step of the same thought) | `hard-cut`, or `in-shot` (no cut, change within the shot) | Push or move within the shot | `cross-dissolve` (it will be read as time passing) |
| Change topic, change chapter | `push-slide` (FI, BB); chapter card; WD clear and redraw | Hard cut plus a breadcrumb change | 3D flip, cube, page curl |
| Time passing | `cross-dissolve` | `relight` (light changes on the same picture); objects such as a calendar page turning | Hard cut (will be read as the same moment) |
| Emotion sinking, reflection | Slow `cross-dissolve`; `dip-to-dark` | Darken first, then cut | Fast cut, `white-flash` |
| Emotion rising, reveal | `light-iris`; `match-cut` (a shape carries the meaning across) | `white-flash` (counted toward <= 3 in the whole film) | Slow dissolve (deflates) |
| Interruption, surprise | `hard-cut` + a sudden change of sound (cut to silence or to loud) | - | Any soft transition |
| Echo, return to the opening | `match-cut` (same composition and element positions as the opening); `relight` (same scene, new light) | - | - |
| Same place, a small jump in time; a person enters | `occlusion-cut` | `cross-dissolve` | - |
| Two scenes with a graphic kinship | `line-carry` | `push-slide` | - |
| Ending | `dip-to-dark` (fade to black after a still frame of >= 3 seconds) | - | Hard cut to black |
| The next picture has to come from the previous one (first choice for groups B, C, D) | `grow-from`: an element of the previous shot becomes the structure of the next | `match-cut`, `line-carry` | Replacing the whole screen with another card (like flipping slides) |
| Following the music (group D; the loop type of group C) | `beat-cut`: cut points land on the beat, the first beat of a bar strongest; the transition no longer than half a beat (`../worlds/brand-beat.md`, "no transition longer than half a beat") | `push-slide` (half-beat version), `white-flash` (counted toward <= 3) | Slow dissolve across beats |

Any transition can be combined with "sound leads or lags": the ambience and music of the next scene come in 0.3-1.0 seconds early, or the sound of the previous scene continues for 0.3-1.0 seconds (`craft-playbook.md` 6.1).

Values of the contract `transition_out`: `hard-cut`, `in-shot`, `match-cut`, `light-iris`, `cross-dissolve`, `push-slide`, `white-flash`, `line-carry`, `occlusion-cut`, `dip-to-dark`, `relight`, `grow-from`, `beat-cut`. A HyperFrames-native film can write the block name directly (section 6); the check does not read this field.

## 2. Whole-film budget

1. Apart from hard cuts and in-shot changes, a film uses <= 3-4 kinds of transition; the same emotional function always uses the same transition.
2. The transition duration is taken from the two shots around it and **must not eat into the hold of key information** (the `hold_after_s` in the contract still counts in full).
3. White flashes, full-screen impacts (crash push with a hard stop, light burst) and HyperFrames shader transitions (section 6) together total <= 3 in the whole film, with >= 16 beats between neighbors (video-shotcraft aesthetic rule R4).
4. `light-iris` and `line-carry` are signature transitions, <= 1 each in the whole film; the second time they stop working.
5. The two shots on either side of a transition between acts should be made by the same Motion Designer; if that cannot be done, the two share one boundary frame (each shot draws one frame, overlaid for comparison).
6. The focus position before and after a transition is checked by the distance across the cut: for a smooth cut <= 20% of the frame width (about 384 px); farther is a deliberate impact and must be stated in this film's notes.

## 3. How to join two shots in K.run

`K.run(t, SHOTS)` draws every shot covering t in array order, with opacity computed from each shot's `s, e, fi, fo` (`K.win`). Later ones are drawn on top.

- **Hard cut**: the previous shot's `e` = the next shot's `s`, with `fi` and `fo` on both sides set to 0.01-0.05.
- **A transition drawn in the next shot's draw** (iris, occlusion, morph): the next shot's `s` is moved forward to the transition start with `fi: 0.01`, and in its draw it uses `K.iris` or clipping to draw only the part it should reveal; the previous shot is drawn underneath as usual. `K.run` records `kind: "shot"` for both shots, so `shotCovers` passes.
- **A transition drawn outside K.run** (hand-written in `draw(t)` as in Series 1): add your own `K.rec("shot", { id: "S06", alpha: 1 })`, otherwise the frame log has no entry for this shot and `shotCovers` fails.
- Subtitles are drawn after `K.run` and take no part in the transition displacement or occlusion.

## 4. The transitions one by one

### 4.0 Hard cut `hard-cut` and in-shot change `in-shot`

**Use**: the default is the hard cut. Put the cut point 0.15-0.4 seconds after a statement ends; 0.8-2.0 seconds after an emotional line; 1.0-1.5 seconds after a question (`craft-playbook.md` 8.3). When the same subject changes by less than 1.5x, for cause and effect on one picture, and for emotion building up, do not cut; use an in-shot change (in Series 1 act 5, the large type "Slow is fast" moves up and shrinks to make room for the two lines below; form: first-person monologue).

**Implementation**: shots in `SHOTS` follow one another; an in-shot change is just changing the layout over time inside the same draw.

### 4.1 Match cut `match-cut`

**Use**: echo, return to the opening (the opening of the principles film is a table whose Owner column says TBD, and at the end the same table has names written in); a shape carries meaning into the next scene (in Series 1 the projection screen shrinks into a point of light, that point of light is "the answer", and in the next act it passes through the people; form: first-person monologue).

**Implementation**: the two shots share a set of anchor constants, and the coordinates are not computed separately. For the morph match see the recipe card `screen-to-dot` (`trans1` in `series1-story-v2/index.html`).

```js
const ANCHOR = { x: 250, y: 560, r: 14 };            // shared by both shots: the previous shot ends here, the next one starts here
// morph: a rectangle (projection screen) shrinks into a dot over 1.3 seconds. The start is the screen position of the projection screen at the end of the previous shot's 1.16x push:
// screen (300,150,780x440) enlarged 1.16x around (760,700) -> center (679,317), size 905x510
const a0 = S(L2) - 1.7, a1 = S(L2) - 0.4, p = K.ease.eIOC(K.inv(a0, a1, t));
const w = K.lerp(905, 28, p), h = K.lerp(510, 28, p);
const cx = K.lerp(679, ANCHOR.x, p), cy = K.lerp(317, ANCHOR.y, p);
K.rr(cx - w / 2, cy - h / 2, w, h, (Math.min(w, h) / 2) * p, p < 0.85 ? `rgba(232,237,242,${1 - p * 0.3})` : C.accent);
if (p > 0.6) K.glowDot(ANCHOR.x, ANCHOR.y, ANCHOR.r, K.inv(0.6, 1, p));
```

**Duration**: a position match is a hard cut (0 seconds); a morph match 1.0-1.5 seconds (Series 1 uses 1.3 seconds). In brand beat, "the gold dot enlarges to swallow the picture, then shrinks back to a center in the next scene" takes 0.25 seconds each (the end of `scFeedback` and the start of `scLoop` in `sample-agent-30s`; form: launch reveal).

**Matching intents**: I12 Metaphor made concrete, I13 Turn (one object in two states), I15 Handoff, call to action and end card (return to the opening).

**Do not overuse**:
- Subject position difference <= 2% of the frame (about 38 px); a circle-center offset > 10 px is spotted at a glance (borrowed from video-shotcraft `circle-match-iris`).
- The semantics must be paired: "the content of this thing turns into its expansion" holds; merely looking similar in shape does not count.
- At most 2 morph matches per film.

### 4.2 Iris open from a light source `light-iris`

**Use**: from dark night to a point of hope; "the light comes on" = understanding. This is one of the main sync points of the film.

**Implementation**: recipe card `lamp-iris` (the "transition 3" section in `draw` of `series1-story-v2/index.html`, bulb coordinates `BULB`). The iris is drawn in the next shot's draw:

```js
const BULB = { x: 575, y: 418 };
const i0 = S(L1) - 0.9, i1 = S(L1) + 0.4;                      // fills the screen in 1.3 seconds; the "click" sound is at S(L1) - 0.85
SHOTS.push({ id: "S06", s: i0, e: E(L4) + 0.6, fi: 0.01, fo: 0.6, draw: (t, a) => K.alpha(a, () => {
  const r = t < i1 ? 2300 * Math.pow(K.ease.eOC(K.inv(i0, i1, t)), 1.3) : 4000;
  K.iris(BULB.x, BULB.y, r, () => drawDesk(t));               // reveals only the new scene inside the iris
}) });
```

Brand beat version: the circle opens from the center of the picture, `1200 x p`, finishing within 0.3 seconds (half a beat), while the old picture blurs by 10 px (`kind === "iris"` in `draw` of `sample-agent-30s`).

**Duration**: group A 1.0-1.5 seconds; brand beat <= half a beat (0.25-0.3 seconds at 120 BPM).

**Matching intents**: I13 Turn, I16 Chapter card and breathing room, warming up after I10 Pause and silence.

**Do not overuse**:
- The circle center must be a light source that really exists in the new scene (bulb, sun, point of light), and the old picture needs a hint at the same position (a point of light, or a "click" sound); an iris from nowhere reads only as "page changed".
- In group A, <= 1 in the whole film.
- The iris is a hard-edged clip; for a soft edge add a ring of warm `K.radial` light on the circumference, not a blur filter (expensive).

### 4.3 Cross dissolve `cross-dissolve`

**Use**: time passes, emotion sinks, the afterglow of a thought.

**Implementation**: the two shots overlap in `SHOTS`. Two semi-transparent pictures overlaid on a black ground get darker and grayer in the middle. For "sinking" keep that darkness (between acts 2 and 3 of Series 1; form: first-person monologue; act 2 `fo` 1.1 seconds, act 3 `fi` 1.2 seconds, the middle gets dark, which is exactly the emotional sinking); if you do not want the darkness, keep the old shot opaque and let only the new shot fade in on top:

```js
// dissolve without darkening: S03 is ordered after S02 (later is drawn on top), S02 stays opaque until S03 has finished fading in
SHOTS.push({ id: "S02", s: S(L1) - 0.5, e: S(L3) + 1.1, fi: 0.3, fo: 0.02, draw: (t, a) => K.alpha(a, () => drawScene2(t)) });
SHOTS.push({ id: "S03", s: S(L3) - 0.1, e: S(L5) + 0.5, fi: 1.2, fo: 0.2, draw: (t, a) => K.alpha(a, () => drawScene3(t)) });
```

Brand beat "blur dissolve": the old picture blurs 0 -> 16 px, the new one blurs 16 -> 0 px while fading in, over 0.3 seconds (`kind === "dissolve"` in `sample-agent-30s`).

**Duration**: time passing 0.8-1.5 seconds; emotion sinking 1.0-2.0 seconds; brand beat <= half a beat.

**Matching intents**: I10 Pause and silence, I11 Self-question and rhetorical question (entering the inner world), I08 Time and progress, the afterglow after I14 Key line and landing.

**Do not overuse**:
- Do not use it on "continue" (the next step of the same thought is read as time passing); do not use it on a reveal or a rise (it deflates).
- In the middle of a dissolve the text on both sides is below 0.85 opacity, so the sampling moments of `must_show` have to avoid the transition.
- If "time passing" uses it in a film, use it every time; do not dissolve at one place and push at another.

### 4.4 Push `push-slide` (full-screen pan)

**Use**: change topic, change chapter. Flat infographic: "several cards of the same theme move left together like flipping slides"; section changes in brand beat.

**Implementation A (flat infographic, push in plus fade in)**: `win` in `series1-verify-60s/index.html` (form: concept explainer) - the entrance pushes in from 150 px on the right, the exit pushes out 150 px to the left, with opacity changing at the same time, 0.42 seconds in and 0.38 seconds out.

```js
// computed in draw; subtitles are not drawn here
const pi = K.ease.eOC(K.inv(s0, s0 + 0.42, t)), po = K.ease.eIQ(K.inv(e0 - 0.38, e0, t));
K.alpha(Math.min(pi, 1 - po), () => K.cam({ dx: (1 - pi) * 150 - po * 150 }, () => drawScene(t)));
```

**Implementation B (brand beat, full-screen push)**: the old picture moves left by one screen and the new one follows in from the right, 0.3 seconds (`kind === "push"` in `sample-agent-30s`); whip variant: displacement of 0.35 screen + motion blur 28 px (`kind === "whip"`); rise variant: displacement 160 px + blur 18 px (`kind === "rise"`); zoom-through: the old picture enlarges to 1.5x with 22 px blur and fades out, the new one grows from 0.9x to 1 (`kind === "zoom"`).

```js
const p = K.ease.eIOC(K.inv(tc - 0.3, tc, t));               // tc is the cut point landing on a beat
K.cam({ dx: -K.W * p }, () => drawOld(t));
K.cam({ dx: K.W * (1 - p) }, () => drawNew(t));
```

**Duration**: FI 0.4-0.6 seconds; BB <= half a beat (0.25-0.3 seconds).

**Matching intents**: I06 List of N points, I05 Cause chain and process, I16 Chapter card and breathing room, I02 Thesis (FI, BB, LK).

**Do not overuse**:
- Keep the direction the same in the whole film (left = forward); use the opposite direction only for going back, used only for "back to the previous question".
- Not used in CS, RD and WD (in narrative films it reads as a slide deck; a whiteboard is cleared and redrawn).
- Whip variants <= 2 in the whole film; no text to be read may be moving in the picture during the push (above 320 px/s the text cannot be read).

### 4.5 White flash `white-flash`

**Use**: a stress on a reveal, a slam-in, or before the brand end card; the "texture -> clean" drop in dimension (borrowed from video-shotcraft `white-flash-logo-simplify-cut`).

**Implementation**: the frame at the cut point is all white, about 0.15 seconds (4-5 frames) on each side. The white layer is placed over `K.run`.

```js
const tc = S(L1);                                              // cut point: previous shot e = tc, next shot s = tc
const fl = Math.max(0, 1 - Math.abs(t - tc) / 0.15);
K.alpha(K.ease.eOC(fl), () => K.fill("#FFFFFF"));
// version that explodes from the center of the text: build up for 0.4 seconds first (the text brightens), then fill with radial white light over 0.33 seconds
// K.radial(cx, cy, K.lerp(80, 2400, K.ease.eIQ(K.inv(tc - 0.33, tc, t))), "rgba(255,255,255,1)", 1);
```

The brand beat "light burst" is the same kind: at the moment of the hit, `scEnd` in `sample-agent-30s` overlays a radial light from orange to red with `globalCompositeOperation = "lighter"`, decaying over 0.35 seconds (recipe card `slam-title-period`).

**Duration**: white field of 6-9 frames (0.2-0.3 seconds); the version exploding from the text center: build-up 0.4 seconds + flood to white 0.33 seconds + falling back 0.73 seconds.

**Matching intents**: I07 Number reveal, I15 Handoff, call to action and end card (slamming the title), I02 Thesis (BB, LK).

**Do not overuse**:
- Counted toward the full-frame impacts <= 3 in the whole film, with >= 16 beats between neighbors (R4).
- It must come with sound (impact, whoosh-bright types); a silent white flash reads as a dropped frame (a known pitfall noted on the same shotcraft card).
- Not used in CS, RD and WD; a "paper white flash" in FI also counts as one.
- When a dark scene follows a white flash, the brightness drop is too large; put a transition in between, or simply change it to a light burst.

### 4.6 Line carry `line-carry`

**Status**: to be built (parameters come from video-shotcraft `line-carry-transition`, not yet done in our own films).

**Use**: two scenes with a graphic kinship: progress bar -> card frame, underline -> chart axis, a horizon line on the whiteboard -> the next picture. "This follows from that", with no cut at all.

**Implementation**: a line grows along a polyline path, the camera pans with the pen tip, and the pen tip is fixed at x ~ 1480 on screen (the 77% position); the line turns at right angles to enclose the card frame of the next scene, and only when the frame closes does the content inside it appear.

```js
// world coordinates: scene A at x 0-1920, scene B at x 1920-3840
const PATH = [[880, 640], [3400, 640], [3400, 300], [2340, 300], [2340, 640]];   // the last three segments enclose B's card frame
const segLen = PATH.slice(1).map((q, i) => Math.hypot(q[0] - PATH[i][0], q[1] - PATH[i][1]));
const total = segLen.reduce((x, y) => x + y, 0);
const P = K.ease.eIOC(K.inv(t0, t0 + 2.7, t));               // dash out + pan + close the frame
let left = total * P, head = PATH[0];
const pts = [PATH[0]];
for (let i = 0; i < segLen.length && left > 0; i++) {
  const k = Math.min(1, left / segLen[i]); left -= segLen[i];
  head = [K.lerp(PATH[i][0], PATH[i + 1][0], k), K.lerp(PATH[i][1], PATH[i + 1][1], k)]; pts.push(head);
}
const far = Math.max(...pts.map(q => q[0]));                    // the rightmost point the pen tip has reached: the camera does not back off while the frame closes
const camX = K.clamp(1480 - Math.max(far, 1480), -1920, 0);     // the camera starts to follow only after the pen tip passes screen x 1480
K.cam({ dx: camX }, () => {
  drawSceneA(t); drawSceneB(t, P >= 1);                         // B's content appears only after the frame closes (P = 1)
  ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = 8; ctx.lineJoin = "miter"; ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); ctx.restore();
});
```

**Duration**: about 6 seconds (progress bar filling 1.2 seconds + dash out 0.3 + pan 1.9 + close the frame 0.8 + content in the frame 1.0 + still >= 0.8).

**Matching intents**: I08 Time and progress, I05 Cause chain and process; scene continuation in WD (the line replaced by a hand-drawn wobbly line).

**Do not overuse**:
- <= 1 in the whole film.
- The start must be a natural extension of an existing shape (progress bar filled, underline drawn); a line starting from nowhere reads as a screensaver.
- Line width 8 px with hard right-angle turns (FI, BB), or a hand-drawn wobbly line (WD), one kind per film; pen-tip peak speed <= 80 px/frame, any faster and the camera loses the pen tip.
- Sound: one continuous pen-scratch while the line grows, one soft tap when the frame closes.

### 4.7 Foreground occlusion hiding the cut `occlusion-cut`

**Status**: to be built (parameters come from variant A of video-shotcraft `transition-hidden-cut`).

**Use**: same place with a small jump in time, a person entering, "and in a blink it was done". The audience cannot see the scissors.

**Implementation**: a dark, out-of-focus foreground (a passer-by, a door frame, a pillar) sweeps from right to left in 0.47 seconds (14 frames), and the swap happens on the frame where it completely covers the picture. The occluder is drawn as a gradient rectangle: a solid core of 2600 px + 340 px soft edges on both sides; the soft edges themselves look like defocus and motion blur, so no extra blur filter is needed.

```js
const T0 = S(L2) - 0.3, p = K.ease.eIOC(K.inv(T0, T0 + 0.47, t));
const ox = K.lerp(1920 + 1640, -1640, p);                       // occluder center sweeps from outside the right edge to outside the left edge
(ox < 960 ? drawSceneB : drawSceneA)(t);                         // when the center passes the middle line the solid core covers 0-1920 exactly
if (p > 0 && p < 1) {
  const g = ctx.createLinearGradient(ox - 1640, 0, ox + 1640, 0);
  g.addColorStop(0, "rgba(8,10,14,0)"); g.addColorStop(340 / 3280, "rgba(8,10,14,1)");
  g.addColorStop(1 - 340 / 3280, "rgba(8,10,14,1)"); g.addColorStop(1, "rgba(8,10,14,0)");
  ctx.save(); ctx.fillStyle = g; ctx.fillRect(ox - 1640, 0, 3280, K.H); ctx.restore();
}
```

**Duration**: 0.4-0.6 seconds.

**Matching intents**: I03 Subject entrance (a person entering), I08 Time and progress (a jump in time at the same place), I09 Division of labor and roles (cutting from one person to another).

**Do not overuse**:
- The occluder must really cover everything: at least 1 frame must fully cover 0-1920. If you change the sweep duration or width, first check frame by frame whether a gap shows on the cut frame.
- Give an action before the occlusion and a result after the cut (variant A of shotcraft: "press -> sweep -> done").
- The occluder needs a reason to be there; <= 2 in the whole film; not used in FI and WD (a flat picture has no foreground).

### 4.8 Dip to dark `dip-to-dark`

**Use**: emotion sinking, the end of a section, going from reality into the inner world; fading to black at the end; the switch point of a mixed film "narrative opening + explainer body" (the L1 mixing rule).

**Implementation**: the darkening layer is placed after `K.run` and before the subtitles.

```js
// 0.6 seconds darkening + 0.4 seconds fully dark + 0.6 seconds lighting up (craft-playbook 6.1)
const tc = E(L1) + 0.8;
const d = t < tc ? K.ease.eIOC(K.inv(tc - 0.6, tc, t)) : 1 - K.ease.eIOC(K.inv(tc + 0.4, tc + 1.0, t));
K.alpha(d, () => K.fill(K.col("bg", "#05080B")));
```

A "sinking" inside the shot without a cut also works (group A): in Series 1 act 1 (form: first-person monologue), when "can't say a word", the whole screen darkens by 42%, the vignette goes from 0.55 to 0.8, and then it pushes in with the heartbeat (recipe card `meeting-question-bubbles`). The end of `series1-verify-60s` fills the frame with a dark navy and then brings in the text, which is the "change the ground color" version of the same technique.

**Duration**: within a section 1.5-2.0 seconds; at the end, a still frame of >= 3 seconds and then 1.5-2.5 seconds fading to black.

**Matching intents**: I10 Pause and silence, I16 Chapter card and breathing room, I15 Handoff, call to action and end card (ending).

**Do not overuse**:
- Full black within a section <= 0.5 seconds, and leave one small element (a point of light, a vignette texture). The blank-frame detection of the technical check has raised false alarms twice; the approach in `series1-verify-60s` is "fill with the ground color and bring in the text at once, leaving no empty frame".
- Not used at a rising point.

### 4.9 Relight on the same composition `relight`

**Use**: the same place, time or mood has changed: cold -> warm, deep night -> daybreak; in the realistic-drama structure, "the same scene appears again, and this time it is different" (multi-character sketch); the "two states of the same composition" in before and after is also this kind, only without necessarily changing the light.

**Implementation**: the same geometry, two sets of colors. Series 1 (form: first-person monologue) acts 1 and 4 are the same meeting room, and `meetingRoom(t, warm)` switches between a cold and a warm set of ground colors, desk colors and projector light with `warm` (act 1 cold, act 4 "meeting the customer again" warm). To change the light continuously in one shot, interpolate the color values:

```js
const mix = (a, b, p) => {                                     // interpolate between two #RRGGBB values
  const h = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), A = h(a), B = h(b);
  return `rgb(${A.map((v, i) => Math.round(K.lerp(v, B[i], p))).join(",")})`;
};
const w = K.ease.eIOC(K.inv(t0, t0 + 3.0, t));                  // 3 seconds cold -> warm
K.vgrad([mix("#1B2633", "#2A2119", w), mix("#10171F", "#1A140F", w)]);
K.radial(690, 370, 900, `rgba(${Math.round(K.lerp(170, 255, w))},${Math.round(K.lerp(200, 214, w))},${Math.round(K.lerp(235, 160, w))},0.18)`, 1);
```

**Duration**: 2-4 seconds within a shot; the cold-warm contrast across acts is changed in one go inside the transition.

**Matching intents**: I13 Turn, I08 Time and progress, I15 Handoff, call to action and end card (return to the opening: the same meeting room, and this time there is an answer).

**Do not overuse**:
- The composition must be the same (element position difference <= 2%), only the light and color change; color values come from the world tokens.
- The ground color of the shot "growing little by little" in Series 1 act 4 jumps hard (`dawn < 0.5 ? "#1E1813" : "#2A2238"` in `scene6`), and is not obvious because the gradient and vignette hide it; new films should interpolate as written above.
- <= 2 in the whole film; any more and the audience cannot tell which one is the "change".

### 4.10 The next picture grows out of the previous one `grow-from`

**Status**: to be built (parameters come from the prompts of form survey section 6, item 4, not yet done in our own films; the nearest is the gold dot of `sample-agent-30s` enlarging to swallow the picture and shrinking back to a center in the next scene, recorded under `match-cut`).

**Use**: the default transition of groups B, C and D. The transition carries content itself: an element of the previous shot becomes the structure of the next, and the audience feels "of course the next scene came from there".
- `howdevelop-733090` "Every transition should visually demonstrate a feature, rather than simply replace one title card with another." (form: launch reveal)
- `daniel-haida-636937` wants the audience to feel "Of course the next scene came from that.", with the examples of a chart line becoming the edge of a document and a gold capsule becoming an invoice button (form: launch reveal).
- `twoclipping-496100` "Every scene is made out of the previous one: nothing fades, blurs or cuts."
- The "one shape never cut" of the UI walkthrough (`twoclipping-402193` "every state is the same element morphing its size, radius and color while its content swaps with a short blur", form: UI walkthrough).

**Difference from `match-cut`**: a match cut has a similar-looking thing in each of two shots and cuts across; in `grow-from` one element is never cut, and its shape, position and role become part of the next shot during the transition.

**Implementation**:
- Canvas engine: the two shots share a set of anchor constants (same as 4.1); the transition segment draws one and the same element, whose position, size, corner radius and color are interpolated from the state of the previous shot to the state of the next (`K.lerp`, eIOC); only when the interpolation is done do the other elements of the next shot appear (same as 4.6, "content appears after the frame closes"). This segment belongs to the next shot's draw, and the previous shot fades out to 0.01 at `s`.
- HyperFrames native: this element is placed in the parent composition and not in either sub-composition; a single GSAP timeline tweens it from the layout of the previous shot to that of the next; the two sub-compositions are hard-cut underneath it. Content comes in after the container starts to deform and leaves before the next deformation, so text does not overlap (`verbove-268381`).

**Duration**: 0.6-1.2 seconds; for the loop type of the UI walkthrough it can be squeezed to one beat (0.5 seconds at 120 BPM).

**Matching intents**: I05 Cause chain and process, I13 Turn, I17 UI action, I19 Product / capability reveal, I21 Layer traversal and structure build (`_router.md`).

**Do not overuse**:
- The semantics must be paired: the element of the previous shot has to have a role in the next (a line becomes a border, a capsule becomes a button); merely looking similar does not count.
- Text in the middle of a morph cannot be read, so the sampling moments of `must_show` avoid the transition.
- If one element morphs all the way through, the audience loses track; at most one element runs through the whole film, and the other transitions complete on their own.

### 4.11 Beat cut `beat-cut`

**Status**: verified (`sample-agent-30s`, form: launch reveal: "all cuts land on beat points", 120 BPM, all transitions within half a beat).

**Use**: the default cut of group D; the loop type of the group C UI walkthrough, one state per beat (`twoclipping-402193` "120 BPM, 7 bars, something happens on every beat.").

**Implementation**: first fix the BPM grid (1.7 beat timing writes `tools/beats.json`; `tools/beats.py` is to be built, and until now it was computed by hand), cut point = bar start + beat number x seconds per beat; the transition duration <= half a beat, and what lands on the beat is the end of the transition (the moment the new picture settles), not its start. The first beat of a bar is the strongest, and section changes are placed on bar lines. Two adjacent beats do not use the same shot (`pound75423-464968` "do not use the same pose on two adjacent beats"). Speech-style films arrange cues by phrases and pauses and do not force the speech onto a dance beat (`gdgtify-929495` "Do not force the speech onto a dance beat.").

**Duration**: transition <= half a beat (0.25 seconds at 120 BPM); hard cut 0 seconds.

**Matching intents**: I20 Beat event, I06 List of N points (group D), I16 Chapter card and breathing room.

**Do not overuse**:
- Hitting every beat with a full-picture impact (R4: full-picture impacts <= 3 in the whole film, other beats move only the element layer).
- A cut point more than 1 frame off the beat point is read as not matched (`craft-playbook.md` 8.2 step 4).

## 5. Transition list by world

| World | Common | Usable | Not used |
|---|---|---|---|
| CS cinematic story | `match-cut` (morph), `cross-dissolve`, `light-iris`, `relight`, `dip-to-dark` | `occlusion-cut` | `push-slide`, `white-flash`, `line-carry` |
| RD realistic drama | `cross-dissolve` (within a scene), `dip-to-dark` (changing scenes), `relight` | `occlusion-cut`, `match-cut` | `push-slide`, `white-flash` |
| FI flat infographic | `push-slide`, `hard-cut` | `line-carry`, `white-flash` (paper white flash, counted toward <= 3) | `light-iris`, `occlusion-cut` |
| WD whiteboard doodle | Clear and redraw (`hard-cut` + redraw), `in-shot` (accumulate) | `line-carry` (hand-drawn line) | Glow, blur, `white-flash`, `push-slide` |
| BB brand beat | `push-slide` (push, whip, rise, zoom-through), `match-cut` (gold dot swallows), blur dissolve | `light-iris` (half-beat version), `white-flash` (light burst) | Slow dissolve |
| LK launch keynote | `white-flash`, `push-slide` (whip), `match-cut` | `light-iris`, `line-carry` | Slow dissolve |

Verified (used in a finished film; Series 1 = form: first-person monologue, `series1-verify-60s` = form: concept explainer, `sample-agent-30s` = form: launch reveal): `match-cut` morph (Series 1 `trans1`), `light-iris` (Series 1 "transition 3", the iris of `sample-agent-30s`), `cross-dissolve` (Series 1 act 2 -> 3, the dissolve of `sample-agent-30s`), `push-slide` (the `win` of `series1-verify-60s`, the push / whip / rise / zoom of `sample-agent-30s`), `dip-to-dark` (the in-shot darkening of Series 1 act 1, the end of `series1-verify-60s`), `relight` (the cold and warm meeting rooms of Series 1 acts 1 and 4), light burst (`scEnd` of `sample-agent-30s`), `beat-cut` (the whole of `sample-agent-30s`). To be built: `line-carry`, `occlusion-cut`, the pure white flash, `grow-from`.

## 6. Mapping to HyperFrames transition blocks

A HyperFrames-native film can use the transition blocks in the registry directly (`npx hyperframes catalog`; 33 blocks carry the `transition` tag). The table below maps them to our transition names; `transitions-*` are showcase compositions of a set of variants, from which you pick one, not the whole.

| Our transition name | Usable blocks | Notes |
|---|---|---|
| `hard-cut`, `in-shot` | - | No block needed |
| `match-cut`, `grow-from` | - | Done by tweening the same element across shots on the parent composition (4.10); no ready-made block |
| `light-iris` | `sdf-iris` (shader), `transitions-radial`, `transitions-mechanical` | Aim the circle center at a light source in the new scene; `transitions-mechanical` is shutter and aperture |
| `cross-dissolve`, `dip-to-dark` | `transitions-dissolve`, `transitions-blur` | `transitions-blur` matches the blur dissolve of brand beat |
| `push-slide` | `transitions-push`, `transitions-cover`; whip variant `whip-pan` (shader); zoom-through `transitions-scale`, `cinematic-zoom` (shader) | Keep the direction the same in the whole film |
| `white-flash` | `flash-through-white` (shader), `transitions-light`, `editorial-flash-overlay` | Must come with sound |
| `occlusion-cut` | `mk-clone-wall-transition` (hard cut when the word wall has covered the screen), `hw-scribble-transition` (hard cut when the hand-drawn scribble has filled the screen, WD) | Same principle as the foreground occlusion: cut at the moment of full cover |
| `relight` | `light-leak` (shader), `organic-light-leak-overlay` | The latter is a CSS overlay, used in memory sections and motivated transitions |
| `beat-cut` | `beat-freeze-cut` | Speed ramp + freeze hit + hard cut |
| `line-carry` | - | No ready-made block |
| (not matching any of our emotional functions) | `transitions-3d`, `transitions-grid`, `transitions-destruction`, `transitions-distortion`, `transitions-other`, `cross-warp-morph`, `domain-warp-dissolve`, `glitch`, `chromatic-radial-split`, `ripple-waves`, `swirl-vortex`, `gravitational-lens`, `thermal-distortion`, `ridged-burn` | 3D flip and cube are "do not use" in the "change topic" row; if you use one, write the reason |

Rules:
- Transition blocks tagged `shader` (`sdf-iris`, `whip-pan`, `cinematic-zoom`, `flash-through-white`, `light-leak`, `cross-warp-morph`, `domain-warp-dissolve`, `glitch`, `chromatic-radial-split`, `ripple-waves`, `swirl-vortex`, `gravitational-lens`, `thermal-distortion`, `ridged-burn`) are all full-picture effects, and each use counts toward the quota of full-frame impacts <= 3 in the whole film with >= 16 beats between neighbors (R4).
- The upper limit on kinds follows section 2: apart from hard cuts and in-shot changes <= 3-4 kinds, and blocks count too.
- The default duration of a block is mostly 4 seconds (for display); shorten it to the durations in the sections of this file when you use it; the transition duration is taken from the two shots around it and must not eat into the hold of key information.
