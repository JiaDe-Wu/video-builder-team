---
title: "L2 camera movement vocabulary: what each movement expresses, how to do it with K.cam, usage by form group, and default parameters by world"
date: 2026-11-01T01:56:51+08:00
lastmod: 2026-11-01T09:12:18+08:00
tags: [ai-dlc, reference]
status: draft
---

# L2 camera movement vocabulary

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: 11 movements (static, slow push, push, crash push, pull, reveal pull, truck, crane, orbit approximation, rack focus, parallax), K.cam implementation snippets, default parameters for 6 worlds, where not to use them, and the relation to the text-height check |
| v0.2 | 2026-11-01 | Reworked for form-first v1.0: added the table "Camera movement by form group" (A/B/C/D); added references for the group C interface push-in and the group B scale journey (movement no. 12, `zoom-through`, constant-speed exponential advance); push, reveal pull and rack focus now name the matching HyperFrames block; the measured Series 1 values are labeled with their form (audit 4.6) |

In 2.5 the Director writes a `camera` for each shot (a contract field, see `../recipes/README.md` 3.2), and the Motion Designer implements it as written here in 3.2. In the snippets, functions such as `drawWorld` and `drawFar` stand for your own scene (or layer) drawing functions; for the conventions of the other names see `../recipes/README.md` 3.3. The numbers are defaults; `craft-playbook.md` section 5 is the overall guideline, and this file goes into each movement and each world. The measured values come from three films: Series 1 (`series1-story-v2/index.html`, form: first-person monologue), `series1-verify-60s` (form: concept explainer) and `sample-agent-30s` (form: launch reveal). The references for groups B and C come from the original text of prompts in the form survey (475 open-source prompts) and have not been measured on our own films; the tables mark them "suggested value, to be measured".

`S(L1)` and `E(L1)` in the snippets are line anchors; in a film without narration the start and end of a movement hang on beat, unit or marker anchors. The check chain currently supports line anchors only.

## 1. Decide three things first

1. **There are only five motivations**: follow, reveal, emphasize, connect, breathe (GOTS item 10, `craft-playbook.md` 5.2). If the contract cannot say which one it is, write `static`.
2. **Flat spaces are not layered**: for flat infographic, hand-drawn whiteboard and brand beat, scaling the whole picture is right; depth shots in cinematic story, realistic drama and launch keynote are layered, and each layer moves by its parallax factor.
3. **Text to be read stays out of the camera**: subtitles, large type and basis notes are drawn outside `K.cam`, or the font size is back-computed from the zoom at the end of the move. The reason is in section 4. Group C is the exception: the interface itself is what must be read, so when pushing in on the interface, check the text height at the end zoom.

### 1.1 Camera movement by form group

| Form group | Default | Reference |
|---|---|---|
| A follows the person | One `slow-push` per act; `push` at the emotional landing; `reveal-pull` for the lift; `rack-focus` for realistic films | Series 1 measured (form: first-person monologue), see the CS and RD rows in each section |
| B follows the content | `static` and frontal for information-dense shots (Q6); `reveal-pull` from a single card to the whole framework diagram; `zoom-through` for scale journeys (3.12) | Constant speed for scale journeys: `koldo2k-778767` "Constant speed: exponential zoom to a fixed point, each segment's duration proportional to log(zoom)." |
| C follows the interface | `push` following the cursor so each state fills the frame (form survey 4.10); continuous pushes and pulls over one desktop, no hard cuts; no handheld shake (Q3) | `jake11moran-414633` "one continuous camera over one Mac desktop, no hard cuts", "aim for half the speed you'd default to", pushes and pulls of 1.5-3 seconds |
| D follows the rhythm | Mostly `static`; it is the subject that moves; `push` while building up to a reveal, still after the burst; `crash-push` <= 2; on a beat only the element layer moves (R4) | `sample-agent-30s` (form: launch reveal); form survey section 6, item 6 (the four steps of a reveal) |

### 1.2 Movement names (values of the contract `camera.move`)

| Movement | Name | Motivation | In one sentence |
|---|---|---|---|
| `static` | Static | - | The camera does not move, the elements do |
| `slow-push` | Slow push (breathing push) | Breathe | The whole shot scales up 3-6% without being noticed |
| `push` | Push (emphasis push) | Emphasize | Pushes in 8-16% over 1-2 seconds, then stops |
| `crash-push` | Crash push | Emphasize (impact) | Pushes to 2.4-2.8x in 6 frames, bounces back or stops hard |
| `pull` | Pull | Reveal, relief | Backs off from slightly closer to 1.0 |
| `reveal-pull` | Reveal pull | Reveal | Pulls back from a detail at 1.6-3.0x to the whole picture |
| `truck` | Truck | Connect, follow | Each layer pans horizontally by its parallax factor |
| `crane` | Crane | Reveal | Each layer pans vertically by its parallax factor |
| `orbit-2d` | 2D approximation of an orbit | Emphasize (object close-up) | Background moves sideways the other way + subject tilts |
| `rack-focus` | Rack focus (blur approximation) | Connect | One layer goes from blurred to sharp, another from sharp to blurred |
| `parallax` | Parallax | Breathe, reveal | Far, middle and near layers at different speeds create depth |
| `zoom-through` | Constant-speed zoom-through | Follow (through the layers) | Exponential zoom: each layer takes the same time to scale by the same factor, and passing through one layer enters the next |

## 2. How to use K.cam

```js
// K.cam({ s, fx, fy, dx, dy, rot }, fn): scale by s around (fx, fy), then translate everything by (dx, dy); rot is in radians
// The point (fx, fy) on the picture ends up at (fx + dx, fy + dy); so "push target (tx, ty) to the center of the frame" = fx: tx, fy: ty, dx: 960 - tx, dy: 540 - ty
const track = (t, t0, t1, a, b, ease = K.ease.eIOC) => K.lerp(a, b, ease(K.inv(t0, t1, t)));

K.alpha(a, () => {
  K.cam({ s: track(t, S(L1), E(L1), 1, 1.06, K.ease.linear), fx: 960, fy: 460 }, () => drawWorld(t));
  K.text("Text to be read goes outside cam", 960, 860, { size: 56, weight: 700 });   // does not scale with the camera
});
```

- Layering: wrap each layer in its own `K.cam`, with the parameters multiplied by that layer's factor. Scaling movements multiply the "increment": `s = 1 + (s_total - 1) x factor`; translating movements multiply directly: `dx = dx_total x factor`.
- `K.photo(id, { s, fx, fy, dx })` has its own scaling and horizontal move, and no `dy`; for a crane, wrap it in one more `K.cam({ dy })` outside.
- Realistic cutouts and background photos are bitmaps: enlarging beyond 1.2x native makes them blurry (`craft-playbook.md` section 2). A CDE cutout is 768x1344; drawn at 900 px high it is 0.67x native, and pushing another 1.16x still leaves 0.78x, which is safe; vector things (`K.text`, `K.rr`, the person `K.personFront`) stay sharp at any size.
- One thing per shot: compound movements such as pushing while moving sideways appear at most 2 times in a film; when the camera moves, keep the elements as still as possible, and when an element performs the main action the camera only breathes (`craft-playbook.md` 5.2, items 6 and 7).
- Start and end: after a movement ends, hold the end composition for >= 0.5 seconds before cutting; a push toward a keyword reaches its position 0.2-0.5 seconds before the keyword is spoken.

## 3. The 12 movements

For each: what it expresses, how to implement it, the default parameters per world, and where it cannot be used. World abbreviations: CS cinematic story, RD realistic drama, FI flat infographic, WD whiteboard doodle, BB brand beat, LK launch keynote.

### 3.1 Static `static`

**What it expresses**: "Look at what is in the picture." Information-dense shots (lists, contrasts, root causes, checklists, numbers) are always static and frontal (video-shotcraft aesthetic rule Q6). In group A the point of highest intensity is often also a "stop" (in Series 1 act 5 the camera does not move when the large type settles; form: first-person monologue); in group D the end card is also a stop (`daniel-haida-636937` "The final frame must have enough stillness to register.").

**Implementation**: no `K.cam`. The picture must not be dead: except for holds that are written down, if nothing in the picture changes for 4 seconds (FI), 6 seconds (WD) or 8 seconds (CS) in a row, add a secondary motion: cards floating +/-4-8 px, a breathing light dot, rain, light spots.

```js
const fy = 6 * Math.sin(t * 1.4);                 // card float in sample-agent-30s: +/-6 px, period about 4.5 seconds
K.ui.card(560, 300 + fy, 800, 480);
K.glowDot(960, 540, 14 * (1 + 0.06 * Math.sin(t * 1.6)), 1);   // light-dot breathing +/-6% in scene9 of series1-story-v2
```

| World | Default | Notes |
|---|---|---|
| CS | Climax and key-line shots are static | Leave only the breathing of the light |
| RD | Dialogue sections are mostly static | Cutout breathing 1.000 -> 1.006, period 3.5-4.5 seconds |
| FI | Default for the whole film | Change screens with a transition (`push-slide`), no camera movement within a scene |
| WD | Default for the whole film | Whiteboard world: almost no movement, no push, pull, pan or tilt |
| BB | Default | Card float +/-6 px; full-frame impacts are counted separately |
| LK | Information-dense shots | Give the opening subject action a full 3 seconds (R3); it is the subject that moves, not the camera |

**Do not use**: a whole film that is static with no secondary motion (slide-deck feel).

### 3.2 Slow push `slow-push` (breathing push)

**What it expresses**: time is passing and emotion is building; the audience does not notice the camera moving and only feels "closer and closer".

**Implementation**: constant speed or `eIOC` over the whole shot, with the start and end hidden in transitions. Series 1 act 3 (form: first-person monologue): `lerp(1, 1.06, inv(S(7) - 1.2, S(11), t))`, a constant 6% push over about 26 seconds, center (960, 460).

```js
const s = K.lerp(1, 1.06, K.inv(S(L1) - 1.2, E(Llast), t));     // constant speed: slow push is one of the few movements allowed to be constant
K.cam({ s, fx: 960, fy: 460 }, () => drawRainWindow(t));
```

| World | Amount | Duration | Easing |
|---|---|---|---|
| CS | 1.00 -> 1.06 (tokens `camera_push` 0.06) | The whole act, 15-30 seconds | linear |
| RD | 1.00 -> 1.05 (tokens `camera_push` 0.05) | One whole line to a whole shot, 5-15 seconds | linear or eIOC |
| FI | Not used; number shots may use 1.00 -> 1.02 | The whole shot | eOC |
| WD | Not used | - | - |
| BB | 1.00 -> 1.03 (suggested value, to be measured) | The whole shot | linear |
| LK | 1.00 -> 1.04 (suggested value, to be measured); <= 1% during the closing hold (shotcraft `draw-svg-trace` closing 0.9%) | The whole shot | eIOC |

**Do not use**: information-dense shots (text slowly growing is uncomfortable to read); shots shorter than 3 seconds (it cannot be seen, wasted effort); scale journeys (to pass through layers at constant speed use `zoom-through`). Group C can use a very slow push or pull instead of a hard cut, chaining several windows on one desktop (`jake11moran-414633`).

### 3.3 Push `push` (emphasis push)

**What it expresses**: "Notice this" - the emotional landing in group A (the person who is stumped), the key number in group B, the control the cursor is about to click in group C, the build-up before a reveal in group D.

**Implementation**: Series 1 act 1 (form: first-person monologue) has two segments: before the person is stumped, 4% over 14.5 seconds, then from line 3 on, another push to 1.16 within 5.5 seconds, center (760, 700) (toward below the person's chest, head stays in frame).

```js
const push = S(L3) - 0.2;
const s = t < push ? K.lerp(1, 1.04, K.inv(S(L1), push, t))
                   : K.lerp(1.04, 1.16, K.ease.eIOC(K.inv(push, S(L4) - 0.6, t)));
// layering: near layer x 1.0, middle x 0.6, far x 0.3 (craft-playbook 5.1)
const k = s - 1;
K.cam({ s: 1 + k * 0.3, fx: 760, fy: 700 }, () => drawRoom(t));
K.cam({ s: 1 + k * 0.6, fx: 760, fy: 700 }, () => drawScreen(t));
K.cam({ s, fx: 760, fy: 700 }, () => drawPeople(t));
```

| World | Amount | Duration | Easing |
|---|---|---|---|
| CS | 1.04 -> 1.16 (Series 1 measured); in general 1.0 -> 1.08-1.16 | 1.2-2.0 seconds; for building emotion up to 5.5 seconds | eIOC |
| RD | 1.0 -> 1.06-1.12 (cutouts not beyond 1.2x native) | 1.2-2.0 seconds | eIOC |
| FI | 1.00 -> 1.04, only for numbers and conclusion cards, whole-picture scaling without layers | 0.8 seconds | eOC |
| WD | Not used | - | - |
| BB | 1.0 -> 1.08, landing on the beat (suggested value, to be measured) | 1-2 beats (0.5-1.0 seconds) | eIOC |
| LK | 1.0 -> 1.12 | 1.2-1.8 seconds | eIOC |
| Group C interface (any world) | 1.0 -> 1.3-2.0, pushing until this state fills the frame (suggested value, to be measured); put the center on the control the cursor is about to click | 1.5-3 seconds, half as fast as instinct says (`jake11moran-414633` "aim for half the speed you'd default to") | eIOC |

When pushing in on an interface, the text inside the interface grows with it, so check the text height at the end; if the text at the start is not large enough, push first and bring the text in afterwards. For HyperFrames-native films pushing on a device or interface can use the built-in device camera movement of `macos-tahoe-liquid-glass` and `vfx-iphone-device`.

**Do not use**: pushing on every shot (the audience goes numb); choosing the push center on the face so that the head is pushed out of the frame - when pushing on a person, put the center near the eyes or slightly lower (`craft-playbook.md` 5.2, item 4).

### 3.4 Crash push `crash-push`

**What it expresses**: "That's it!" One beat presses the eye onto the target. An impact, not sustained high energy.

**Implementation**: borrowed from video-shotcraft `crash-zoom-punch` (crash push in 6 frames, target 2.4-2.8x, bounce back 3-6% or hard stop with a 14 px shake). Choose one of the two variants and do not mix them.

```js
const t0 = S(L1) + D(L1) * 0.5, Z = 2.4, tx = 1320, ty = 420;   // center of the target card
// bounce-back variant: eOB overshoot is about 7% of the change (at 2.4x about 0.1, that is 4%)
const p = K.ease.eOB(K.inv(t0, t0 + 0.3, t));
// hard-stop variant: accelerate into it, then shake
// const p = K.ease.eIC(K.inv(t0, t0 + 0.2, t));
// const shake = t > t0 + 0.2 ? 14 * K.settle(t - t0 - 0.2, 8, 12) : 0;
const q = Math.min(1, p);
K.cam({ s: K.lerp(1, Z, p), fx: tx, fy: ty, dx: (960 - tx) * q, dy: (540 - ty) * q }, () => drawPage(t));
```

| World | Amount | Duration | Count |
|---|---|---|---|
| LK | 2.4-2.8x, the end target fills 60-75% of the frame | Push 0.2 seconds; hold >= 1 second before to establish the wide shot, >= 1.5 seconds after to read the close-up | <= 2 in the whole film |
| BB | 1.6-2.0x (suggested value, to be measured), landing on the strongest beat | 0.2-0.25 seconds | <= 2, counted in the full-frame impacts <= 3 |
| FI | Generally not used; if used, only the bounce-back variant within 1.4x | 0.25 seconds | <= 1 |
| CS, RD, WD | Not used | - | - |

**Do not use**: in narrative films (reads as a variety show); when small text to be read sits on the end frame but is not held long enough; within 16 beats of a white flash or screen shake in the same film (R4).

### 3.5 Pull `pull`

**What it expresses**: stepping back, relief, "so that's how it is"; or giving back a push-in that was just made.

**Implementation**: Series 1 act 4 "meeting the customer again" (form: first-person monologue): `cam(lerp(1.03, 1.0, inv(S(14) - 0.8, E(14), t)))`, backing from 1.03 to 1.0 at constant speed over about 9.8 seconds.

```js
const s = K.lerp(1.08, 1.0, K.ease.eIOC(K.inv(S(L1), S(L1) + 2.0, t)));
K.cam({ s, fx: 960, fy: 540 }, () => drawScene(t));
```

| World | Amount | Duration | Easing |
|---|---|---|---|
| CS | 1.03 -> 1.0 (Series 1 measured, over one line); relief 1.08 -> 1.0 | 2 seconds to one whole line | linear or eIOC |
| RD | 1.06 -> 1.0 ("seeing the whole picture") | 2-3 seconds | eIOC |
| FI | Not used (change screens with `push-slide`) | - | - |
| WD | Not used | - | - |
| BB | 1.10 -> 1.0 as an entrance (suggested value, to be measured) | 1 beat | eOC |
| LK | 1.08 -> 1.0 | 1.5 seconds | eOQ (tokens `ease_in`) |

**Do not use**: when after the pull the text in the picture becomes too small to read (see section 4).

### 3.6 Reveal pull `reveal-pull`

**What it expresses**: from one to many, from detail to the whole, "not only me". Group A often uses it for the lift and the close; group B pulls from one card to the whole framework diagram; the "pull back to the starting point" of a scale journey is also this (`dale-vaz-879074` "Finally the camera zooms out to make the desktop look like a point in space.").

**Implementation**: Series 1 act 5 "the best teacher, the best partner" (form: first-person monologue): `lerp(1.7, 1.0, eIOC(inv(S(19) - 0.8, S(20) + 1.2, t)))`, pulling from 1.7 back to 1.0 over 3.8 seconds, center (960, 745); the large type is drawn outside cam. For the recipe card see `constellation-pullback`.

```js
const zoom = K.lerp(1.7, 1.0, K.ease.eIOC(K.inv(S(L1) - 0.8, S(L2) + 1.2, t)));
K.cam({ s: zoom, fx: 960, fy: 745 }, () => drawDesks(t));
K.runs([{ s: "also my best " }, { s: "partner", color: C.accent }, { s: "." }], 960, 420, { size: 96, weight: 900, family: "serif", color: C.ink });
```

| World | Amount | Duration | Easing |
|---|---|---|---|
| CS | 1.7 -> 1.0 (Series 1 measured) | 3.8 seconds | eIOC |
| RD | 1.5 -> 1.0 (limited by the cutout enlargement ceiling, suggested value) | 3 seconds | eIOC |
| FI | 1.6 -> 1.0, from one card to the whole framework diagram (suggested value, to be measured) | 2.0 seconds | eIOC |
| WD | Not used (a whiteboard is cleared and redrawn) | - | - |
| BB | 2.0 -> 1.0 (suggested value, to be measured) | 1.5 seconds | eOQ |
| LK | 3.0 -> 1.0, the starting close-up first holds >= 0.7 seconds so people can recognize "this is a line of data" (shotcraft `crane-rise-reveal`); isolated pull-back 2.2 -> 0.62 (shotcraft `tension-camera-moves`, variant B) | 3.4-3.7 seconds | eOQ |

**Do not use**: when the starting picture is blurry (bitmap enlarged beyond 1.2x); together with a "family portrait" style close (a close and an expansion fight each other, a known pitfall of shotcraft tension variant B).

### 3.7 Truck `truck`

**What it expresses**: connection from A to B (cause and effect, contrast, timeline); following a line or an action.

**Implementation**: the total displacement is multiplied by the parallax factor of each layer. When there is text in the picture, the pan speed is <= 1/6 of the frame width per second (about 320 px/s); the peak speed of eIOC is about 1.5x the average, so keep the average within 210 px/s.

```js
const drive = K.lerp(0, -560, K.ease.eIOC(K.inv(t0, t0 + 3.0, t)));   // content moves left 560 px = camera moves right; average 187 px/s
const [far, mid, near] = K.fx.parallax(drive, [0.3, 0.6, 1.0]);
K.cam({ dx: far }, () => drawFar(t));
K.cam({ dx: mid }, () => drawMid(t));
K.cam({ dx: near }, () => drawNear(t));
```

| World | Amount | Duration | Easing |
|---|---|---|---|
| CS | 10-20% of the frame width | 3-6 seconds | eIOC; the text layer does not move |
| RD | Background x 0.35, cutout x 1.0, 10-15% of the frame width | 3-5 seconds | eIOC |
| FI | Not used within a scene; "several cards moving left together like flipping slides" is the transition `push-slide` | - | - |
| WD | Not used | - | - |
| BB | Not used (use a transition push) | - | - |
| LK | Three layers 0.35 / 0.7 / 1.4 (sample film `sample-gallery` segment 6: drive 200 -> -360, 3 seconds) | 3-5.5 seconds | eIOC; a constant-speed truck with no end point reads as a screensaver (shotcraft `depth-layer-moves`) |

**Do not use**: when there is a lot of text to be read during the truck; when the truck has no end point (after it settles the subject should "float up" or stop).

### 3.8 Crane `crane`

**What it expresses**: reveal (rising from the desk to the wide view, from the ground to the sky); time and hope going up.

**Implementation**: same as truck, with `dy`. The "dawn" of Series 1 act 5 (form: first-person monologue) is the object moving and the camera still: the sun rises from y 840 to 720 (the `lift` of `dawnSky`), which is steadier than moving the camera.

```js
const rise = K.lerp(0, 180, K.ease.eIOC(K.inv(t0, t0 + 3.0, t)));     // content moves down = camera rises
const [far, near] = K.fx.parallax(rise, [0.35, 1.0]);
K.cam({ dy: far }, () => drawSky(t));
K.cam({ dy: near }, () => drawDesk(t));
```

| World | Amount | Duration | Easing |
|---|---|---|---|
| CS | 10-15% of the frame height (suggested value); prefer having the sun or light rise | 3-4 seconds | eIOC |
| RD | 10% of the frame height (suggested value, to be measured) | 3 seconds | eIOC |
| FI, WD, BB | Not used | - | - |
| LK | Starting close-up 3.0x + rise + pull back (shotcraft `crane-rise-reveal`, 102 frames) | 3.4 seconds | eOQ |

**Do not use**: stopping halfway up (reads as a stutter); the subtitle area being swept by picture elements during the rise.

### 3.9 2D approximation of an orbit `orbit-2d`

**What it expresses**: the "close-up performance" of an object or a hero card, giving flat things a sense of volume (one of the four items of the object close-up kit in aesthetic rule Q7).

**Implementation**: the canvas is 2D and has no real orbit. The approximation: the background and foreground layers pan in opposite directions (parallax), the subject tilts toward the direction of camera movement with `K.fx.tilt`, and 2% scaling is added.

```js
const u = K.ease.eIOC(K.inv(t0, t0 + 4.5, t));
const swing = Math.sin(u * Math.PI);              // 0 -> 1 -> 0: swing to the side and come back
const [far, near] = K.fx.parallax(swing * -260, [0.35, -0.6]);   // background left, foreground right
K.cam({ dx: far, s: 1.02 }, () => drawBackdrop(t));
K.fx.tilt(960, 540, 960 + swing * 600, 540, () => drawHeroCard(t), { maxDeg: 10 });
K.cam({ dx: near }, () => drawForegroundBokeh(t));
```

| World | Amount | Duration | Count |
|---|---|---|---|
| LK | Background displacement <= 260 px, subject tilt <= 10 degrees (cards with text <= 12 degrees) | 4.5-5.5 seconds | <= 1 in the whole film (shotcraft `tension-camera-moves` variant A "at most 2 variants in total for the whole film") |
| BB | Same as above, shortened to 3 seconds (suggested value, to be measured) | 3 seconds | <= 1 |
| CS, RD, FI, WD | Not used (a 2D approximation looks fake at a glance in realistic and narrative pictures; flat worlds do not need volume) | - | - |

**Do not use**: when the subject is one whole information-dense card (after tilting, text gets flattened, and `K.fx.tilt` makes the recorded text height smaller; in round 1 of the sample film the "product card" at 22 px was sent back by the text-height check, see the round 1 send-back evidence of `sample-gallery`).

### 3.10 Rack focus `rack-focus` (blur approximation)

**What it expresses**: attention moving from A to B while A and B are in the same space (a person in the foreground -> a screen in the background; the speaker -> the listener). Mainly group A (the people and background of multi-character sketch and talking head plus graphics); HyperFrames has a `rack-focus` block (real aperture bokeh, comes with a night scene with two depth layers, the subject depth can be changed), which only reads when the picture truly has two depth layers.

**Implementation**: the blur of one layer goes from 0 to 6-10 px and the other the reverse, over 0.6-1.0 seconds with eIOC. `K.photo` and `K.sprite` have their own `blur`; for pure canvas layers use `ctx.filter`.

```js
const f = K.ease.eIOC(K.inv(t0, t0 + 0.8, t));            // 0: focus on the foreground person; 1: focus on the background
K.photo("bg.lib.office_nebula", { blur: K.lerp(8, 0, f), dim: 0.18 });
K.sprite("char.lib.an.normal", 620, 1080, 900, { blur: K.lerp(0, 8, f) });
ctx.save(); ctx.filter = `blur(${K.lerp(0, 6, f).toFixed(1)}px)`; drawForeground(t); ctx.restore();
```

| World | Amount | Duration | Easing |
|---|---|---|---|
| RD | Background blurred at 6 px as the normal state (tokens `photo.bg_blur`), 0 <-> 8 px when the focus shifts | 0.6-1.0 seconds | eIOC |
| CS | Foreground back view (`K.personBack`) 0 <-> 6 px | 0.8 seconds | eIOC |
| LK | Foreground and background blurred at 5 px as the normal state (sample film segment 6, near layer 5 px) | 0.8 seconds | eIOC |
| FI, WD, BB | Not used (flat worlds have no depth of field; the L1 hand-drawn whiteboard forbids depth of field) | - | - |

**Do not use**: when text to be read sits in the layer that gets blurred - text is never blurred (Q2, `craft-playbook.md` section 2); also, the frame log does not know the text was blurred, so `must_show` passes just the same and only the film review can see it. Changing the blur value every frame on a layer that fills the screen is expensive (a known pitfall of shotcraft `depth-layer-moves`: render time can differ by more than 3x); hang the blur on small elements.

### 3.11 Parallax `parallax`

**What it expresses**: a flat picture with depth; the camera moving "inside one space".

**Implementation**: `K.fx.parallax(drive, factors)` returns the displacement of each layer; the factors are in the table below. The driver `drive` can come from time (truck), from the cursor, or from the narration progress. For the recipe card see `fx-06-parallax`.

| World | Factors (far / middle / near / blurred foreground object / text layer) |
|---|---|
| CS | 0.2-0.35 / 0.5-0.7 / 1.0 / 1.2-1.5 / 0 (`craft-playbook.md` section 2) |
| RD | Background photo 0.3 / cutout 1.0 / blurred foreground object 1.3 / text layer 0 |
| LK | 0.35 / 0.7 / 1.4 / - / 0 (sample film segment 6, borrowed from shotcraft `depth-layer-moves`) |
| BB | Blurred background cards make the depth of field (`ghostCards` of `sample-agent-30s`), floating only, no truck |
| FI, WD | Not used (flat spaces are not layered, `craft-playbook.md` 5.2, item 2) |

**Do not use**: when the factor difference between layers is under 2x (no layering is visible); more than 4 layers (messy); the text layer moving along.

### 3.12 Constant-speed zoom-through `zoom-through`

**What it expresses**: layer inside layer, the camera keeps drilling in (or flying out), seeing something new at every layer. The main movement of the group B scale journey (form survey 4.6: "start at my desk and don't stop zooming until we hit a single atom inside the CPU", `acoramaa-053577`).

**Implementation**: only exponential scaling looks constant-speed: each segment takes the same time to scale by the same factor; for segments with different factors, the duration is proportional to log(the zoom factor of that segment) (`koldo2k-778767`). Draw each layer separately and compute its own relative scale; do not enlarge the whole world hundreds of times (canvas precision and bitmap sharpness cannot take it). The next layer is drawn inside the "door" of the previous one (`koldo2k-778767` "Each portal's glass holds the next world"), and the previous layer fades out at the moment of passing through.

```js
// suggested value, to be measured: each segment scales 6x in 3 seconds; LAYERS[i].draw draws "this layer as it looks when it fills the frame at 1.0x"
const T_SEG = 3.0, RATIO = 6;
const k = Math.max(0, t - t0) / T_SEG;                  // how many segments have gone by (fractional)
LAYERS.forEach((Ly, i) => {
  const s = Math.pow(RATIO, k - i);                     // this layer's own scale: layer i is exactly 1.0 at k = i
  if (s < 0.02 || s > 40) return;                       // too small to see, or already passed through
  const a = K.clamp(K.inv(0.02, 0.15, s), 0, 1) * (1 - K.inv(8, 40, s));
  K.alpha(a, () => K.cam({ s, fx: 960, fy: 540 }, () => Ly.draw(t)));
});
// one layer label per layer, few words, drawn outside cam: layer i is shown for k in [i - 0.2, i + 0.6]
```

| World | Default | Notes |
|---|---|---|
| LK, BB | Each segment 2.5-4 seconds, scaling 5-10x (suggested value, to be measured) | 4-5 layers for a 30-second film, 6-8 layers for a 60-second film (form survey 4.6) |
| FI | Allowed; flat shapes scale as a whole, no layering | One label per layer |
| CS, RD | One picture per layer, fading in and out at the handover; a single bitmap layer is enlarged no more than 1.2x native | Realistic bitmaps cannot take continuous enlargement |
| WD | Not used | A whiteboard is cleared and redrawn |

HyperFrames native: `camera-dolly-zoom` (dolly zoom, needs at least two translateZ depth layers in the picture, no effect on flat elements) and `gallery-tunnel` (endless gallery tunnel) can serve as a layer or an opening; when a hard change is needed between layers, the `cinematic-zoom` zoom-blur transition can be used (a shader, counted in the full-frame impacts <= 3).

**Do not use**: when the advance speed varies (linear scaling slows down as it goes; use exponential); when layers have no relation to each other; drilling all the way down and never coming back (at the end pull back to the starting point or shrink the starting point to a dot, see 3.6); layer labels so long that they pass before they can be read.

## 4. Camera movement and the checks

When `K.text` writes the frame log, the recorded text height is `font size x the vertical scale of the current transform` (`size * Math.abs(m.d)` in `text()` of kit.js). So:

| Case | Consequence | What to do |
|---|---|---|
| Text drawn inside `K.cam`, the camera is pushing | The recorded text height grows, no risk | - |
| Text drawn inside `K.cam`, the camera is pulling or doing a reveal pull | At the start frame text height = font size x 1.7 may suffice, at the end frame it returns to the font size; a sample taken in between may fall below `text_min_px` | Draw the text to be read outside cam; or set the font size by the 1.0x at the end |
| Text inside the rotation of `K.fx.tilt` or `K.ui.stamp` | The vertical scale is < 1, and the recorded text height gets smaller | Leave a 10% margin; cards with text tilt <= 12 degrees |
| Text inside a `K.scaled` pop (`K.pop` starts at 0.75) | During the pop the text height is too small and the opacity is not enough either | The `within_s` of `must_show` must go past the pop duration |
| The layer holding the text is blurred by `ctx.filter` | The log still says the text is "clear", and the check cannot find it | Keep text out of the blurred layer; look at key frames in the film review |

`max_focus` counts only text >= 64 px; a push can push text that was 56 px past 64 px and turn it into one more "focus" - for the contract of a pushed shot, compute `max_focus` at the end of the move.

## 5. How to write the contract

```json
{"camera": {"move": "push", "s": [1.04, 1.16], "focus": [760, 700], "ease": "eIOC"}}
```

- `move` uses only the movement names of the table in section 1; for no movement write `{"move": "static"}`.
- `s` gives the start and end zoom; for truck and crane write `"d": [start, end]` (pixels); for layered movements write `"layers": [0.3, 0.6, 1.0]`.
- The check does not read these fields; the film review and the final review compare against them to see whether the Motion Designer did as written; for a shot whose `camera` does not state the motivation, the Director's review treats it as `static`.

## 6. Overview by world

| Movement | CS | RD | FI | WD | BB | LK |
|---|---|---|---|---|---|---|
| static | Climax, key line | Dialogue | **Default** | **Default (whole film)** | **Default** | Information-dense |
| slow-push | **One per act** | **Runs through a line** | - | - | Optional | Optional |
| push | Emotional low point | Reaction shot | Small number push | - | On the beat | Optional |
| crash-push | - | - | Use with care | - | <= 2 | <= 2 |
| pull | Relief | Seeing the whole picture | - | - | Entrance | Optional |
| reveal-pull | Lift | Optional | Optional | - | Optional | Opening, close |
| truck | Optional | Optional | - | - | - | Depth tour |
| crane | Light rising | Optional | - | - | - | Opening reveal |
| orbit-2d | - | - | - | - | <= 1 | <= 1 |
| rack-focus | Back view | **Common** | - | - | - | Optional |
| parallax | Common | Common | - | - | Depth cards | Common |
| zoom-through | One picture per layer | One picture per layer | Usable | - | Usable | Usable |

This table is by world; for the defaults by form group see 1.1. When it disagrees with the form card or with the L1 world files (the camera-defaults part of `../worlds/*.md`), the shot contract of this film wins, then the form card, then the L1 file, and last this table.
