---
title: "Practice notes: taste rules for motion design (with numbers), and how the three energy levels map to our forms"
date: 2026-11-01T21:00:00+08:00
lastmod: 2026-11-01T21:40:00+08:00
tags: [ai-dlc, reference]
status: draft
---

# Practice notes: taste rules for motion design

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: collects the rules and numbers from claude-motion (the three skills motion-design, review-loop, web-sims, and the EffortVideo source), teardown (SKILL.md "Taste, with numbers", the render(t) contract) and motion-graphics (explainer-default / engaging / high-energy, motion-broll); maps them to our 16 forms, the intensity curve and the world; lists 9 conflicts with our rules and recommendations; the rules have been built into the 13 components of `kit/hf/`, sample film `sample-hf-kit-demo` |

## 1. What this note covers

- **Sources**: three open-source repositories (all MIT). The source of each rule is given in brackets after it:
  - claude-motion = `whaleyxbt/claude-motion`: `.claude/skills/motion-design/SKILL.md` (called MD below), `review-loop/SKILL.md`, `web-sims/SKILL.md`, `src/lib.ts`, `src/EffortVideo.tsx` and its components. The numbers come from one finished 22-second film (1080 x 1080, 60 fps).
  - teardown = `elvarofficial/teardown`: `SKILL.md` "Rules that decide whether it works", "Taste, with numbers", "render(t) contract".
  - motion-graphics = `Barty-Bart/motion-graphics`: `skills/explainer-default`, `explainer-engaging`, `explainer-high-energy`, `motion-broll` (`engine/motion.js`, `reference/engine-api.md`).
- **How it divides the work with the other playbooks**: `craft-playbook.md` is the manual of defaults for the whole film (composition, holds, transitions, final review); this note covers only the "making it move" part, with finer numbers, and has already been built into the component library `kit/hf/` (`../../kit/hf/README.md`, recipe cards `../recipes/README.md` section 2.4). Section 12 gives the conclusion where the two conflict; by default our rules win.
- **Scope**: items marked [general] do not depend on the form; the three energy levels in section 10 are used by form group.

## 2. Time: write the markers first, then the picture [general]

1. **Every beat is a named moment, stored in one file.** claude-motion writes all beats into `timeline.json` by scene; the components read it and the sound-effect table reads it too, so picture and sound are locked together; "changing the timing = changing this file, then regenerating the sound" (MD section 1). Our counterpart: with narration, the sentences of `tools/timeline.json`; without narration, the markers of `tools/marks.json` (the fourth kind of anchor). The sample film `sample-hf-kit-demo` has 38 markers.
2. **Do not hard-code a start time inside a component**; write only an offset relative to a beat (`s1.exit + 0.05` is fine) (MD section 1). In a `kit/hf` sub-composition write `L("name")`.
3. **Everything is a pure function of time**: no CSS transitions or keyframe animations, no random function (use a seeded one), no reading of the current time; otherwise the render flickers or drifts (MD section 1; teardown "render(t) is pure"; the three explainers: "a pure function of time ... No CSS transitions or animations, no setTimeout, no state carried from the previous frame"). The HyperFrames lint blocks `Math.random`, `Date.now`, `requestAnimationFrame` and CSS transitions.
4. **Compute anything that needs history at start-up**: simulations and follow cameras that depend on the previous frame are integrated at load time at 1/240 s (explainer) or 60 Hz (teardown) and stored in a table; rendering only looks it up (teardown "Anything that moves by its own rules ... is simulated once at load"; explainer-default "baked once at load"). The follow camera of `hf-traveler` works this way.
5. **Write the beat table (the storyboard in numbers) before the components** (MD Workflow step 1; claude-motion AGENTS.md "Write every beat into a timeline JSON before any component code"). This matches our 1.6 (unit table by form card) and 1.7 (timing).

## 3. Easing [general]

| Curve | Used for | Source |
|---|---|---|
| easeOut = cubic-bezier(0.16, 1, 0.3, 1) | Entrances, reveals, anything that "arrives" | claude-motion `lib.ts`; teardown has the same value |
| easeIn = cubic-bezier(0.6, 0, 0.9, 0.35) | Exits: leave fast, do not drag | same as above |
| easeInOut = cubic-bezier(0.65, 0, 0.35, 1) | Between two states (flip, dock, morph) | same as above |
| Overshoot cubic-bezier(0.55, 0, 0.2, 1.12) | A value "landing" on a level (a slider climbing to one step) | claude-motion `effortAt` |
| easeInOutCubic | Camera keyframes (the default `kf` of the explainer) | motion-graphics explainer-default |
| Quintic smoothstep x^3(6x^2 - 15x + 10) | Paths of cursors and dots | motion-broll `M.eio` |
| Linear | Only for continuous motion: rotation, drift, grain, clock hands | MD section 2 |

- **An exit is about half as long as an entrance** (0.35-0.55 s against 0.7-1.25 s), and uses easeIn (MD section 4; teardown "exits ... at half the entrance's length").
- **Drive one animation from a value, not from a clock of its own**: `band(x, a, b)` derives the caption from the slider position (MD section 2).
- Difference from ours: `craft-playbook.md` 7.1 says easeOutCubic for entrances and exits at 60-70% of the entrance; see section 12, item 1.

## 4. Springs [general]

Things with physical feel (interface, objects) use springs; text and camera-like moves use Béziers (MD section 3). claude-motion uses Remotion's `spring({damping, stiffness, mass})`; motion-broll and the explainers use the closed form `S(t, ω, ζ)`. Both are the same damped oscillator, converted by ω = sqrt(k/m), ζ = c / (2 sqrt(k·m)). The overshoot and settle times in the table below were computed millisecond by millisecond from the closed form (`HF.S` in `kit/hf/core.js`).

| Feel | Parameters | Overshoot | Settle (error < 0.1%) | Used for | Source |
|---|---|---|---|---|---|
| Default settle | 14 / 140 / 0.8 | 6.3% | 0.78 s | Ordinary UI entrances | MD section 3 |
| Heavy, steady | 15-20 / 140-240 / 0.6-1 | 0.9-7% | 0.43-0.77 s | Large panels, rewinds | MD section 3 |
| Knob step | 12 / 190 / 0.75 | 16% | 0.80 s | A control jumping to a step | MD section 3 |
| Pop | 9-11 / 200-230 / 0.7 | 22-30% | 0.97-1.00 s | Callouts, badges, success dots | MD section 3 |
| Elastic emphasis | 8 / 200 | 35% | 1.33 s | The hero moment, once per film, not more | MD section 3 |
| Shape morph | ω 15 / ζ 0.84 | 0.8% | 0.58 s | Width, height, corner radius | motion-broll `M.MORPH` |
| Leading / trailing edge | 27 / 0.86; 12.5 / 0.9 | 0.5%; 0.2% | 0.32 s; 0.67 s | Stretching of an indicator bar | motion-broll `M.FAST`, `M.SLOW` |
| Camera | 7.5 / 1 | 0 | 1.23 s | Zoom | motion-broll `M.CAM` |
| Impact settle | z 0.6-0.7 | 4.6-9.5% | ~0.57 s | Beat-synced type | explainer-high-energy |
| Camera motion | z >= 0.95 | <= 0.1% | - | "nothing bounces" | explainer-default |

- **One value changing target several times = one spring added per change** (motion-broll `M.track`); using different springs for the leading and trailing edges makes an indicator stretch as it moves (motion-broll `SKILL.md` "Leading and trailing edges ride different springs so indicators stretch").
- **The "arrival" of a spring**: the time to reach 90% is much shorter than the settle time (0.19 s against 0.78 s for settle). Hold time for reading is counted from the settle time.

## 5. Duration, stagger and holds [general]

| Item | Number | Source |
|---|---|---|
| Stagger between words | ~0.09 s | MD section 4 |
| Stagger of list items and capsules | ~0.2-0.25 s | MD section 4 |
| Stagger of rings and dots | ~0.06 s | MD section 4 |
| Word-by-word mask reveal | ~0.8 s (slides out of a clipping box + slight tilt) | MD section 4 |
| Exit | 0.35-0.55 s (entrance 0.7-1.25 s) | MD section 4 |
| Typing | ~0.035 s per character; or 25 characters per second | MD section 4; explainer-default |
| Cursor blink | ~2.4 Hz when still | MD section 4 |
| After each result | hold 0.5 s | explainer-default |
| After the title line settles | hold about 2 s | explainer-default |
| Hold for reading | A phrase >= 1 s, +0.25 s for every word beyond three, the final hook >= 2 s | MD section 4; teardown the same |
| Between scenes | The next scene starts drawing before the previous one has finished (`s2.drawOn` 4.02 s < `s1.flipEnd` 4.4 s); a hard break reads as "loading" | MD section 4 |

claude-motion's 22-second version exists because the text of the 15-second version flashed by too fast: "when in doubt, hold longer and move less" (MD section 4; examples/01-effort "can you slow down the scene transitions a bit? stretch the video to 20-25 seconds"). This matches our rule R3, "slow the first version down one notch by default".

Difference from ours: we count the hold as 1 second + words / 3 (`craft-playbook.md` 7.3; Mandarin narration only: 1 second + characters / 5); their "0.25 s per word" beyond three words is the English figure we compare against. For how to keep both "scenes overlap" and "old text leaves before new text arrives", see section 12, item 3.

## 6. Type [general]

- **At most three typefaces**: a display serif, an interface sans-serif, and a monospace (labels, hints, numbers) (MD section 5). The world tokens of ours usually have only one or two (the flat infographic world has only a sans face and a serif face); follow the tokens and do not add typefaces just to reach "three".
- **Display type large with tight tracking**: about 138 px on a 1080 canvas, tracking -0.02 em, line height 1 (MD section 5). The sample film uses 150 px for the end card and 168 px for the opening.
- **One emphasis per line**: one word carries the meaning of the line in the accent color (or italic) (MD section 5, `Same *prompt.*`).
- **Monospace labels are decoration**: uppercase, tracking 0.2-0.24 em, muted color; anything the audience must read is made large (MD section 5).
- **Phone test**: at 360 px wide (the X feed) the core message must still be readable; check it on the contact sheet (MD section 5). For the review procedure see `practice-review-loop.md` section 4.
- **Labels no smaller than 34 px (1080 canvas)** (teardown "Labels never under 34 px on a 1080 canvas"); for how this relates to our `text_min_px` of 26 see section 12, item 2.
- **No animation jargon in on-screen text; name what the product learned** (forms `_router.md` section 4, item 9, same data set).

## 7. Color and light [general]

- **Take colors only from the palette**; no new hex color inside a component (MD section 6). The components of `kit/hf` read only `--hf-*` variables (`use.py` generates them from the world tokens).
- **Only one accent color, and it means something**: the thing that changes, the answer, the winner; accenting everything is accenting nothing (MD section 6). Teardown puts it as "the part that is working right now". Mapped to ours: the Art Director's "accent color only for the focus"; in group A it is the protagonist, in B the key number or current concept, in C the current step or the product, in D the name or the slogan.
- **Light is driven by state, not by time** (`glow = effort`): the light must explain the story (MD section 6). The glow of `hf-drift-grid` changes brightness only when the state changes; the sample film brightens at three places: end card, score, and film end.
- **A pale background reads in a feed; a dark one loses the first second** (teardown Rule 5 "Pale backgrounds read in a feed; dark ones lose the first second"). Near-white objects on a pale background need an outline or a darker base.
- **Check the contrast of accent-colored text separately**: the accent #FC5835 of the flat infographic is only 2.7:1 on a white card, and the HyperFrames contrast check wants 3:1 for large text (measured on the sample film); use ink color for key numbers and give the accent color to the dot or block next to them.

## 8. Texture: the picture is not dead [general]

- Overlay film grain at opacity ~0.09, changing the seed every other frame (MD section 7, `Grain` in `primitives.tsx`); for the high-energy level, generate a few seeded grain tiles at start-up and cycle them (explainer-high-energy "pre-generate a few seeded grain tiles at load and cycle them", which makes screenshots fast).
- A vignette + a dot grid that drifts a few pixels per second (MD section 7, `Background.tsx`: 4 px/s, 7 px/s).
- A hand-drawn "line wobble" for sketches and low-fidelity states, removed when quality goes up (MD section 7, `WobbleFilter`: baseFrequency 0.022, seed change at 12 Hz, displacement amount x 9). In the sample film the beat "going by feel?" wobbles and the next beat, "measure it first", is clean.
- Idle elements breathe: a running clock, a blinking cursor, a slow rotation (MD section 7; teardown "Nothing dead-still: one element always alive"). Our threshold: check when the picture does not change for 4 / 6 / 8 seconds (`craft-playbook.md` 7.4, by style); text that must be read stays still while it holds.

## 9. Continuity and transitions [general; for the breakdown by group see `../shots/transitions.md`]

1. **A persistent object beats a cut**: a prompt box, a spark or a slider passing through several scenes and changing roles is what makes it look designed and not assembled (MD section 8). In the sample film one accent-colored dot goes from the period of the opening, to the status position of the input box, to the protagonist of the single continuous shot, and never breaks.
2. **Every transition is driven by one object on screen**: five result dots merge into one and it is the iris; no generic wipes (MD section 8). At the high-energy level: "Transitions are objects, not cuts"; a hard cut is allowed only on strong beats, at most twice (explainer-high-energy). Mapped to ours: for groups B, C and D the first choice is `grow-from`.
3. **Use velocity**: motion blur and squash are computed from `value(t) - value(t - 1 frame)` and are not faked (MD section 8). The blur of `hf-roll-number` and the stretch of `hf-traveler` are both computed from velocity.
4. **One hero moment per film**, build toward it, do not spend it early (MD section 8). The hero moment of the sample film is the pull-back reveal of s3 (15.3-17.1 s).
5. **The camera is the edit**: no hard cuts; every scene change is a camera move (push, pull, slide) or a short blur dissolve (0.3-0.4 s) on an empty background (explainer-default).
6. **A single continuous shot**: the camera does not cut, the protagonist stays within the middle half of the frame, stations take half the frame width during interaction and the protagonist is 50-70 px; the reveal pulls back to show the whole journey (explainer-engaging).

## 10. The three energy levels mapped to our forms and the intensity curve

motion-graphics divides product explainer films into three levels (the README tables of the three skills). They are three arrangements on the same page contract (a `seek(t)` pure function); we use them by form group:

| | High energy explainer-high-energy | Default explainer-default | Single continuous shot explainer-engaging |
|---|---|---|---|
| Original length | 12-20 s (default 15 s, 128 BPM, 8 bars) | 45-90 s (default 60 s) | 10-30 s (default 12 s loop) |
| Structure | 6-8 scenes of 1.5-3 s each: spark opening -> brand slam -> kinetic triple -> signature picture -> short product segment -> proof -> liquid bridge -> end card | Opening -> problem -> 3-5 feature chapters (title line push-in + interface close-up + pull-back) -> proof -> integrations -> closing -> end card 3 s | One protagonist passes through 3-6 stations, the camera follows, and at the end it pulls back to see the whole path and dives back in |
| Rhythm | Something lands on the beat every half second; big changes on the beat, text on 1/8 and 1/16 notes | Each title line holds about 2 s; the interface runs at real speed (25 characters/s), 0.5 s hold after each result | Every touch point on the beat; 110-120 BPM |
| Camera | Slow tilt, slow rotation; one idea per scene | The camera is the edit: push-in, follow, pull-back, with 0.6-1.2 s easing or a z >= 0.95 spring | Critically damped follow (w ~ 6), 0.3x + pitch 15-25 degrees at the reveal |
| Transitions | Carried by a shape (fill, long bar wipe, a dot growing into the background); hard cuts only on strong beats, <= 2 | Camera moves or a 0.3-0.4 s blur dissolve | No cuts, no black |
| Forbidden | Template look, glow everywhere, emoji, more than 3 colors in one scene, small unreadable text, a scene without motion | Busy backgrounds, several accent colors, bouncy easing, emoji, big drop shadows, invented numbers | Cuts, black frames, caption overlays that explain the action, several protagonists, stations that do not react, floaty physics |
| `kit/hf` | `hf-beat-type`, `hf-mask-reveal`, `hf-grain-boil`, `hf-blur-dissolve` | `hf-ui-camera`, `hf-type-caret`, `hf-cursor-click`, `hf-state-morph`, `hf-highlight-sweep` | `hf-traveler`, the station reactions of `hf-state-morph` |
| Our forms | Group D: launch-reveal (a 15-20 s stretch at the start), kinetic-manifesto, beat-montage; the rapid-fire questions of viewer-challenge | Group C: ui-walkthrough, screen-story; group B: concept-explainer, data-story "push in to one reading" | Group C ui-walkthrough "one object goes through the whole flow", the process of concept-explainer; scale-journey borrows the pull-back |
| Curve (`craft-playbook.md` 3.0) | Energy curve, marked 0-5 per bar | Attention curve | Attention curve; the reveal is the peak |
| Intensity range | 3-5: triple 4, signature picture / end card 5; energy 0 on the beat before the reveal (400 ms of stillness) | 1-3: title 2, interface action 2-3, proof number 4 | 2-4: stations 2-3, reveal 4 |
| Visual contrast level (3.4) | 4-5 | 2-3 | 3-4 |

How to use it:

- **A 1-5 minute film can use the levels by segment**: the sample film `sample-hf-kit-demo` is a 26-second splice of three segments: a 5-second high-energy opening (energy 4), an 8-second default-level interface close-up in the middle (attention 2-3), an 8-second single continuous shot in the later part (the reveal is 4), and the end card. Per the forms `_router.md` section 3, step 4, in a long film split into segments, 1.5 states which form card each segment belongs to.
- **The original length is the length of a product promo**; our internal films are longer: high energy is used only for one segment at the beginning or the end (forms `_router.md`: in films longer than 60 seconds, manifesto and beat montage are used only for one segment at the beginning or the end); the default level can carry the whole film; a single continuous shot lasts 6-9 seconds and appears once per film (it is the hero moment).
- **"Never invent numbers" is stated at all three levels**: use only numbers given by the user or the website; sample content is fine, product statistics are not (Step 1 of the three skills). This matches our red line: sample numbers are labeled "sample", and the 86 points and the 50 items of the sample film are labeled so.
- **The intensity-curve rules stay**: units with energy >= 4 are no more than 1/3; build-up before a reveal; full-frame impacts <= 3 (3.3). The color triple of the high-energy level counts as one impact.

## 11. A few points on composition, 3D and simulation

- **One focal point per frame**; if two things compete, let one wait (MD section 9; the review-loop checklist).
- **Nothing important within ~60 px of the edge** (MD section 9; teardown); our safe area is 5% on all sides (96 px left and right, 54 px top and bottom), stricter on the left and right, so follow ours.
- **Frame 0 is a real picture**, not black (X autoplay uses frame 0 as the thumbnail) (MD section 9; teardown; web-sims). Do the same for internal films: when it is projected in a meeting room, the first frame is the cover.
- **The machine takes 60-70% of the viewport**; fix clipping parts with numbers and do not hide them with the camera (teardown Rules 7, Taste).
- **Start from a reference, not from imagination**; one source for real dimensions, and every reading comes from the same function that sets the pose (teardown Rules 1-3). Our counterpart: a sample interface should also look real (real layout, rounded corners, 1 px outline) but be labeled "sample".
- Pitfalls of 3D (only for when we do 3D later): bloom eats detail, keep emissive layers < 1.0 and raise them only at the hero moment; large metal areas roughness >= 0.45, envMapIntensity ~ 0.5; one hero object beats a crowd; a camera that flies into an object is worth ten orbits (web-sims Lessons; teardown).

## 12. Where they conflict with our rules, and what to do

| # | Theirs | Ours | Recommendation |
|---|---|---|---|
| 1 | Entrance cubic-bezier(0.16, 1, 0.3, 1), exit half the entrance (claude-motion, teardown) | Entrance easeOutCubic, exit 60-70% of the entrance (`craft-playbook.md` 7.1) | Native HyperFrames films use `HF.ease.out`: it is faster at the start and has a longer tail than easeOutCubic, so text "lands" more cleanly; make exits half the length but not shorter than 0.25 s. The canvas layer keeps reading `ease_in` from the world tokens. To be finalized and written back into 7.1 after 3 films |
| 2 | Labels no smaller than 34 px (teardown, 1080 canvas) | Lower limit for on-screen text `text_min_px` 26 (`spec/film.json`), subtitles 44 | 26 remains the hard lower limit (the check only knows it). For a film to be shown on phones or in a feed, the Art Director raises `text_min_px` to 34 at 2.2 (raise only); a film for meeting-room projection stays at 26. The 12-14 px small HUD type (explainer-high-energy) is not used |
| 3 | Scenes overlap: the next scene starts drawing before the previous one has finished (claude-motion) | The old text leaves before the new text arrives (forms `_router.md` section 4, item 5; Staging notes of `ui-walkthrough`) | Follow both: **containers, backgrounds and the protagonist may overlap, text in the same position may not**. The method is `M.vis` of motion-broll: the text enters 0.07 s after its container starts moving and leaves 0.12 s before the next morph. In a crossfade between scenes, let the outgoing scene finish most of its exit before the scene with text comes in (sample film s3 -> s4: exit at 20.2 s, entrance at 20.3 s, first line of text at 20.55 s). The `content_overlap` that the HyperFrames check reports in a 0.2 s crossfade is a warning and can be accepted |
| 4 | Overshoot of pop and elastic 22-35% (claude-motion) | Bounce overshoot <= 10% of the change (`craft-playbook.md` section 2) | Elements with text use only presets of <= 10% (settle, heavy, impact, MORPH); pop and above only for small non-text elements, at most 2 places per film, stated in `docs/3.2`. The sample film's period used pop at first and pressed on the text next to it, so it was changed to settle |
| 5 | The reveal pulls back to 0.3x to show the whole path (explainer-engaging) | Text on the stations must still be >= `text_min_px` when pulled back | Text on stations >= 40 px, pull-back no lower than 0.65x; if farther, treat the station text as decoration and do not put it into `must_show`. The sample film uses 0.72x |
| 6 | Safe margin ~60 px (claude-motion, teardown) | 5% on all sides: 96 px left and right, 54 px top and bottom | Follow ours |
| 7 | Reading hold: a phrase 1 s + 0.25 s for every word beyond three (claude-motion, teardown) | 1 second + words / 3 seconds (`craft-playbook.md` 7.3; Mandarin narration only: 1 second + characters / 5) | For on-screen text in English the two are close (4 words: theirs 1.25 s, ours 1.33 s); follow ours |
| 8 | Crossfade / blur dissolve is the default scene transition at the default level (explainer-default) | In groups B and C, "use crossfades sparingly", first choice `grow-from` (`../shots/transitions.md` 1.1) | In group C use `hf-blur-dissolve` only where one kind of thing changes to another, such as "title -> interface" and "interface -> end card", and write the reason; inside the same interface use camera moves and shape morphs |
| 9 | Loudness -14 LUFS, true peak <= -1 or -2 dBFS (claude-motion, teardown); -16 LUFS for the explainers | `spec/film.json`: -15 +/- 1.5 LUFS, true peak -1.0 dBTP | Follow ours |
