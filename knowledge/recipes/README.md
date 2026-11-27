---
title: "L3 Recipe cards: index and card template"
date: 2026-11-01T01:42:46+08:00
lastmod: 2026-11-01T21:30:00+08:00
tags: [ai-dlc, reference]
status: draft
---

# L3 Recipe cards: index and card template

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: 37 cards (16 motion preset cards + 21 scene cards), one template, mapping to the kit.js interface |
| v0.2 | 2026-11-01 | Updated for form-first v1.0: the index gets "Applicable forms" and "Engine" columns, the property table of all 37 cards gets two matching rows and a version table; new section 2.0 (coverage by form, how many cards come from Series 1, which forms they fit); section 2.3 (cards still to write) adds the gaps in groups B, C and D, including block cards that point to HyperFrames blocks; the card template gets two rows; the timeline is anchored on anchors instead of being hung on narration sentences |
| v0.3 | 2026-11-01 | New section 2.4: 13 HyperFrames component cards (`hf-*`, matching the `kit/hf/` component library, ported from claude-motion, teardown and motion-graphics), each used in a film in `sample-hf-kit-demo`; the sources, engine counts and by-form table in section 2.0 now include these 13; sections 1 and 3.3 describe how to write component cards (the skeleton uses only `HF.*` from `kit/hf`, timing hangs on the mark `M(name)`); new section 6, the `kit/hf` interface |

## 1. What this layer covers

- In 2.5 the director first looks up the recipe table in the form card for this film (`../forms/<short-name>.md`), then in L2 (`../shots/_router.md`, intent × form group). For each shot the director picks one recipe card or one HyperFrames block and writes it into the `recipe` field of `spec/shots.json`.
- Each card states its **applicable forms** (`universal`, a group name or a form short name, written the same way as in the precedents, see `../judgments/README.md`) and its **engine** (`canvas-kit` / `both` / `hyperframes`). A card whose applicable forms do not include this film's form is not the first choice; if you borrow it, write the reason in the shot list.
- Blocks from the HyperFrames registry (`npx hyperframes catalog`, 210 blocks) are another source of recipes. If you use only a block and need no skeleton of our own, you do not write a recipe card. Once a block has been used several times and has collected parameters and pitfalls, write it up as a "block card" (engine = `hyperframes`; the card says only how this block is used in our films: which parameters to change, what text and data to put in, known pitfalls).
- **Pick from the component library first.** `kit/hf/` (HyperFrames-native components, index `../../kit/hf/README.md`, cards in section 2.4) holds reviewed, parameterized parts: pick one and set its parameters. Write from scratch only if nothing fits, and hand a finished general-purpose part to the coordinator to add to the library.
- When the Motion Designer is assigned a card in 2.6 or 3.2, it reads only that card (plus the entries it refers to in `../shots/camera-moves.md` and `../shots/transitions.md`) and implements it on HyperFrames + canvas.
- The "Implementation skeleton" in a card uses only functions that really exist in `video-dlc/kit/kit.js` (the list is in section 5) and the native canvas API. The numbers in a card are defaults; values marked "suggested, to be measured" have not yet been verified in a finished film.
- In the 4.5 retrospective, write the causes of this film's repeated failures back into the "Known pitfalls" of the matching card, and write newly verified values into its parameter table.

## 2. Index

Paths under "Reference implementation" that start with a film name (`series1-story-v2/...`, `series1-verify-60s/...`, `sample-agent-30s/...`, `sample-gallery/...`, `sample-hf-kit-demo/...`, `sample-e2e-opener/...`) point to sample films made during development; they are not part of this repository, and each card contains everything needed to rebuild the shot. Paths starting with `kit/` or `video-dlc/kit/` are in this repository. Intent numbers are defined in `../shots/_router.md`. World abbreviations: CS cinematic-story, FI flat-infographic, WD whiteboard-doodle, RD realistic-drama, BB brand-beat, LK launch-keynote.

There are only three statuses: **Verified** (used in a finished film and checked on the render), **Sample-verified** (rendered and accepted in the `sample-gallery` motion sample film), **To implement**.

There are three engines (`hyperframes` splits into two kinds): **canvas-kit** (only a kit.js skeleton; relies on per-pixel effects: glow, particles, gradient light, characters drawn on canvas; a HyperFrames-native film puts it into a sub-composition as one canvas layer); **both** (the skeleton is canvas-kit, but layout, timing and parameters can be copied as they are; a HyperFrames-native film rewrites it in the sub-composition with HTML/CSS + GSAP from the parameter table; where the table names a similar block, you can start from that block); **hyperframes**: component cards (`hf-*`, the skeleton uses the `HF.*` functions of `kit/hf/`, 13 cards, see section 2.4) and block cards (use a registry block directly, currently 0 cards).

### 2.0 Which cards exist now, by form

**Sources**: 50 cards. The following first describes the 37 cards of v0.2; the 13 `hf-*` component cards in section 2.4 take their numbers and methods from the open-source repositories claude-motion, teardown and motion-graphics (MIT), and their reference implementation is `sample-hf-kit-demo` (form: launch-reveal, sample film). Of the 37 cards, 16 have a reference implementation from Series 1 (`grep -l l15 *.md`, minus this file, checked one by one):
- 12 come from `series1-story-v2` (form: first-person-monologue): `meeting-question-bubbles`, `screen-to-dot`, `dot-pass-through`, `glass-writing`, `strike-swap`, `lamp-iris`, `ai-companion-dialogue`, `dot-settles-in-chest`, `network-growth`, `dawn-statement`, `constellation-pullback`, `final-two-dots-card`. Of these, 11 apply only to group A (`glass-writing` and `final-two-dots-card` apply only to `first-person-monologue`); only `strike-swap` spans groups (group A `first-person-monologue`, group B `before-after` and `concept-explainer`, group D `kinetic-manifesto`; it was also used in `series1-verify-60s`).
- 4 come only from `series1-verify-60s` (form: concept-explainer): `doc-card-stamp`, `checklist-verdicts`, `root-cause-grid`, `week-repeat-loop`, all applicable to group B.
- In addition: `big-block-title` and `slam-title-period` come from `sample-agent-30s` (form: launch-reveal) and apply to group D; the 16 motion cards come from `sample-gallery` (a motion sample film in the launch-keynote world), most apply to groups C and D, and 5 are universal (`fx-06`, `fx-11`, `fx-13`, `fx-14`, `fx-16`); `sprite-entrance-nameplate` was used only in the test film `sample-e2e-opener` (form: first-person-monologue); `flat-chrome` and `doodle-draw-on` have not been used in a film yet.

**Status**: of the 19 verified scene cards, 13 apply to group A (the 12 from `series1-story-v2` plus `sprite-entrance-nameplate`; the films that verified them are all first-person-monologue), 4 apply to group B (`series1-verify-60s`, form: concept-explainer), 2 apply to group D (`sample-agent-30s`, form: launch-reveal); group C has no verified card. The bias audit counted 18; `sprite-entrance-nameplate` was verified later, in the test film.

**Engine**: canvas-kit 12 cards (11 cards from `series1-story-v2` + `sprite-entrance-nameplate`), both 25, hyperframes 13 (all `kit/hf` component cards; 0 block cards).

**Cards usable for each form** ("dedicated" = the form is listed in the card's applicable forms; the 9 "universal" cards are not counted as dedicated: 5 motion cards `fx-06`, `fx-11`, `fx-13`, `fx-14`, `fx-16`, and 4 component cards `hf-spring`, `hf-mask-reveal`, `hf-roll-number`, `hf-drift-grid`):

| Group | Form | Dedicated cards | Cards |
|---|---|---|---|
| A | first-person-monologue | 15 | the 12 from series1-story-v2, `fx-08-typewriter`, `sprite-entrance-nameplate`, `hf-blur-dissolve` |
| A | character-fable | 10 | `screen-to-dot`, `dot-pass-through`, `lamp-iris`, `dot-settles-in-chest`, `network-growth`, `dawn-statement`, `constellation-pullback`, `doodle-draw-on`, `hf-grain-boil` (jitter), `hf-blur-dissolve` |
| A | dialogue-sketch | 5 | `meeting-question-bubbles`, `lamp-iris`, `ai-companion-dialogue`, `sprite-entrance-nameplate`, `hf-blur-dissolve` |
| A | talking-head-plus | 3 | `fx-02-spotlight`, `sprite-entrance-nameplate`, `hf-blur-dissolve` |
| B | concept-explainer | 11 | `fx-04-scroll-story`, `strike-swap`, `doc-card-stamp`, `checklist-verdicts`, `root-cause-grid`, `week-repeat-loop`, `flat-chrome`, `doodle-draw-on`, `hf-grain-boil` (jitter), `hf-traveler`, `hf-highlight-sweep` |
| B | scale-journey | 1 | `hf-highlight-sweep` (also: the pull-back of `hf-traveler` can be borrowed) |
| B | timeline-chronicle | 6 | `fx-12-scroll-reveal`, `week-repeat-loop`, `flat-chrome`, `doodle-draw-on`, `hf-highlight-sweep`, `hf-blur-dissolve` |
| B | data-story | 3 | `fx-05-scramble`, `flat-chrome`, `hf-highlight-sweep` (also the universal `fx-11-digit-roll` and `hf-roll-number`, which data-story uses most) |
| B | before-after | 9 | `fx-01-edge-glow`, `fx-15-lift`, `strike-swap`, `doc-card-stamp`, `checklist-verdicts`, `week-repeat-loop`, `doodle-draw-on`, `hf-grain-boil` (draft -> final), `hf-highlight-sweep` |
| B | list-countdown | 8 | `fx-04-scroll-story`, `fx-09-marquee`, `fx-12-scroll-reveal`, `fx-15-lift`, `checklist-verdicts`, `root-cause-grid`, `flat-chrome`, `hf-highlight-sweep` |
| C | ui-walkthrough | 14 | `fx-01`, `fx-02`, `fx-03`, `fx-04`, `fx-07`, `fx-08`, `fx-10`, `fx-15` (motion presets); `hf-cursor-click`, `hf-state-morph`, `hf-traveler`, `hf-ui-camera`, `hf-type-caret`, `hf-highlight-sweep` (component cards, sample-verified) |
| C | screen-story | 8 | `fx-08-typewriter`, `fx-12-scroll-reveal`, `hf-cursor-click`, `hf-state-morph`, `hf-traveler`, `hf-ui-camera`, `hf-type-caret`, `hf-highlight-sweep` |
| D | launch-reveal | 12 | `fx-01`, `fx-02`, `fx-03`, `fx-05`, `fx-07`, `fx-09`, `fx-10`, `fx-15`, `big-block-title`, `slam-title-period`, `hf-beat-type`, `hf-highlight-sweep` |
| D | kinetic-manifesto | 7 | `fx-05-scramble`, `fx-08-typewriter`, `strike-swap`, `big-block-title`, `slam-title-period`, `hf-beat-type`, `hf-highlight-sweep` |
| D | beat-montage | 2 | `fx-09-marquee`, `hf-beat-type` |
| D | viewer-challenge | 0 | — |

Forms with 0–3 dedicated cards (viewer-challenge, scale-journey, beat-montage, talking-head-plus, data-story) rely mainly on HyperFrames blocks for now; the cards still to be written are in 2.3. In v0.2 group C had no scene card; now 6 `hf-*` component cards have been verified in a sample film (`sample-hf-kit-demo` s2, s3).

Borrowing (not the first choice; write the reason when you borrow): `hf-cursor-click` and `hf-state-morph` in the product segment of launch-reveal; the pull-back of `hf-traveler` in scale-journey; `hf-ui-camera` pushing in to a readout in data-story; `hf-type-caret` in kinetic-manifesto; `hf-beat-type` in the rapid-fire questions of viewer-challenge; `hf-blur-dissolve` in the "title -> interface" handoff of ui-walkthrough. `dot-pass-through` and `network-growth` serve as metaphors in concept-explainer; `network-growth` expresses "growing from one point into a network" in timeline-chronicle; `constellation-pullback` serves as the pull-back in scale-journey; the follow-up bubble of `ai-companion-dialogue` and the plan card of `doc-card-stamp` in screen-story; `big-block-title` as a chapter card in list-countdown.

### 2.1 Motion preset cards (matching the 16 functions of `K.fx`)

| Card | One-liner | Intents | Applicable forms | Engine | Applicable worlds | Status | Reference implementation |
|---|---|---|---|---|---|---|---|
| [fx-01-edge-glow](fx-01-edge-glow.md) | A band of light runs one or two laps around a card's rounded border and points out the recommended item | I04 contrast, I06 list, I15 cta | launch-reveal (group D), ui-walkthrough (group C), before-after (group B) | both; block: `lt-neon-border` | LK, BB, FI | Sample-verified | `sample-gallery/index.html` demos segment 1 (`// 01 edge glow`); `K.fx.edgeGlow` |
| [fx-02-spotlight](fx-02-spotlight.md) | The off-screen area dims; a pool of light travels through a few points and locks on the lead | I01 hook, I03 entrance, I09 roles | launch-reveal (group D), ui-walkthrough (group C), talking-head-plus (group A) | both | LK, CS, BB, RD | Sample-verified | demos segment 2 (`// 02 spotlight`); `K.fx.spotlight` |
| [fx-03-tilt](fx-03-tilt.md) | A card tilts slightly toward a virtual cursor, with a little lighting | I03 entrance, I09 roles | launch-reveal (group D), ui-walkthrough (group C) | both | LK, BB; FI usable | Sample-verified | demos segment 3 (`// 03 3D tilt`); `K.fx.tilt` |
| [fx-04-scroll-story](fx-04-scroll-story.md) | The layout stays fixed; the content is replaced section by section following the narration | I06 list, I05 causal | concept-explainer (group B), list-countdown (group B), ui-walkthrough (group C) | both | FI, LK, BB; CS usable; RD as picture-in-picture | Sample-verified | demos segment 4 (`// 04 scroll story`); `K.fx.scrollStory` |
| [fx-05-scramble](fx-05-scramble.md) | Characters flicker, then lock into the keyword from left to right | I02 thesis, I07 number | launch-reveal (group D), kinetic-manifesto (group D), data-story (group B) | both; block: `split-flap-board` | LK, BB; FI usable | Sample-verified | demos segment 5 (`// 05 scramble decode`); `K.fx.scramble` |
| [fx-06-parallax](fx-06-parallax.md) | Far, middle and near layers shift sideways by a coefficient to make depth; the text layer stays still | I03 entrance, I16 chapter (breathing space), I01 hook | universal | both | CS, RD, LK, BB | Sample-verified | demos segment 6 (`// 06 parallax`); `K.fx.parallax` |
| [fx-07-magnet](fx-07-magnet.md) | As the virtual cursor approaches, the main button is pulled toward it and pressed | I15 cta | ui-walkthrough (group C), launch-reveal (group D) | both | LK, BB, FI | Sample-verified | demos segment 7 (`// 07 magnet`); `K.fx.magnet`, `K.fx.cursorPath`, `K.fx.drawCursor` |
| [fx-08-typewriter](fx-08-typewriter.md) | Types out character by character at a real person's reading speed, with a caret | I02 thesis, I11 question (group A: inner self-question), I09 roles (AI reply) | screen-story (group C), ui-walkthrough (group C), kinetic-manifesto (group D), first-person-monologue (group A) | both; block: `code-typing`, `notes-reveal` | all except WD | Sample-verified | demos segment 8 (`// 08 typewriter`); `K.fx.typewriter` |
| [fx-09-marquee](fx-09-marquee.md) | A row of tags loops at constant speed as a background layer | I09 roles, I06 list (background) | launch-reveal (group D), beat-montage (group D), list-countdown (group B) | both; block: `news-ticker` | BB, LK, FI | Sample-verified | demos segment 9 (`// 09 marquee`); `K.fx.marquee` |
| [fx-10-shimmer](fx-10-shimmer.md) | A diagonal band of light sweeps across a rounded area, clipped to the corners | I08 timeline (loading -> ready), I07 number | ui-walkthrough (group C), launch-reveal (group D) | both | LK, BB, FI | Sample-verified | demos segment 10 (`// 10 shimmer`); `K.fx.shimmer` |
| [fx-11-digit-roll](fx-11-digit-roll.md) | A number rolls from its start value to the target, decelerating, with its basis next to it | I07 number | universal (data-story uses it most) | both; block: `mk-progress-stat`, `apple-money-count` | all | Sample-verified | demos segment 11 (`// 11 digit roll`); `K.fx.digitRoll` |
| [fx-12-scroll-reveal](fx-12-scroll-reveal.md) | A long list moves up; each item fades in and rises only when it enters the viewport | I06 list (long list), I08 timeline | list-countdown (group B), timeline-chronicle (group B), screen-story (group C) | both; block: `mk-specs-list` | FI, LK, BB | Sample-verified | demos segment 12 (`// 12 scroll reveal`); `K.fx.reveal` |
| [fx-13-elastic](fx-13-elastic.md) | Springs back once on arrival: confirm, stamp, like | I06 list (verdict), I15 cta | universal | both | FI, BB, WD; use sparingly in LK | Sample-verified | demos segment 13 (`// 13 elastic`); `K.fx.elastic` |
| [fx-14-stagger](fx-14-stagger.md) | A group of elements appears one by one, faster and faster; hold 0.5 s once the board is full | I06 list, I09 roles | universal | both | all | Sample-verified | demos segment 14 (`// 14 stagger`); `K.fx.stagger`, `K.pop` |
| [fx-15-lift](fx-15-lift.md) | The named card floats up with a deeper shadow; the others dim | I04 contrast, I06 list, I09 roles | ui-walkthrough (group C), launch-reveal (group D), before-after (group B), list-countdown (group B) | both | LK, BB, FI | Sample-verified | demos segment 15 (`// 15 hover lift`); `K.fx.lift` |
| [fx-16-easing](fx-16-easing.md) | One set of enter, exit and move easings for the whole film | all | universal | both | all | Sample-verified | demos segment 16 (`// 16 easing`); `K.fx.enter`, `K.fx.exit`, `K.ease`, `K.win`, `K.pop` |

`demos` is the `demos` array in `sample-gallery/index.html` (lines 642–788); the sample film's world is launch-keynote.

### 2.2 Scene cards (distilled from verified films)

| Card | One-liner | Intents | Applicable forms | Engine | Applicable worlds | Status | Reference implementation |
|---|---|---|---|---|---|---|---|
| [meeting-question-bubbles](meeting-question-bubbles.md) | In a meeting room the customer's questions pop up as bubbles, one per line; our side is left with an ellipsis and the picture sinks | I01 hook, I10 silence | Group A: first-person-monologue, dialogue-sketch | canvas-kit | CS, FI, BB; RD version to implement | Verified | `series1-story-v2/index.html` `scene1`, `meetingRoom`, `bubble`; `series1-verify-60s/index.html` `sceneMeet` |
| [screen-to-dot](screen-to-dot.md) | The projection screen shrinks to a point of light and carries the "answer" into the next act | I12 metaphor, transition | Group A: first-person-monologue, character-fable | canvas-kit | CS, RD | Verified | `series1-story-v2/index.html` `trans1` (constants `SCR`, `DOT0`) |
| [dot-pass-through](dot-pass-through.md) | A point of light enters from the left, passes through a person's chest and leaves on the right | I12 metaphor, I05 causal | Group A: first-person-monologue, character-fable; can be borrowed as a metaphor in concept-explainer, not the first choice | canvas-kit | CS, FI, BB | Verified | `series1-story-v2/index.html` `scene2`; `series1-verify-60s/index.html` `scenePass` |
| [glass-writing](glass-writing.md) | A rainy window late at night; the self-questions are written on the glass like breath | I11 question (group A: inner self-question), I10 silence | Group A: first-person-monologue | canvas-kit | CS | Verified | `series1-story-v2/index.html` `scene3`, `glassText` (constants `WIN`, `BOKEH`, `RAIN`, `DROPS`) |
| [strike-swap](strike-swap.md) | "Did you hand it in" is struck out with one stroke, and "did you understand" lights up | I04 contrast, I13 turn | first-person-monologue (group A), before-after (group B), concept-explainer (group B), kinetic-manifesto (group D); the "not A, but B" pattern at most once per film | both | CS, FI, BB, WD | Verified | `series1-story-v2/index.html` `scene3` (segment `f9`); `series1-verify-60s/index.html` `sceneSoWhat` |
| [lamp-iris](lamp-iris.md) | A desk lamp clicks on, and warm light spreads from the bulb in rings into the next act | I13 turn, I16 chapter | Group A: first-person-monologue, character-fable, dialogue-sketch | canvas-kit | CS, RD | Verified | `series1-story-v2/index.html` the "transition 3" segment in `draw`, `desk` (constant `BULB`) |
| [ai-companion-dialogue](ai-companion-dialogue.md) | The AI quietly appears beside the person: one connecting line, a follow-up bubble and the source card | I09 roles, I12 metaphor | Group A: first-person-monologue, dialogue-sketch; screen-story can borrow the follow-up bubble | canvas-kit | CS, FI, BB | Verified | `series1-story-v2/index.html` `scene4` (first half), `aiTile` |
| [dot-settles-in-chest](dot-settles-in-chest.md) | A point of light flies in from the AI, settles in the person's chest and leaves a ring of warm glow | I13 turn, I12 metaphor | Group A: first-person-monologue, character-fable | canvas-kit | CS, FI, BB | Verified | `series1-story-v2/index.html` `scene4` (after `settle`), the `glow` in `personFront` |
| [network-growth](network-growth.md) | Starting from the point of light in the chest, a net grows point by point | I12 metaphor, I13 turn | Group A: first-person-monologue, character-fable; concept-explainer and timeline-chronicle can borrow "growing from one point into a net" | canvas-kit | CS, BB, LK | Verified | `series1-story-v2/index.html` `scene6` (constant `NET`) |
| [dawn-statement](dawn-statement.md) | In a daybreak picture the key line goes from faint to solid and lands, then gives way to two lines of explanation | I14 quote | Group A: first-person-monologue, character-fable | canvas-kit | CS, BB | Verified | `series1-story-v2/index.html` `scene7`, `dawnSky` |
| [constellation-pullback](constellation-pullback.md) | Pull back from one desk; of a screen full of desks, two points of light come on in turn | I14 quote (lift), I15 cta (handoff) | Group A: first-person-monologue, character-fable; scale-journey can borrow the pull-back | canvas-kit | CS, LK | Verified | `series1-story-v2/index.html` `scene8` (constant `DESKS`) |
| [final-two-dots-card](final-two-dots-card.md) | Two points of light breathe side by side, the last invitation lands, and the picture holds | I15 handoff and call to action | Group A: first-person-monologue | canvas-kit | CS, BB | Verified | `series1-story-v2/index.html` `scene9` |
| [doc-card-stamp](doc-card-stamp.md) | A plan card pops up, its body grows line by line, an AI badge appears, and finally a stamp comes down | I01 hook, I02 thesis | Group B: concept-explainer, before-after; screen-story can borrow | both | FI, BB; WD uses a clipboard tracking sheet instead (to implement) | Verified | `series1-verify-60s/index.html` `sceneDoc` (plan card part), `stamp` |
| [checklist-verdicts](checklist-verdicts.md) | Checklist items pop up one by one, and each gets a verdict word at the end of its line | I06 list; I04 contrast (what should be done / what was done) | Group B: list-countdown, concept-explainer, before-after | both; block: `mk-specs-list` | FI, BB, WD | Verified | `series1-verify-60s/index.html` `sceneDoc` (`rows` segment) |
| [root-cause-grid](root-cause-grid.md) | A question shrinks to the top left as the title, and four root-cause cards pop up one by one in a 2×2 grid | I06 list, I05 causal | Group B: concept-explainer, list-countdown | both; block: `mk-placeholder-grid` | FI, BB, LK | Verified | `series1-verify-60s/index.html` `sceneRoot` |
| [week-repeat-loop](week-repeat-loop.md) | Two identical process chains line up one above the other; the second week is faster; the line ends with "and asked from scratch again" | I08 timeline, I05 causal | Group B: timeline-chronicle, before-after, concept-explainer | both | FI, BB; WD uses horizon positions instead (to implement) | Verified | `series1-verify-60s/index.html` `sceneWeek`, `chip` |
| [flat-chrome](flat-chrome.md) | Permanent furniture of a flat infographic film: top progress bar, top-left breadcrumb, numbered title | I16 chapter, I02 thesis | Group B: concept-explainer, list-countdown, data-story, timeline-chronicle | both | FI | To implement (the components are in kit.js but have not been used in a film) | `video-dlc/kit/kit.js` `ui.topProgress`, `ui.breadcrumb`, `ui.numberedTitle` |
| [big-block-title](big-block-title.md) | Number + oversized headline + light English line + two lines of explanation, entering with a blur | I02 thesis, I16 chapter | Group D: launch-reveal, kinetic-manifesto; list-countdown can borrow it as a chapter card | both | BB, LK | Verified | `sample-agent-30s/index.html` `bigBlock`, `topHead` |
| [slam-title-period](slam-title-period.md) | After one still beat the title slams in, a flash of light, and a gold dot drops to become the full stop | I15 handoff and ending, I14 quote | Group D: launch-reveal, kinetic-manifesto | both | BB, LK | Verified | `sample-agent-30s/index.html` `scEnd` |
| [sprite-entrance-nameplate](sprite-entrance-nameplate.md) | A realistic cut-out figure fades in and rises in front of a blurred background; a name bar slides out from the left | I03 entrance (character), I09 roles | Group A: dialogue-sketch, talking-head-plus, first-person-monologue | canvas-kit | RD | Verified (`sample-e2e-opener` S01, form: first-person-monologue) | `video-dlc/kit/kit.js` `photo`, `sprite`, `ui.nameplate` |
| [doodle-draw-on](doodle-draw-on.md) | Hand-drawn whiteboard: lines are drawn stroke by stroke, handwriting is written out letter by letter, chapter cards have colored round numbers | all intents under WD | character-fable (group A), concept-explainer (group B), before-after (group B), timeline-chronicle (group B) | both; block: `hw-path-text`, `hw-write-title`, `hw-pipeline`, `hw-frame`, `hw-text-cloud` | WD | To implement | none (`stroke` in `kit/worlds/whiteboard-doodle.json`) |

### 2.3 Candidates not yet written as cards

**Gaps in groups B, C and D.** These forms have no dedicated scene card yet, so films use HyperFrames blocks first; once a block has been used, write it up as a block card or a scene card. All block names are in the registry (`npx hyperframes catalog`); read the block's description before using it:

| Candidate card | Group / form | What happens on screen | Card type | Block or kit part to use first |
|---|---|---|---|---|
| ~~`ui-state-morph`~~ | C / ui-walkthrough | One shape changes between states without a cut; content arrives after the container has morphed and leaves before the next morph (form research: `twoclipping-402193`, `verbove-268381`) | written in v0.3 as the component card `hf-state-morph` | `app-showcase`, `ui-3d-reveal` |
| ~~`cursor-drive`~~ | C / ui-walkthrough | An enlarged cursor really clicks, drags and types; every result holds >=2.5 s (`bilimfili1-459762`) | written in v0.3 as the component cards `hf-cursor-click` + `hf-ui-camera` + `hf-type-caret` (dragging uses the `drags` of `HF.cursor`, not yet used in a film) | for device frames use `vfx-iphone-device`, `macos-tahoe-liquid-glass` |
| `terminal-session` | C / screen-story | Terminal commands are typed out, output scrolls past quickly, and it stops on the key line | block card | `code-snippet-apple-terminal-pro`, `code-typing`, `code-scroll`, `code-highlight` |
| `chat-thread` | C / screen-story | Messages drop in one by one, each with a sound (`apoorvjain25-309680`) | block card | `claude-exchange`, `chatgpt-exchange`, `message-thread-reveal`, `thread-message-stack` |
| `notification-stack` | C / screen-story | Notifications pile up one after another to show things backing up | block card | `notification-cascade`, `slack-notification-ad`, `macos-notification` |
| `chart-draw-on` | B / data-story | A line or bars draw themselves, the readout follows the leading edge of the line, one line of basis in the corner | scene card (kit's `K.ui.lineChart`) or block card | `mk-line-graph`, `data-chart`, `bar-chart-race` |
| `dot-matrix-ratio` | B / data-story | Some points of a dot matrix light up to show a proportion ("23 of 100") | scene card (kit's `K.ui.dotMatrix`) | — |
| `big-stat-progress` | B / data-story | A big number counts from 0 to the target, with a thin progress bar below | block card | `mk-progress-stat`, `apple-money-count`; our `fx-11-digit-roll` |
| `zoom-through-layers` | B / scale-journey | The camera advances at constant speed; the "door" of each layer holds the next layer (`koldo2k-778767`) | scene card | `camera-dolly-zoom`, `gallery-tunnel`, `exploded-stack` |
| `layer-stack-explode` | B / concept-explainer, scale-journey | An architecture layer stack explodes apart, each layer gets a label, then closes again | block card | `exploded-stack` |
| `flow-build` | B / concept-explainer | A flow or decision tree is built node by node | block card | `flowchart`, `flowchart-vertical`, `hw-pipeline` |
| `year-slam` | B / timeline-chronicle | Big year numbers slam in, with nodes getting denser the later they come (`rpa-dake-593915`) | scene card | `split-flap-board` |
| `split-compare` | B / before-after | The same composition as a left/right split or slider reveal, changing only one thing | scene card | `code-diff` (before/after of code), `mk-placeholder-grid` (2-up) |
| `reveal-four-step` | D / launch-reveal | Prepare -> build up -> burst -> settle and hold (form research, section 6, item 6) | scene card | `logo-outro`, `extruded-logo`, `glass-shard-title`, `wireframe-portal-title` |
| `feature-orbit` | D / launch-reveal | Capability cards appear one by one in orbit; the transition itself demonstrates the feature | block card | `orbit-card`, `carousel-circle-1`, `product-turntable` |
| `word-architecture` | D / kinetic-manifesto | Each sentence changes the structure of the picture; the last sentence stands on what the earlier words built (`gdgtify-929495`) | scene card | `weight-wave`, `mk-callout-highlight`, `carousel-text-circle-1` |
| `beat-cut-grid` | D / beat-montage | A cut on every beat, two neighboring beats never use the same shot, the first beat of a bar is the strongest (`pound75423-464968`) | block card | `beat-freeze-cut`, `editorial-flash-overlay`, `freeze-frame-dressing` |
| `question-countdown` | D / viewer-challenge | Question + countdown + reveal + reason | scene card | `mk-progress-stat` (countdown bar), `hw-text-cloud` (question bubble) |
| `pip-talking-head` | A / talking-head-plus | The person sits in picture-in-picture at the bottom right, full-screen picture cards cut in, and the words on the cards follow the spoken words exactly | scene card | `lt-clean-bar`, `lt-kicker-name` (name bar), `yt-vertical-fill` |
| `fable-walk` | A / character-fable | A small character walks into the picture, stops and points at a card | block card | `lottie-character-walk` |

**Can still be distilled from verified films, not written this time**: `dual-meter-gap` (`series1-verify-60s` `sceneMeter`, a comparison bar with the plan full and the capability empty), `threshold-gate` (`sample-agent-30s` `scRelease`, in a terminal the first run fails the line and the second passes), `flywheel-list` (`sample-agent-30s` `scLoop`, a list of big words runs in a circle, build / verify / guard in three parts), `bounce-dot-open` (`sample-agent-30s` `scIntro`, a gold dot drops, bounces, squashes and stretches), `card-assemble` (`sample-agent-30s` `scBuild`, four modules fly in and snap together). For the hand-drawn whiteboard direction, the L1 file `../worlds/whiteboard-doodle.md` also lists `doodle-chapter-number` (colored round number on the chapter card) and `doodle-metaphor-fence` (a metaphor object: a fence); both are currently folded into `doodle-draw-on`, and whether to split them is to be decided when hand-drawn assets are made. Cells in the L2 routing table that refer to these techniques say "candidate".

### 2.4 HyperFrames component cards (`kit/hf/`)

`kit/hf/` is the HyperFrames-native component library. Each component = a copyable piece of HTML + a JS function (`HF.*`) that adds tweens to a GSAP timeline; colors and fonts come from CSS variables generated from the world tokens, and the picture is a pure function of time. To install into a project: `python3 <video-dlc>/kit/hf/use.py <project dir>`. The numbers follow the open-source repositories (claude-motion, teardown, motion-graphics, MIT); the source is written in each card's "Borrowed from". All 13 cards have been used in `sample-hf-kit-demo` (26.1 seconds, flat-infographic, form: launch-reveal plus a ui-walkthrough segment), and their status is "Sample-verified"; the liquid indicator bar of `hf-state-morph` was only snapshot-tested.

| Card | One-liner | Intents | Applicable forms | Engine | Applicable worlds | Status | Reference implementation |
|---|---|---|---|---|---|---|---|
| [hf-spring](hf-spring.md) | Closed-form spring: use as a GSAP ease, or stack it into a value that changes target several times; identical under any seek | all (settling) | universal | hyperframes (`core.js`) | all, choose the preset by world | Sample-verified | `kit/hf/core.js` `HF.springEase`, `HF.track`, `HF.SPRING` |
| [hf-mask-reveal](hf-mask-reveal.md) | Text slides up from below a clipping line and straightens from 5°, staggered 0.09 s per word | I02, I14, I15 | universal | hyperframes; component `per-word-rise` | all (except WD) | Sample-verified | `components/mask-reveal`; sample film s4 |
| [hf-roll-number](hf-roll-number.md) | Odometer-style rolling digits with speed-based blur; two values flip vertically | I07, I17 | universal (data-story and before-after use it most) | hyperframes; component `number-wheel` | all | Sample-verified | `components/roll-number`; sample film s2, s3 |
| [hf-drift-grid](hf-drift-grid.md) | A dot grid drifts toward the top left at 4 and 7 px/s, a glow follows the state, vignette | background layer | universal | hyperframes | FI, LK, BB; for CS drop the dot grid | Sample-verified | `components/drift-grid`; sample film root composition |
| [hf-grain-boil](hf-grain-boil.md) | Grain changes every frame (small seed image at 30 Hz); text in draft state jitters and settles when final | grain: all; jitter: I12, I04, I13 | grain: universal; jitter: character-fable, concept-explainer, before-after | hyperframes | grain opacity set by world; jitter: throughout the film in WD, in one place in other worlds | Sample-verified | `components/grain-boil`; sample film root composition, s1 |
| [hf-cursor-click](hf-cursor-click.md) | The cursor moves along an arc, arrives 0.16 s early, presses, ripples, hover state | I17, I15 | ui-walkthrough, screen-story; launch-reveal can borrow | hyperframes | FI, LK, BB | Sample-verified | `components/cursor-click`; sample film s2 |
| [hf-state-morph](hf-state-morph.md) | One shape without a cut: the container changes first, the text arrives after; the indicator's leading edge is fast and its trailing edge slow | I17, I08, I19 | ui-walkthrough, screen-story; launch-reveal can borrow | hyperframes; component `tabs-slide-indicator` | FI, LK, BB | Sample-verified (liquid to implement) | `components/state-morph`; sample film s2 |
| [hf-beat-type](hf-beat-type.md) | Each word gets two beats, each with its own background color and treatment, hard cut on the beat, blocks staggered by 1/16 notes | I01, I20, I11 | launch-reveal, kinetic-manifesto, beat-montage | hyperframes; component `kinetic-type-swap` | BB, LK, FI | Sample-verified | `components/beat-type`; sample film s1 |
| [hf-traveler](hf-traveler.md) | One continuous shot: the lead hops across a series of stops, the camera follows, pulls back to show the whole route, then dives back in | I05, I17, I13 | ui-walkthrough, screen-story, concept-explainer; scale-journey can borrow | hyperframes; component `offset-path-traveler` | FI, LK, BB | Sample-verified | `components/traveler`; sample film s3 |
| [hf-ui-camera](hf-ui-camera.md) | Interface close-up: push in on a control, follow the typing, pull back to the full view, all without a cut | I17, I03, I18 | ui-walkthrough, screen-story; data-story can borrow | hyperframes | FI, LK, BB | Sample-verified | `components/ui-camera`; sample film s2 |
| [hf-type-caret](hf-type-caret.md) | Types at 25 characters per second; the caret stays solid while typing and blinks once typing stops | I17, I11, I02 | screen-story, ui-walkthrough; kinetic-manifesto can borrow | hyperframes; block `code-typing` | all except WD | Sample-verified | `components/type-caret`; sample film s2 |
| [hf-highlight-sweep](hf-highlight-sweep.md) | After the text lands, a block of 18% accent color sweeps from left to right behind the keyword | I14, I02, I15 | group B, group C; launch-reveal, kinetic-manifesto | hyperframes; component `marker-highlight` | FI, BB, LK; marker style for WD | Sample-verified | `components/highlight-sweep`; sample film s4 |
| [hf-blur-dissolve](hf-blur-dissolve.md) | The previous scene fades out with blur over 0.35 s; the next fades in with blur over 0.4 s, already moving | transition, I16 | group A, timeline-chronicle; ui-walkthrough can borrow | hyperframes; block `transitions-blur` | all | Sample-verified | `components/blur-dissolve`; sample film s2, s3, s4 |

The sample film `sample-hf-kit-demo` was reviewed with contact sheets (0.3 s after each mark, every 0.2 s at the four transitions, `--cuts`, phone width); those sheets and its review log are not shipped. The taste rules for motion and the review loop are in `../books/practice-motion-design.md` and `../books/practice-review-loop.md`.

## 3. Card template

Every card uses the structure below. The heading order does not change, so that an agent can fetch a section by its heading.

````markdown
---
title: "Recipe card · <card name>: <English name>"
date: …
lastmod: …
tags: [ai-dlc, reference]
status: draft
---

# <card name>: <English name>

| Version | Date | Main changes |
|---|---|---|
| v0.1 | … | First version |

| Property | Value |
|---|---|
| Name | <card name> (<English name>) |
| One-liner | <what happens on screen in this shot> |
| Applicable intents | <I06 list (main), I15 cta> |
| Applicable worlds | <main use, usable, use with care; write them separately when the status differs between worlds> |
| Applicable forms | <universal / group name / form short name; write borrowable ones separately, e.g. "Group A: first-person-monologue, character-fable; concept-explainer can borrow it as a metaphor"> |
| Engine | <canvas-kit / both / hyperframes; if there is a similar HyperFrames block, give the block name> |
| Duration | <seconds this card takes, and its relation to the narration> |
| Energy | Low / Medium / High |
| Status | Verified / Sample-verified / To implement |
| Reference implementation | <file path + function name or segment> |
| Borrowed from | <which card of video-shotcraft (Apache-2.0); write "none" if there is none> |

## Composition
Elements, positions (1920×1080 coordinates), layers (far to near), where the focus is.

## Timeline
Written relative to anchors. Hang on a line: S(n) start of line n of this shot, E(n) its end, D(n) its duration; hang on a beat: B(bar, beat); hang on a unit: U(id) + frac (the last two are M2).
Examples: "S(1)+0.4 first bubble pops up", "S(2)+D(2)×0.6 verdict word appears", "B(3,1) first capability card lands".

## Parameters
| Parameter | Default | How it feels when adjusted |

## Known pitfalls
What went wrong in implementation; the 4.5 retrospective appends here.

## Shot contract example
One shot from `spec/shots.json` (strict JSON, no comments).

## Implementation skeleton
A piece of JS that can be edited directly, using only functions that exist in kit.js, ending with `SHOTS.push(...)`.
````

### 3.1 How to write the timeline

- Time points hang on anchors, never on absolute seconds (four kinds of anchor: line, beat, unit, mark). After the script lines are changed, the voiceover is redone or the BPM changes, `timeline.json` changes and the picture follows automatically.
- Films with narration hang on lines: line numbers are always "line n of this shot", and S(1) is the start of the first line of this shot. The matching line number in the original film goes in brackets, for example "S(3) (line 3 of the original film)". All the timelines of the existing 37 cards are written by line, because their reference implementations are all narrated films.
- Beat-driven films (groups D and C) hang on beats: `B(bar, beat)`; groups B and C films without narration hang on units: `U(id)` + `frac`. The check chain does not support these two forms yet (M2). Until it does, a card may write its timeline by beat or unit, while the contract uses a line anchor or a mark, and G2 states which checks cannot measure it.
- For time points that involve holding, state which moment counts as "settled", so that `within_s` and `hold_after_s` in the contract can be filled in.

### 3.2 Fields of the contract example

The checks read only the fields below (`video-dlc/checks/lib.mjs`, `spec2checks.mjs`); not one letter of the names may be wrong:

| Field | Meaning | How the check uses it |
|---|---|---|
| `id` | Shot number, same as the `id` in `SHOTS` | `shotCovers` uses it to find the record with `kind: "shot"` in the frame log |
| `lines` | Ids of the narration lines this shot covers; one line belongs to only one shot (for films without narration, covering by unit or beat is M2 work) | At the midpoint of each line, this shot must be on screen (opacity > 0.5) |
| `owner` | Which role it belongs to, default `motion-designer` | The check file goes into `checks/<owner>/` |
| `must_show[]` | `{text, at_line, frac, within_s, min_px}` | Sample at `frac` of line `at_line` plus `within_s` seconds (default 0.8): text opacity >=0.85, fully shown, text height >= `min_px` |
| `must_show_asset[]` | `{id, at_line, frac, within_s}` | At the same moment the frame log must contain this asset ID with opacity >=0.85 |
| `hold_after_s` | How long it must still hold after settling | Applies to **every** `must_show` of the shot: at the sample moment plus this many seconds the text is still there (opacity >=0.85). If the shot dims the previous item as it moves on to the next, the dimmed ones fail; for such a shot, leave out `hold_after_s` or split it into two shots |
| `max_focus` | At most how many large texts on screen at the same time (>=64px, opacity >=0.5, subtitles excluded) | Taken once at the midpoint of each line of the shot, counted by distinct text |

The fields below are not read by the checks; they are for the director's review, the final review and people, and the examples in the cards follow this style:

| Field | How to write it |
|---|---|
| `intent` | English name of the L2 intent, for example `"list"` (see the numbering table in `_router.md`) |
| `recipe` | Card name, for example `"checklist-verdicts"`; for motion cards the short number `"fx-01"` also works (this is how `sample-gallery/spec/shots.json` writes it) |
| `fallback_recipes` | Array of fallback card names |
| `camera` | `{"move": "<move name in camera-moves.md>", "s": [start, end], "focus": [x, y], "ease": "eIOC"}`; for no movement write `{"move": "static"}` |
| `transition_out` | Transition name from `transitions.md`, for example `"cross-dissolve"` |
| `energy` | `[lower, upper]`, levels 1–5 (the visual contrast levels in `craft-playbook.md` 3.4) |
| `rubric` | Array of strings, subjective review questions |

**Text drawn by `K.runs` is logged by segment**: "Slow is / fast / ." is three records in the frame log, so a `must_show` with the whole sentence is never found; write it by segment (the most important one). `max_focus` also counts by segment, so three large segments count as 3.

Work out the sample moment carefully: start of line `at_line` + `frac` × line length + `within_s`. If `within_s` is omitted it is 0.8 s, which easily runs past the end of a short line (under 1.5 s) and samples the next shot; always write `within_s` explicitly for short lines.

### 3.3 Conventions for the implementation skeleton

**The skeleton of a component card (`hf-*`, engine hyperframes)** is a piece of HTML + JS inside a sub-composition. It uses only `HF.*` from `kit/hf` (section 6) and GSAP `set / to / fromTo`; timing hangs on the mark `M(name)` (`tools/marks.json`, written into `window.MARKS` in `index.html` by `tools/marks.py`); in the sub-composition write `L = name => M(name) - host data-start`. The ending is not `SHOTS.push` but `window.__timelines["<sub-composition id>"] = tl`. The check chain does not read `at_mark` in a contract example yet (M2), so G2 states that these are checked by hand on the contact sheet.

What follows are the conventions for canvas-kit skeletons (for cards whose engine is "both", a HyperFrames-native film rewrites them with HTML/CSS + GSAP from the parameter table: one sub-composition per shot, the shot's root node carries `data-vdlc-shot`, images carry `data-asset`, for the DOM probe to read).

The skeleton assumes the project was copied from `video-dlc/starter/index.html` and already has these names:

```js
const L = {}; TL.lines.forEach(l => { L[l.id] = l; });
const S = id => L[id].start, E = id => L[id].end, D = id => L[id].dur;
const DUR = TL.duration;
K.init(cv, TOKENS);
const { ctx } = K;          // native canvas context, used only to draw shapes and clip
const C = TOKENS.colors;    // world color values
const SHOTS = [];           // K.run(t, SHOTS) is called every frame
```

- At the top, the skeleton writes the real ids of lines 1 and 2 of this shot in `timeline.json` with `const L1 = …, L2 = …;`; replace them with the real values when you start.
- It ends with `SHOTS.push({ id, s, e, fi, fo, draw: (t, a) => K.alpha(a, () => { … }) })`. `id` must match the shot number in the contract, otherwise `shotCovers` fails.
- `K.run` passes only the opacity `a` to `draw` and does not multiply it in for you; inside `draw` always wrap the drawing in `K.alpha(a, …)`.
- World-specific color names (`accent2`, `bulb`, `dawn0`, `warn`, `ok`, …) do not exist in every world; always read them with a default: `K.col("bulb", "#FFE2B0")`.
- **Text that must be read is always drawn with `K.text`, `K.runs` or `K.ui.*`**, which write the frame log. Text drawn directly with `ctx.fillText` is invisible to the checks, so `must_show` will certainly fail and the forbidden-word check will miss it. For decorative small text (texture text not meant to be read) use `K.text(…, { role: "texture" })`; the text-height check skips it.
- Realistic cut-outs, backgrounds and icons may only be drawn with `K.photo`, `K.sprite` and `K.icon` by asset ID, which write the asset log; the asset ID must be in `assets/manifest.json`.

## 4. Mapping when porting code from the three finished films

`series1-story-v2`, `series1-verify-60s` and `sample-agent-30s` all predate kit.js and use small functions defined in their own files. kit.js was distilled from them, and names and parameter order differ; when porting, change the code according to this table:

| Code in the film | kit.js equivalent | Note |
|---|---|---|
| `T(s, x, y, { fam: SERIF, … })` | `K.text(s, x, y, { family: "serif", … })` | `fam` becomes `family`; the value is `"sans"` / `"serif"` / `"hand"` |
| story version `runs(parts, x, y, common)` | `K.runs(parts, x, y, common, align)` | in the kit version the alignment parameter comes last, default `"center"` |
| verify version `runs(parts, x, y, align, common)` | `K.runs(parts, x, y, common, align)` | different parameter order |
| story version `bubble(x, y, w, h, text, alpha, sc, { tx })` | `K.ui.bubble(x, y, w, h, s, { tail, alpha, sc })` | `tx` is renamed `tail`; opacity and scale go into the options |
| verify version `bubble(…, { tail: "left" })` | `K.ui.bubble(…, { tail: x coordinate })` | the verify version's tail sticks out obliquely at the bottom left; the kit version is a triangle pointing down, its position given by an x coordinate |
| `cam(sc, fx, fy, fn)` | `K.cam({ s: sc, fx, fy }, fn)` | adds `dx`, `dy`, `rot` |
| `vgrad(c0, c1, c2)` | `K.vgrad([[0, c0], [0.55, c1], [1, c2]])` | pass an array; with three colors the story version's middle stop is at 0.55 |
| `vignette(a)` | `K.vignette(a)` | same |
| `pop(t, t0, d)` | `K.pop(t, t0, d, from)` | the story version starts at scale 0.75; the verify version at 0.6 with a bigger rebound (c1 = 1.7); to get that feel pass `from: 0.6` |
| `fadeWin(t, s, e, fi, fo)` | `K.win(t, s, e, fi, fo)` or leave it to `K.run` | the kit version's enter easing uses the world's `motion.ease_in` |
| `stamp(text, x, y, t0, t, size, rot)` | `K.ui.stamp(text, x, y, t, t0, { size, rot })` | **t and t0 are in the opposite order** |
| `aiTile(x, y, sc, alpha, glow)` | `K.ui.aiTile(x, y, sc, alpha, { glow })` | |
| `avatar(x, y, r, col)` (the verify version's simple portrait) | no equivalent | scale `K.personFront` down, or draw a circle and shoulder line with `ctx` (no text, does not affect the checks) |
| `sphere(x, y, r, …)` (the 30s version's 3D gold ball) | no equivalent | use `K.glowDot`; for a 3D highlight draw it yourself with `ctx.createRadialGradient` |
| `slide(…)` (projection-screen plan page) | no equivalent | the card gives a version assembled from `K.rr` |

## 5. The kit.js interface that exists today (write skeletons with only these)

Checked 2026-11-01 against the final `return {…}` of `video-dlc/kit/kit.js`.

- Math and time: `K.clamp`, `K.lerp`, `K.inv`, `K.smooth`, `K.ease.{linear, eOC, eOQ, eOX, eIQ, eIC, eIOC, eOB, elastic}`, `K.E(name)`, `K.rng`, `K.hash`, `K.noise1`, `K.settle`, `K.pop`, `K.win`
- Initialization and logs: `K.init`, `K.begin`, `K.col`, `K.fam`, `K.log`, `K.rec`, `K.TAU`, `K.ctx`, `K.W`, `K.H`, `K.T`
- Basic shapes: `K.measure`, `K.text`, `K.runs`, `K.wrap`, `K.rr`, `K.seg`, `K.arrow`, `K.radial`, `K.glowDot`, `K.vgrad`, `K.fill`, `K.vignette`, `K.dotGrid`, `K.grain`, `K.cam`, `K.scaled`, `K.alpha`
- Motion presets: `K.fx.{edgeGlow, spotlight, tilt, scrollStory, scramble, parallax, magnet, typewriter, marquee, shimmer, digitRoll, reveal, elastic, stagger, lift, enter, exit, cursorPath, drawCursor}`
- Components: `K.ui.{card, chip, stamp, bubble, nameplate, checkRow, progress, topProgress, breadcrumb, numberedTitle, bigNumber, quote, lineChart, dotMatrix, docPage, aiTile}`
- Characters and assets: `K.personFront`, `K.personBack`, `K.img`, `K.photo`, `K.sprite`, `K.icon`
- Orchestration: `K.subtitles`, `K.run`, `K.iris`

**Parameters that are hard-coded and cannot be passed** (checked when the cards were written; to change them, file a component request): the light of `K.fx.shimmer` is fixed white; `K.fx.lift` rises 14px, scales up 3.5% and its shadow goes 0.6→1.5; `K.fx.exit` is fixed at eIQ and the fade-out of `K.win` is fixed at eIOC, neither reads the world's `motion.ease_out`; the font size of `K.ui.breadcrumb` is fixed at 22px. Also, `weights.serif` of brand-beat is an empty array (the Songti serif font is not loaded), so `family: "serif"` falls back to a system font; always use sans in that world.

**Not in kit.js** (do not write them in a skeleton): blur layers, stroke growth (draw-on), hand-drawn jittery lines, mask wipes, white flashes, screen shake, particles. When you need them, assemble them from the functions above plus the native `ctx` API; the cards say how. To make one a general-purpose part, file a "component request" with the coordinator, and update the card after it has been added to kit.js.

## 6. The kit/hf interface (component-card skeletons may use only these)

Checked 2026-11-01 against `video-dlc/kit/hf/core.js` and `kit/hf/components/*/*.js`; for parameters see `../../kit/hf/README.md` and the header comment of each component's JS.

- Math and easing: `HF.clamp`, `HF.lerp`, `HF.seg`, `HF.smooth`, `HF.band`, `HF.prog`, `HF.bezier`, `HF.ease.{out, in, inOut, land, cubicInOut, cubicOut, quintic, linear}`
- Springs: `HF.S`, `HF.SPRING.*`, `HF.fromRemotion`, `HF.settleTime`, `HF.springEase`, `HF.springTo`, `HF.track`, `HF.ctrack`, `HF.step`, `HF.kf`
- Randomness and tokens: `HF.rng`, `HF.hash`, `HF.world`, `HF.col`, `HF.isDark`, `HF.hex`, `HF.rgba`
- Orchestration: `HF.scene(tl, dur)` → `{ add, render, done }`; `HF.vis`, `HF.applyVis`; `HF.path`, `HF.presses`, `HF.crossTimes`; `HF.split`, `HF.$`, `HF.el`, `HF.setText`
- Components: `HF.maskReveal`, `HF.rollNumber`, `HF.rollSwap`, `HF.driftGrid`, `HF.grain`, `HF.boil`, `HF.cursor`, `HF.morph`, `HF.liquid`, `HF.beatType`, `HF.traveler`, `HF.camera`, `HF.typeOn`, `HF.highlight`, `HF.dissolve`

**Not in kit/hf**: motion blur (sub-frame accumulation), 3D objects, particles, stroke-by-stroke handwriting, HUD viewfinder text. When you need them, write them with GSAP + DOM, and hand finished general-purpose parts to the coordinator to add to `kit/hf` (sections 4 and 5 of `kit/hf/README.md`).
