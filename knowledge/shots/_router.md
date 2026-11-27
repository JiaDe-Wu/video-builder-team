---
title: "L2 shot intent router: what the viewer should feel in each shot, how to shoot it, and which recipe card or HyperFrames block to use in each form group"
date: 2026-11-01T02:05:25+08:00
lastmod: 2026-11-01T09:26:48+08:00
tags: [ai-dlc, reference]
status: draft
---

# L2 shot intent router

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: 16 shot intents. Each gets the viewer feeling, shot size / camera position / movement, layout, duration and hold, recommended recipe cards for the 6 worlds, common mistakes; a closing "intent x world -> recipe card" table |
| v0.2 | 2026-11-01 | Reworked for form-first v1.0: the summary table and the per-intent recommendation tables changed from "x world" to "x form group (A/B/C/D)", each cell naming a recipe card and a HyperFrames block; the 12 cards that came from `series1-story-v2` stay in group A only (audit C-28, C-29); the definitions of I10, I11, I12, I13 were rewritten in general terms, with the narrative wording moved into one row for group A (C-27, C-30); added 6 intents: I17 UI action, I18 Chart and data growth, I19 Product / capability reveal, I20 Beat event, I21 Layer traversal and structure build, I22 Messages and commands (audit 4.2 "gaps"); time points hang on anchors |

## 1. How to use this

The Director works through four steps for each shot in 2.5:

1. **Pick the intent**: what the viewer should feel in this shot (section 3; pick one of the 22; a shot has exactly one intent).
2. **Pick the way to shoot it**: shot size, camera position, movement, layout and duration start from that intent's defaults; a change to a default needs a written reason. Movement names are in `camera-moves.md`, transition names in `transitions.md`.
3. **Pick the recipe**: first look at the recipe table (with HyperFrames blocks) in this film's form card (`../forms/<short-name>.md`) that 2.5 uses; **what the form card says wins**. If the form card does not cover it, look in the section 4 summary table "intent x form group". How the same card feels in different worlds (font, base color, movement amplitude) is in the "Notes" column of each intent's small table and in the L1 world files. Write the chosen one into the contract's `recipe` (for HyperFrames-native films, the block name), and pick one alternative for `fallback_recipes`. Cards marked "to be built" need a component request first; cards marked "candidate" have no card written yet (`../recipes/README.md` 2.3); check block names with `npx hyperframes catalog`.
4. **Write the contract**: fill `spec/shots.json` using the "shot contract example" in the recipe card; fill `must_show`, `hold_after_s` and `max_focus` using the hold defaults in this section. Time points in the contract hang on anchors (line, beat, unit, marker); **the check chain currently supports line anchors only** (`at_line`); beat, unit and marker anchors are M2 work, and until then films without narration can only rely on the film review and the contact sheet.

Companion files:
- `../forms/_router.md`: the form cards (L0, 16 forms) and a lookup of forms by scenario. The form decides the sections and units; this router decides how each shot is shot.
- `arcs.md`: whole-film structures, giving the recommended intents for each section.
- `camera-moves.md`, `transitions.md`: how movements and transitions are implemented, with parameters.
- `../recipes/README.md`: recipe card index, templates, kit.js interface list.
- `../worlds/_router.md`: L1 worlds (visual feel).
- `../books/craft-playbook.md`: its section 4 is the master outline for this router (intent -> shot size, camera movement, layout, hold, transition, sound).

Form groups:

| Group | What the viewer follows | Form short names |
|---|---|---|
| A follows the person | The experience of one or several characters | `first-person-monologue` First-person monologue (Series 1 belongs to this one), `character-fable` Character fable, `dialogue-sketch` Multi-character sketch, `talking-head-plus` Talking head plus graphics |
| B follows the content | One question being made clear | `concept-explainer` Concept explainer, `scale-journey` Scale journey, `timeline-chronicle` Timeline, `data-story` Data story, `before-after` Before and after, `list-countdown` List countdown |
| C follows the interface | Operations and messages happening on an interface | `ui-walkthrough` UI walkthrough, `screen-story` Story in the interface |
| D follows the rhythm | The beat of the music and the on-screen text | `launch-reveal` Launch reveal, `kinetic-manifesto` Manifesto / kinetic type, `beat-montage` Beat montage, `viewer-challenge` Viewer challenge / quiz |

World abbreviations (used in the Notes columns): CS cinematic story `cinematic-story`, RD realistic drama `realistic-drama`, FI flat infographic `flat-infographic`, WD whiteboard doodle `whiteboard-doodle`, BB brand beat `brand-beat`, LK launch keynote `launch-keynote`.

Form labels for the examples: `series1-story-v2` (the Series 1 sincere-narrative version) is a first-person monologue; `series1-verify-60s` is a concept explainer (opens on a case, third-person narration); `sample-agent-30s` is a launch reveal (120 BPM, no narration, six steps appear on the beat).

## 2. The 22 intents at a glance

| ID | English name (contract `intent`) | Intent | The viewer should feel | Default shot size | Default movement | Hold after it lands | Main form groups |
|---|---|---|---|---|---|---|---|
| I01 | `hook` | Opening hook | "This concerns me. What comes next?" | Medium -> close-up; UI and text cards as close-up | `slow-push` / `static` | 1.0-1.5 s after the hook lands | All |
| I02 | `thesis` | Thesis | "This film is about this one thing" | Large type + large empty space | `static` | >=1 s | B, D |
| I03 | `entrance` | Subject entrance (person, product, interface, mechanism) | "What / who is this, and what situation is it in" | Wide -> medium | `static` / `slow-push` | >=1.5 s after the subject's action ends | All |
| I04 | `contrast` | Contrast | "The difference is right here" | Wide, frontal | `static` / `truck` | >=2 s after both sides are on screen | B |
| I05 | `causal` | Cause chain and process | "So it happens step by step like this" | Medium | `static` / `truck` | 0.5 s after the arrow lands, 1 s for the whole chain | B |
| I06 | `list` | List of N points | "How many in total, and which one are we on" | Wide (whole list visible) | `static` | 0.5 s after the board is full | B, D |
| I07 | `number` | Number reveal | "That many (that few)?" | Close-up | `static` / small push | >=1.5 s | B, D |
| I08 | `timeline` | Time and progress | "Time is passing; where have we got to" | Wide | `static` / `truck` | Each cell holds until the end of its unit | B |
| I09 | `roles` | Division of labor and roles | "Who is responsible for what" | Wide to medium | `static` | 1 s after all have appeared | A, B |
| I10 | `silence` | Pause and silence | "That last moment mattered; stop for a beat" | Keep the previous shot's composition | No new movement | 1.5-3 s; in group D one beat to one bar | All |
| I11 | `question` (the old name `self-question` still works and equals the group A wording) | Self-question and rhetorical question | "I want to know the answer to this too" | Medium, empty shot or text card | `slow-push` / `static` | 0.5 s after each question; viewer challenge leaves 3-4 s to think | All |
| I12 | `metaphor` | Metaphor made concrete | "Ah, that is exactly the feeling" | Medium | `static` | 1 s after the action ends | A, B |
| I13 | `turn` | Turn | "So that's how it is" - understanding or the situation changes direction | One step away from the previous shot | Movement reverses or stops abruptly | 0.5-1.5 s breath before the turn | All |
| I14 | `quote` | Key line and landing | "I will remember this line" | Large type + large empty space | `static` / `reveal-pull` | 3-6 s | All |
| I15 | `cta` | Handoff, call to action and end card | "My turn; what do I do next" | Extreme wide, wide or end card | `reveal-pull` / `static` | Still frame >=3 s | All |
| I16 | `chapter` | Chapter card and breathing room | "That section is done; take a breath" | - | None | 1.5-2.5 s for the card in total | B, D |
| I17 | `ui-action` | UI action | "I clicked here and got that" | Interface fills the frame | `push` (push in following the cursor) | A state that must be understood >=2.5 s | C |
| I18 | `chart` | Chart and data growth | "Which way is the trend going, and compared to what" | Wide (whole chart visible), frontal | `static` | >=1.5 s after the drawing finishes | B |
| I19 | `reveal` | Product / capability reveal | "That's it" | Close-up or end card | Push in while building up, still after the burst | Long enough to read after it lands, >=2 s | D |
| I20 | `beat-hit` | Beat event | "Follow the rhythm, one per beat" | Follows the event | Moves the element layer only | One beat (0.5 s at 120 BPM) to one bar | D, C |
| I21 | `layers` | Layer traversal and structure build | "Layer inside layer; which layer are we in now" | Follows the layer progression | `zoom-through` / `reveal-pull` | Each layer >= time to read its label | B |
| I22 | `message` | Messages and commands | "Someone sent something / the system replied with something" | Medium to close-up (message stream readable) | `static` / small push | The key line >=2.5 s | C |

Mapping to `craft-playbook.md` 4.1: question -> I01, I11; contrast -> I04; cause and effect -> I05; listing -> I06; numbers -> I07; twist -> I10, I13; key line -> I14; closing -> I15; establishing the setting -> I01 or I16; character entrance -> I03; emotional reaction -> I10; dialogue -> I09, I22; memory or imagination -> I11; chapter transition -> I16. I17-I22 have no matching row in craft-playbook; this file is the reference for them.

## 3. The intents one by one

Every intent is written with the same structure: what the viewer should feel -> shot size, camera position, movement (defaults and reasons) -> layout -> duration and hold -> recommendations by form group -> common mistakes. In the recommendation tables, "Recipe card" means a card in `../recipes/`, and "HyperFrames block" means a block in the registry (prefer these for HyperFrames-native films; use recipe cards for canvas-engine films); "—" means this group rarely uses the intent, or nothing suitable exists yet. A vertical-screen block (1080x1920, such as `claude-exchange`, `notification-cascade`) placed into a landscape film needs a device frame or `yt-vertical-fill`.

### I01 Opening hook `hook`

**The viewer should feel**: a specific unease or curiosity - "This concerns me", "What comes next?". Groups B and C follow the attention curve, group D the energy curve, and each has a hook within the first 10% of the running time; group A follows the emotion curve, with at least one line of intensity >=3 (scale 0-5; stage 2.1) within the first 10%.

**Shot size, camera position, movement**: medium -> close-up, eye level; the opening gives only one protagonist (aesthetic rule Q5; the rule codes R1, Q5, C2 and so on in this file are in `../judgments/shotcraft-rules.md`). By form group:
- Group A (form: first-person monologue, Series 1 act one): a slow push across the whole line 1.00 -> 1.04 (closing in on the problem), and when the character is stopped short, a stronger push to 1.16.
- Group B (form: concept explainer): static, advance by elements appearing one by one; an unusual phenomenon or concrete scene raises the question, with no definition first. A data story starts from a number that makes people stop (`viktoroddy-402509` "just hit 1 million monthly visitors after 8 months after launch.").
- Group C: start from a button, from a line saying what you want to do, or from the first message.
- Group D: a question on screen (`howdevelop-733090` "What can one AI API become?"), a command to the viewer (`techhalla-498547` "STOP SCROLLING"), word-by-word cards landing on the beat (`twoclipping-000267` "Bar 1: the hook lands word by word on the beats."), a dot or a cursor on a black screen; the first 1.5 seconds must already look good, the first product image comes no later than about 2 seconds, and there is no 5-second logo opener (`daniel-haida-636937` "The first meaningful product moment should happen by ~2 seconds. No five-second logo intro.").

**Layout**: the hook text sits at the center or on a third line, with >=50% empty space around it; one question per screen. Group A narrative uses dialogue bubbles (a question is split into 2 bubbles by sense group); group B uses a case card + question line; group C uses the first screen of a real interface; group D uses large type or a single dot.

**Duration and hold**: group A 15-20 s (Series 1 act one is 20 s, form: first-person monologue); group B 5-8 s; group C 2-6 s (see the skeleton in the UI walkthrough and Story in the interface form cards); group D 0-2 s (`howdevelop-733090`: hook at 0-2 s in a 15-second film). After the question is spoken, hold 1.0-1.5 s; with narration, the text of the question is already on screen 0.2 s before the key word is spoken.

| Form group | Recipe card | HyperFrames block | Notes |
|---|---|---|---|
| A | `meeting-question-bubbles` / `sprite-entrance-nameplate` (to be built) | `hw-text-cloud`, `lottie-character-walk` | first-person-monologue, dialogue-sketch: a question drops in a meeting room (CS cold tone, heartbeat darkening; RD realistic version to be built); character-fable: the character is already doing something, use `lottie-character-walk`; WD uses `doodle-draw-on` (to be built) |
| B | `doc-card-stamp` / `fx-11-digit-roll` | `mk-progress-stat`, `flowchart` | Case-card opening (FI); a data story opens on one big number; a scale journey starts from something everyone recognizes (see I21) |
| C | `fx-08-typewriter` / candidate: `chat-thread` | `ai-chat-reveal`, `claude-exchange`, `app-showcase` | A question typed into an input box, or a button being clicked |
| D | `big-block-title` / `fx-02-spotlight` / candidate: `bounce-dot-open` | `carousel-text-circle-1`, `gooey-split`, `weight-wave` | The question as large type landing word by word on the beat (BB); lights out and one beam locks onto a protagonist (LK) |

**Common mistakes**: giving background first and asking the question later (the hook comes late); an opening dance where several elements move together; a question so long it needs two readings; giving the answer straight away so nothing is left in suspense; a 5-second logo opener.

### I02 Thesis `thesis`

**The viewer should feel**: "This film is about this one thing" - a statement they can repeat.

**Shot size, camera position, movement**: large type + large empty space (a close-up in layout terms), static or an extremely slow push <=2%.

**Layout**: title width takes 40-70% of the frame; FI uses a numbered title + breadcrumb, BB uses "number + oversized headline + thin secondary line + caption", CS uses large serif type [ZH: the Chinese version uses Songti serif; Chinese-only font choice]. No title in the subtitle area (y >= 900). On-screen text is 3-4 words or fewer per sentence, with no full stop (`daniel-haida-636937`, `twoclipping-000267` "No full stops in on-screen text.").

**Duration and hold**: 2.5-5 s; after it lands, hold still >=1 s (R1). When the title and the narration are the same sentence, that sentence gets no subtitle.

| Form group | Recipe card | HyperFrames block | Notes |
|---|---|---|---|
| A | The layout of `dawn-statement` (dark-ground version) / `strike-swap` | `hw-write-title` | Group A generally does not state a thesis on its own; the situation at the opening states it. If you do, use large serif type (CS); a "not A, but B" statement at most once in the whole film (RD) |
| B | `flat-chrome` (to be built) / `doc-card-stamp` | `mk-callout-highlight`, `hw-title` | Numbered title + breadcrumb + top progress bar (FI); handwritten title + wavy underline (WD, `hw-title`) |
| C | — | `mk-callout-highlight` | Group C generally does not state a thesis on its own; the first task is the thesis |
| D | `big-block-title` / `fx-05-scramble` | `weight-wave`, `split-flap-board`, `yt-prism-title` | The scramble-then-freeze effect on one word only (LK); in kinetic-manifesto every sentence changes the structure of the picture (see I14) |

**Common mistakes**: the title and the narration are not the same sentence (the viewer reads one and hears another); the title is taken over by another element as soon as it appears; an abstract slogan (aesthetic rule C2: write the concrete function and benefit).

### I03 Subject entrance `entrance`

**The viewer should feel**: they recognize the subject of this shot - a person, a product, a block of interface or a mechanism - where it is and what state it is in now.

**Shot size, camera position, movement**: wide -> medium. By form group:
- Group A: the person sits on a third line, with 55-65% of the space on the side they face; eyes at y ≈ 330-400; the bottom edge of the cutout is hidden outside the frame or behind a desk. Static or a breathing push; a realistic cutout fades in and rises 20-40 px over 0.6-0.8 s.
- Group B: the starting point of a mechanism or a table, frontal (Q6).
- Group C: the first screen inside a device frame or browser frame, with the interface filling 60-80% of the picture.
- Group D: the product or protagonist card stands alone, with one complete movement arc (spotlight -> push in -> hover -> settle); the opening subject action lasts >=3 s (R3, Q5).

**Layout**: group A realistic drama gets a name bar (only a role and a fictional company, never a real person's name); flat infographic uses a round-headed half-length figure + role badge; whiteboard doodle writes the role abbreviation on the chest; talking-head-plus uses a lower-third name bar. In groups C and D give only one subject; dim the rest or leave it out.

**Duration and hold**: 3-6 s for the whole shot; group A holds >=1.5 s before speaking; group D holds >=1.5 s after the subject's action ends.

| Form group | Recipe card | HyperFrames block | Notes |
|---|---|---|---|
| A | `sprite-entrance-nameplate` (to be built) / `fx-06-parallax` / candidate: `pip-talking-head` | `lt-clean-bar`, `lt-kicker-name`, `lottie-character-walk` | RD: blurred background, cutout fades in and rises, name bar; CS: characters mostly appear naturally inside the scene, use parallax + `K.personFront` placement; talking-head-plus uses a lower third, and when the talk reaches a graphic card the person moves to a picture-in-picture at bottom right (`stokebuilder-356793`, `pip-talking-head` candidate) |
| B | `doc-card-stamp` (the passage where three roles pop out one after another) | `exploded-stack` | The subject is a mechanism or a table |
| C | `fx-02-spotlight` / `fx-03-tilt` | `app-showcase`, `macos-tahoe-liquid-glass`, `vfx-iphone-device` | Device frame + magnified cursor; a spotlight names one control |
| D | `fx-02-spotlight` / `fx-03-tilt` | `product-turntable`, `orbit-card`, `glass-hero` | Lights out, one beam locks onto the protagonist, then `fx-15-lift` floats the protagonist card up (LK) |

**Common mistakes**: the person centered, facing the camera, with no look space; the cutout's bottom edge showing (legs cut off at the knees by the frame); no pause before speaking; a cutout enlarged beyond 1.2x its native size and going blurry; a realistic cutout on an anime-style background (a taboo in L1 `realistic-drama.md`); other things still moving around while the product makes its entrance.

### I04 Contrast `contrast`

**The viewer should feel**: they see at a glance where the two sides differ, and which side is the "right" one.

**Shot size, camera position, movement**: wide, frontal (Q6). Split screen left and right, or two states in one frame, with old / problem on the left and new / solution on the right. Static; or pan from A to B (to link them). For before and after, both states use the same composition and the same camera position, and only one thing changes.

**Layout**: both sides the same size, with the accent color used only on the one item being compared; "not A, but B" crosses out A with a strikethrough.

**Duration and hold**: show A first and hold long enough to read before B comes in; >=2 s after both sides are on screen. In before and after, the "after" section slows down (`daniel-haida-636937` "This scene should feel calmer than the previous scene. The rhythm briefly slows.").

| Form group | Recipe card | HyperFrames block | Notes |
|---|---|---|---|
| A | `strike-swap` / transition `relight` | — | first-person-monologue: "handed in or not" struck out and "understood or not" lit up (CS), at most once in the whole film; two outcomes in the same scene use `relight` (RD, dialogue-sketch) |
| B | `checklist-verdicts` / candidate: `split-compare`, `dual-meter-gap` / `strike-swap` (alternative) | `mk-placeholder-grid` | before-after split screen or slider reveal (`split-compare` candidate); what should be done vs what was actually done, using verdict words; full vs empty bar uses `dual-meter-gap`; `strike-swap` can be borrowed to correct a misunderstanding |
| C | candidate: `split-compare` | `code-diff`, `code-morph` | The same interface with two results side by side (ref2 "Agent alone" / "With a Skill"); use a diff for code changes |
| D | `fx-15-lift` / `fx-01-edge-glow` | `code-slice-hero`, `wireframe-portal-title` | The winning card floats up and the rest dim (BB); light runs two laps around the winning card (LK); the previous title flips into the next |

**Common mistakes**: the two sides not the same size (read as primary and secondary); both sides appearing at once (the viewer does not know which to look at first); too many differing items; two accent colors; the "before" drawn as a straw man (a bad smell listed in the before-after form card).

### I05 Cause chain and process `causal`

**The viewer should feel**: order and direction - "first this, so that".

**Shot size, camera position, movement**: medium; cause on the left, effect on the right, with arrows or connectors running left to right. Static; or pan along the connector (to link). Arrows grow over 0.4-0.6 s, eIOC.

**Layout**: a process uses chips + arrows, <=5 links per screen; a break gets a red cross.

**Duration and hold**: each link appears in the unit where it is talked about (with narration, on the line that mentions it); hold 0.5 s after an arrow lands; hold 1 s after the whole chain is complete.

| Form group | Recipe card | HyperFrames block | Notes |
|---|---|---|---|
| A | `dot-pass-through` | — | The answer comes in from the left, passes through the person and leaves on the right (first-person-monologue, character-fable); RD realistic films tell cause and effect mostly by shot order |
| B | `week-repeat-loop` / `root-cause-grid` | `flowchart`, `hw-pipeline` | Two rows of the same process chain (FI); decision tree (`flowchart`); hand-drawn boxes + curved connectors (WD, `hw-pipeline`) |
| C | `fx-04-scroll-story` | `flowchart` | The layout stays still and each step replaces the content; for the result an operation produces see I17 |
| D | candidate: `card-assemble` / candidate: `flywheel-list` | — | Modules fly in and snap together, large-type list circling (`sample-agent-30s`, form: launch reveal); the forms `fx-04-scroll-story` applies to do not include group D |

**Common mistakes**: arrow direction opposite to reading direction; more than 5 links on one screen; a break point not marked (where it breaks is the information).

### I06 List of N points `list`

**The viewer should feel**: how many in total and which one we are on.

**Shot size, camera position, movement**: wide, the whole list in the frame; a grid or a column, in reading order. Static.

**Layout**: elements of one group enter staggered, faster and faster, with a 0.5 s hold once the board is full (R2); light up the item being discussed and drop the rest to 35-50%. In a list countdown the most important item goes last; a fast-scrolling long list can first create "a lot", then slow down and land on one item (`jake11moran-414633` "Go fast, it's not meant to be read, then land slowly on "managing your desktop"").

**Duration and hold**: each item stays lit until the end of its unit; 0.5 s after the board is full; do not cut the moment the last item finishes.

| Form group | Recipe card | HyperFrames block | Notes |
|---|---|---|---|
| A | `glass-writing` | — | First-person-monologue only: three follow-up questions written on glass one after another (CS); other group A forms rarely list |
| B | `checklist-verdicts` / `root-cause-grid` / `fx-12-scroll-reveal` | `mk-specs-list` | Checklist items pop out one by one, a verdict word added at the end of each (FI, BB); four root causes in 2x2; a long list scrolling in; WD uses colored numbered circles with `doodle-draw-on` (to be built) |
| C | `fx-12-scroll-reveal` | `notification-cascade` | Notifications dropping in and piling up one by one |
| D | `big-block-title` / `fx-14-stagger` | `cuboid-carousel`, `carousel-circle-1` | One numbered large-type block per section, 6 beats per section (`sample-agent-30s`, form: launch reveal); a card wall entering staggered |

**Common mistakes**: all items appearing together; more than 6 items on one screen; items already covered not dimmed; cutting away the moment the last item is out; every item the same length with the same animation, and no reason for the order of the items (see the list-countdown form card).

### I07 Number reveal `number`

**The viewer should feel**: the weight of a number, and that it can be trusted.

**Shot size, camera position, movement**: close-up: the number takes 25-40% of the frame height (>=220 px). Static, or a small push 1.00 -> 1.04 centered on the number.

**Layout**: the basis note sits right beside the number, >=32 px ("a number carries its basis"); one number per screen; every number is followed by a line saying "what this means".

**Duration and hold**: roll from 0 to the target in 0.8-1.5 s with a decelerating ease; >=1.5 s after it lands.

| Form group | Recipe card | HyperFrames block | Notes |
|---|---|---|---|
| A | `fx-11-digit-roll` | — | Serif type on a dark ground (CS); over a blurred background add a backing plate (RD); no numbers stuffed into the group A sublimation section (taboo in L1 `cinematic-story.md`) |
| B | `fx-11-digit-roll` / candidate: `dot-matrix-ratio` | `mk-progress-stat` | Main use in data-story; ratios as a dot matrix (`K.ui.dotMatrix`); for trends and comparisons see I18 |
| C | `fx-11-digit-roll` | — | When a number on the interface changes with the operation, the number is part of the interface and gets no separate close-up |
| D | `fx-11-digit-roll` + `fx-10-shimmer` / candidate: `threshold-gate` | `split-flap-board`, `apple-money-count` | One sweep of light after it lands (LK); flip-card landing; threshold pass/fail verdict (BB) |

**Common mistakes**: no basis stated (Final Reviewer hard veto H2); cutting before the number has finished rolling; the contract `must_show` says `1280` but the frame shows `1,280` (`K.fx.digitRoll` adds thousands separators by default); the landing impact sound covering the narration line about the number; inventing numbers or presenting an estimate as a measurement (`astrothewizard-618782` "be honest about uncertainty in the estimates").

### I08 Time and progress `timeline`

**The viewer should feel**: time is passing, or where we have got to.

**Shot size, camera position, movement**: wide; a horizontal time axis (W1-W4), a calendar or a progress bar, with the current cell lit. Static; or pan along the time axis.

**Layout**: <=6 cells; a progress bar grows at constant speed (one of the few cases where constant speed is allowed). In the timeline form, years slam in as large type and the nodes get denser and denser (`rpa-dake-593915`, quoted from Japanese: "In history films, momentum is decided not by the amount of information but by the beat that slams each scene in.").

**Duration and hold**: each cell stays lit until the end of its unit; show a jump in time with a dissolve or a change of light on the same composition, not a hard cut; hold important nodes longer instead of giving every node equal weight.

| Form group | Recipe card | HyperFrames block | Notes |
|---|---|---|---|
| A | Transition `relight` / `dot-pass-through` (the "next week" calendar page flip) | — | The same place under a different light shows time passing (RD); no dedicated card yet |
| B | `week-repeat-loop` / `flat-chrome` (to be built) / candidate: `year-slam` | `split-flap-board`, `bar-chart-race` | Two rows of process chains aligned top and bottom (FI); film-long progress with a top progress bar; timeline-chronicle years slamming in; a ranking advancing along a time series |
| C | `fx-10-shimmer` | — | A skeleton screen going "loading -> ready" |
| D | — | `split-flap-board` | A "roadmap" in a launch film: dates landing as flip cards |

**Common mistakes**: using a hard cut to show time passing (read as the same moment); too many cells on the axis; a progress bar with bounce; every node the same length, like reading out a chronology.

### I09 Division of labor and roles `roles`

**The viewer should feel**: who is responsible for what, matched one to one.

**Shot size, camera position, movement**: wide to medium; 2-4 role cards side by side, frontal. Static; whoever is being discussed floats up (`fx-15-lift`) and the rest dim.

**Layout**: each card has one role + one action ("Manager = Owner" must come with what it does); AI uses a dark chip block (`K.ui.aiTile`).

**Duration and hold**: each card lasts at least to the end of its unit; hold 1 s once all are on screen.

| Form group | Recipe card | HyperFrames block | Notes |
|---|---|---|---|
| A | `ai-companion-dialogue` / `sprite-entrance-nameplate` (to be built) | `lt-clean-bar` | A person and an AI on either side joined by one line (CS); two people placed in the frame + name bars (RD) |
| B | `root-cause-grid` (turned into role cards) + `fx-15-lift` | `mk-specs-list` | WD figures wear the role abbreviation on the chest, using `doodle-draw-on` (to be built) |
| C | `fx-15-lift` | `thread-message-stack` | Several Agents or several people each posting in one message stream |
| D | `fx-02-spotlight` + `fx-15-lift` / `fx-09-marquee` | `carousel-circle-1` | Name one role and then float it up (LK); the list of names as a background marquee (BB) |

**Common mistakes**: a role with a name but no action; the AI drawn as the villain (content red line: the problem lands on people's processes and habits); a role card carrying a real person's name.

### I10 Pause and silence `silence`

**The viewer should feel**: what just happened matters; time is stretched.

**Shot size, camera position, movement**: keep the previous shot's composition, with no new elements and no new movement; to emphasize, finish the movement before the pause and hold still during it. By form group:
- Group A (form: first-person monologue, Series 1 act one): medium -> close-up, an emphasis push 1.00 -> 1.06-1.12 toward the person who cannot speak; darken the picture by 20-40% and deepen the vignette; hold still once the push arrives; our side's words are reduced to an ellipsis.
- Groups B, C: stop on the conclusion of the previous screen or the result of the previous step, with the cursor still; take the groove out of the music instead of a full stop.
- Group D: leave one stillness in the whole film, at the place of greatest change (`gdgtify-929495` "Allow at least one 400ms moment of absolute stillness."); after a beat of quiet, slam in.

**Layout**: add no new elements.

**Duration and hold**: leave a 0.5-1.5 s breath before the turn; the silence itself is 1.5-3 s; in group D one beat to one bar. Full music stops are 0-2 per film, each with a reason, written into `music_cuts` in `film.json`; keep a heartbeat or ambient sound during a full stop.

| Form group | Recipe card | HyperFrames block | Notes |
|---|---|---|---|
| A | `meeting-question-bubbles` (the heartbeat-darkening part) | `cinemagraph` | Realistic version to be built (RD); freeze the whole frame and leave only one thing moving |
| B | — | — | Stay on the previous screen; take out the groove instead of a full stop |
| C | — | — | Stay on the result state |
| D | The beat before `slam-title-period` (silent freeze) | `beat-freeze-cut` | Speed ramp + freeze-frame hit + hard cut |

**Common mistakes**: new elements still appearing during the silence; the music only gets quieter without stopping; darkening all the way to black (a blank frame); using quick cuts; adding a full stop in groups B, C just to "have emotion".

### I11 Self-question and rhetorical question `question`

**The viewer should feel**: I want to know the answer to this question too.

**Three ways of asking, by form group**:
- Group A: an inner self-question - from one person's embarrassment to the whole room asking itself (form: first-person monologue, Series 1 act three). Used only in first-person-monologue; character-fable does not go inside a character's mind.
- Group B: a sub-question thrown to the viewer - one question at the start of each section, and the section answers it (the question of root-cause-grid shrinks to the top left as a title).
- Group C: a question typed into an input box, with the answer coming out in the interface.
- Group D (viewer-challenge): the screen asks the viewer directly, pauses a few seconds for them to think, then reveals the answer and the reason (the viewer-challenge form card: each question = question 4 s + countdown 4 s + reveal 4 s + reason 6 s).

**Shot size, camera position, movement**: group A medium or an empty shot (a window, a night view), the person shown from behind or as a faint reflection, a constant-speed slow push across the whole act 1.00 -> 1.06; groups B, D static text cards; group C a static interface with the cursor in the input box.

**Layout**: in group A the question is written inside the scene (on glass, on paper) and not pasted over the picture, at most three questions at a time; in group B the question is the title and the answers come out one by one below; in group D the question takes the center of the frame, with a small clear countdown. A question already written on the picture gets no subtitle.

**Duration and hold**: each question lasts at least to the end of its unit + 0.5 s; leave a breath between questions; a viewer challenge pauses 3-4 s, because shorter leaves no time to think (a bad smell in the viewer-challenge card).

| Form group | Recipe card | HyperFrames block | Notes |
|---|---|---|---|
| A | `glass-writing` | `hw-text-cloud` | First-person-monologue only (CS; the RD realistic window-scene version still needs real testing); WD handwrites the question in a thought cloud |
| B | `root-cause-grid` | `mk-callout-highlight` | The question as the title; emphasizing the question word by word can sync with the narration |
| C | `fx-08-typewriter` | `ai-chat-reveal`, `claude-exchange` | The question typed into the input box letter by letter |
| D | candidate: `question-countdown` / `fx-08-typewriter` | `split-flap-board` | Question + countdown + reveal; the answer lands as a flip card |

**Common mistakes**: the self-question text made into a large title (it turns into a sermon); three or more questions on one screen; subtitle and on-screen text repeating each other; challenge questions that are too easy, or no reason given after the reveal.

### I12 Metaphor made concrete `metaphor`

**The viewer should feel**: "Ah, that is exactly the feeling" - something abstract becomes something visible.

**Shot size, camera position, movement**: medium; one object + one subject. The object moves; the subject and the camera do not.

**Layout**: use one running element to string the shots together, and its meaning must not change from start to end. How each form does it: an orange light dot = the answer (Series 1, form: first-person monologue); a gold dot = the golden test set (`sample-agent-30s`, form: launch reveal); a player bar kept throughout the middle section connects the shots that change (`brainextends-606193` "This recurring player connects the changing shots"); let the keywords carry structural roles, WAIT is a crossbeam and VOICE is a pillar (`gdgtify-929495`, form: manifesto / kinetic type); an aperture at the opening is used again at the end (`twoclipping-496100`).

**Duration and hold**: the metaphor action plays out completely for >=3 s (R3); hold 1 s after it ends.

| Form group | Recipe card | HyperFrames block | Notes |
|---|---|---|---|
| A | `screen-to-dot` / `dot-pass-through` / `network-growth` | `lottie-character-walk` | CS light dot; RD overlays a light dot on a realistic picture (still to be tested); character-fable hides the lesson in the character's situation |
| B | `doodle-draw-on` (to be built) / `dot-pass-through` (borrowed) | — | Objects such as a fence, a broken bridge, a spotlight (WD); FI may borrow the flat version of the light dot, but it is not the first choice |
| C | — | — | Group C rarely uses metaphor; the interface itself is the picture |
| D | candidate: `bounce-dot-open` | `gooey-split` | A dot splits, rotates and merges back, as the running element (BB) |

**Common mistakes**: the metaphor can only be understood with narration explaining it (the wrong object was chosen); two metaphors in one shot; the same object meaning something different before and after; no common element between segments, just a string of showing off (a bad smell in the beat-montage form card).

### I13 Turn `turn`

**The viewer should feel**: "So that's how it is" - the viewer's understanding, or the situation in the film, changes direction.

**By form group**:
- Group A: the emotional direction flips from - to + ("it clicked"); the protagonist's own choice or discovery.
- Group B: a misunderstanding is corrected, or the answer to the opening question is revealed.
- Group C: stuck (an error, being questioned) -> resolved (after the "stuck" section of the UI-walkthrough and Story-in-the-interface skeletons).
- Group D: the drop in the music, the unveiling (the product reveal itself is I19).

**Shot size, camera position, movement**: jump at least one step from the previous shot (scale difference >=1.5x); at least two of light/dark, color and space flip; the movement direction reverses, or goes from moving to completely still. Before the turn, elements first leave or dim (anticipation).

**Layout**: group A transitions often use `light-iris`, `relight`; groups B, C change the same picture in place (`grow-from`: the next picture grows out of the previous one, `transitions.md` 4.10); group D cuts on the beat (`beat-cut`), with a hard cut landing on the drop. A change in the music (key change, strings coming in, groove taken out, a full stop in group A) = the main sync point.

**Duration and hold**: leave a 0.5-1.5 s breath before the turn; the first picture after the turn holds >=1.5 s.

| Form group | Recipe card | HyperFrames block | Notes |
|---|---|---|---|
| A | `lamp-iris` / `dot-settles-in-chest` / `strike-swap` | `organic-light-leak-overlay` | A desk lamp comes on (CS; turning on a light in an RD realistic scene still to be tested); transition `relight`; `strike-swap` at most once in the whole film |
| B | candidate: `split-compare` / `strike-swap` (borrowed) | `flowchart` | A decision tree with typed corrections; a misunderstanding can be corrected by borrowing the strike-out of the old word; WD uses `doodle-draw-on` (to be built): cross out "TBD" and write the name |
| C | candidate: `ui-state-morph` | `code-diff`, `ai-answer-rank` | Error -> fix; after a re-sort the target item drops into its place |
| D | `fx-05-scramble` + one `white-flash` / candidate: `threshold-gate` | `wireframe-portal-title`, `code-slice-hero` | The reveal word; fails the threshold -> passes it (BB); the title flips into the second line |

**Common mistakes**: the turn exists only in the narration and nothing in the picture flips; no change in the music at the turn; in group A the low point is not low enough and the change comes too early; in group B giving the answer before the problem has been made clear.

### I14 Key line and landing `quote`

**The viewer should feel**: "I will remember this line".

**Shot size, camera position, movement**: large type + large empty space, centered and symmetrical; the type width takes 40-70% of the frame and the empty space is >=60% of the area. Static, or an extremely slow push <=2%; the group A sublimation section can pull back to reveal (from one person to many).

**Layout**: use the world's title typeface (CS: serif); one accent color on the keyword; with narration the lines appear sentence by sentence following the TTS split, each fading from soft to sharp over 0.6-0.9 s, with no subtitle. The landing in group B is the answer to the opening question + the one-line core; the landing in group C is a deliverable plus one sentence; the last line of kinetic-manifesto stands on a structure built by the earlier words (`gdgtify-929495` "The final declaration must stand on something the earlier words physically constructed."), and no extra slogan is added at the end (`techhalla-498547`).

**Duration and hold**: 3-6 s; after the heaviest line in the film lands, hold 2-4 s.

| Form group | Recipe card | HyperFrames block | Notes |
|---|---|---|---|
| A | `dawn-statement` / `constellation-pullback` | `hw-write-title` | The key line fades from soft to sharp in a daybreak picture (CS, RD); WD handwrites the key line |
| B | — | `mk-callout-highlight` | FI uses the `K.ui.quote` white card; no dedicated card yet |
| C | — | `notes-reveal` | Land on a deliverable (a file, a PR) and then give one sentence |
| D | `slam-title-period` / `big-block-title` / candidate: `word-architecture` | `weight-wave`, `extruded-logo`, `glass-shard-title` | The title slams in after a beat of quiet (BB); type assembled into a structure (kinetic-manifesto) |

**Common mistakes**: a subtitle shown at the same time as the key line; giving way in under 3 seconds (the Series 1 line "Slow is fast" held alone for only about 1.2 s, form: first-person monologue; `craft-playbook.md` 4.3 already records it as a deviation; `hold_after_s` only checks whether the text is still there, and text that moves up to make way still counts as "there", so this check cannot catch it and the film review has to); two key lines on one screen; numbers stuffed into a key line; the contract `must_show` holding the whole sentence - when a key line is colored in segments with `K.runs`, the frame log has one entry per segment, so write it by segment.

### I15 Handoff, call to action and end card `cta`

**The viewer should feel**: "My turn", "I know what to do next", or that they remember the name and where to find it.

**Shot size, camera position, movement**: extreme wide or wide; return to the opening composition or object (a table with "TBD" at the start gets the name written in at the end). A pull-back reveal 1.6-1.8 -> 1.0 over 2-4 s; elements settle into place and hold still. Group D end card: name + one line + where to go, static.

**Layout**: the last line is the one line of the whole film that must not be small (Q11); write the call to action as one thing the viewer can do.

**Duration and hold**: still frame >=3 s (so the presenter can pick up on stage), then fade to black over 1.5-2.5 s (`dip-to-dark`); a group D end card holds long enough to read (`howdevelop-733090` "Hold the final frame long enough to read it.").

| Form group | Recipe card | HyperFrames block | Notes |
|---|---|---|---|
| A | `final-two-dots-card` / `constellation-pullback` / `meeting-question-bubbles` (the same meeting room a second time) | — | Two light dots side by side (CS); the same meeting room switched to warm light by `relight` (RD, dialogue-sketch) |
| B | — | `mk-callout-highlight` | FI navy-ground question line (`sceneEnd` of `series1-verify-60s`, form: concept explainer), no dedicated card yet, the layout is close to `big-block-title`; WD writes the name on the same table, using `doodle-draw-on` (to be built) |
| C | `fx-07-magnet` | `share-sheet-carousel` | The main button is pulled over and pressed; stop on the moment of acceptance |
| D | `slam-title-period` / `fx-07-magnet` | `logo-outro`, `extruded-logo` | End card: name + one line + where to go |

**Common mistakes**: no still frame at the end and it goes straight to black; a call to action that is too vague ("Let's all do our best"); the composition returning to the opening is misaligned (position off by >2%); the last line of text is the smallest.

### I16 Chapter card and breathing room `chapter`

**The viewer should feel**: the previous section has ended, take a breath, the next one is about to begin.

**Shot size, camera position, movement**: a chapter card has no shot size; it does not move. An empty-shot breathing room can drift slowly with parallax. In beat-montage, low-energy sections get a quiet picture to "catch a breath" (`pound75423-464968`).

**Layout**: FI orange-red number + black title; WD colored numbered circle + handwritten title; BB, LK oversized number. Group C uses a small task-name label instead of a chapter card.

**Duration and hold**: 1.5-2.5 s for the chapter card in total. A 3-minute film has <=4 cards.

| Form group | Recipe card | HyperFrames block | Notes |
|---|---|---|---|
| A | Transition `lamp-iris` / `dip-to-dark` | `transitions-dissolve` | Group A uses no chapter cards; act changes use a transition as the breath |
| B | `flat-chrome` (to be built) / `big-block-title` | `hw-title` | Numbered title + changing breadcrumb (FI); handwritten title (WD) |
| C | — | `lt-kicker-name` | The task name made into a small label |
| D | `big-block-title` / `fx-06-parallax` | `canopy-part-title`, `yt-prism-title` | Parallax for an empty-shot breath (LK) |

**Common mistakes**: a chapter card longer than 3 s; a chapter card for every section; the chapter card's typeface and color not belonging to the same set as the body.

### I17 UI action `ui-action`

**The viewer should feel**: "I clicked here and got that" - the result of every step is clear.

**Shot size, camera position, movement**: the interface fills the frame; the camera pushes in so that every state fills the frame. Push in following the cursor, at half the speed your instinct suggests (`jake11moran-414633` "aim for half the speed you'd default to"), with pushes and pulls of 1.5-3 s. One shape is never cut, and it morphs between states (`twoclipping-402193` "One shape, never cut: every state is the same element morphing its size, radius and color while its content swaps with a short blur."). No handheld shake (Q3). Transitions between states use `grow-from` (`transitions.md` 4.10); looping types cut on the beat (`beat-cut`).

**Layout**: a real interface and real data (`verbove-268381` "Real UI. Real data. No placeholders."); to reproduce an existing page, use a screenshot (Q1), and a hand-built interface must be publication quality (Q10); an enlarged cursor drives every change (`twoclipping-402193` "A cursor drives every change with real clicks and drags."); content comes in after the container starts morphing and leaves before the next morph, and text does not overlap (`verbove-268381`); text to be read on the interface must be >= `text_min_px` in `spec/film.json`.

**Duration and hold**: every function that has to be understood stays at least 2.5 s (`bilimfili1-459762` "each feature stays on screen for at least 2.5 seconds."); a looping type that only needs to "look smooth" can use one state per beat (`twoclipping-402193`: 120 BPM, 7 bars, about 14 s, 12 states). An interactive demo runs at the speed of a real person operating it, so the viewer could follow along and do it (R3).

| Form group | Recipe card | HyperFrames block | Notes |
|---|---|---|---|
| A | — | — | When a talking-head-plus film needs to demonstrate an operation, cut to a full-screen graphic card and do it the group C way |
| B | — | — | When group B needs to demonstrate an operation, borrow the group C approach |
| C | candidate: `ui-state-morph` / candidate: `cursor-drive` / `fx-07-magnet` | `flowchart`, `macos-tahoe-liquid-glass`, `vfx-iphone-device`, `ui-3d-reveal` | One shape never cut; enlarged cursor clicking and dragging; the main button pulled over and pressed; `flowchart` with cursor interaction |
| D | `fx-03-tilt` / `fx-07-magnet` | `ui-3d-reveal`, `app-showcase` | A function demo in a launch film: the transition itself demonstrates a function (`howdevelop-733090`) |

**Common mistakes**: a screen-recording feel, with a static camera and a wandering cursor; a fake interface and fake data; states cut too fast to read (under 2.5 s); showing only what was pressed and not what came out; text on the interface too small (a bad smell in the UI-walkthrough form card).

### I18 Chart and data growth `chart`

**The viewer should feel**: which way the trend is going, compared to what, and by how much.

**Shot size, camera position, movement**: wide, the whole chart in the frame, frontal (Q6). Static; the single most important point in the film may get a small push 1.00 -> 1.04 centered on that point.

**Layout**: one chart and one conclusion per screen; the chart draws itself (a line drawn along time, bars growing), not a schematic picture; readouts and the legend follow the leading edge of the line; basis marker >=32 px, with the basis written on the picture and not only in the narration (a bad smell in the data-story form card). The kit has `K.ui.lineChart` and `K.ui.dotMatrix`, but no recipe card uses them yet.

**Duration and hold**: drawing the line takes 1.5-3 s with a decelerating ease; >=1.5 s after the drawing finishes; the more complex the chart, the longer it holds, and cutting away before the viewer has understood is a common fault.

| Form group | Recipe card | HyperFrames block | Notes |
|---|---|---|---|
| A | — | — | Group A rarely shows charts |
| B | candidate: `chart-draw-on` / candidate: `dot-matrix-ratio` / `fx-11-digit-roll` | `mk-line-graph`, `data-chart`, `bar-chart-race`, `world-map` | Main use in data-story: one or two lines drawn out; bars + line; a time-series ranking with overtakes; a map revealed region by region |
| C | — | `data-chart` | A dashboard inside the interface, with the hold rules of I17 |
| D | — | `mk-progress-stat`, `bar-chart-race` | A single number in a launch film (see I07); rank changes have rhythm and can be cut to the beat |

**Common mistakes**: several numbers on one screen; a number with no basis, or a basis written in the narration but not on the picture; a chart that is too complex; a number roll that is too fast so the final value does not hold; inventing numbers or presenting an estimate as a measurement (see the data-story form card).

### I19 Product / capability reveal `reveal`

**The viewer should feel**: "That's it" - the name, one capability, what it looks like.

**Shot size, camera position, movement**: a reveal has four steps: anticipation -> build-up -> burst -> hold after it lands (build-up of about 1 second in `op7418-814408`: "the more the subject shakes the harder it gets, light leaks through the cracks, particles around it get pulled toward the center, the sound's pitch keeps rising; at the last moment it is crushed flat."). Push in during the build-up and hold still after the burst; at the reveal the other elements retreat or fade out.

**Layout**: align the unveiling with the drop in the music (`twoclipping-000267` "The drop: a circle opens out of the button into a dark scene."); the end card holds only the name + one line + where to go.

**Duration and hold**: build-up about 1 s; burst 0.2-0.4 s; after it lands hold long enough to read, >=2 s (`daniel-haida-636937` "The final frame must have enough stillness to register."). Full-frame impacts count toward the limit of <=3 per film (R4).

| Form group | Recipe card | HyperFrames block | Notes |
|---|---|---|---|
| A | — | — | — |
| B | — | — | For the "answer revealed" in group B see I13 |
| C | `fx-10-shimmer` | `ui-3d-reveal` | Loading -> ready; an interface element revealed in 3D perspective |
| D | `slam-title-period` / candidate: `reveal-four-step` | `logo-outro`, `extruded-logo`, `glass-hero`, `glass-shard-title`, `wireframe-portal-title`, `product-turntable` | Slam in after a beat of quiet, light burst (BB, `sample-agent-30s`, form: launch reveal); four-step reveal (LK) |

**Common mistakes**: a 5-second logo opener; a different effect for every function, 20 kinds of motion in one film; coming out with no build-up; an end card that does not hold; overclaiming - calling a candidate version a final release (`howdevelop-733090` "Do not call it a stable v1 release.").

### I20 Beat event `beat-hit`

**The viewer should feel**: following the music, one event per beat, easy to follow without reading.

**Shot size, camera position, movement**: follows the event; beat-synced hits move only the element layer; impacts that act on the whole picture or the camera layer number <=3 per film, with >=16 beats between adjacent ones (R4). The first beat of a bar is the strongest.

**Layout**: change the picture on every beat or every bar, and do not use the same shot on two adjacent beats (`pound75423-464968`, quoted from Japanese: "Switch the cut on every beat." "Do not use the same pose on two adjacent beats."); for the first 16 beats something happens on every beat, after that every other beat is fine (`techhalla-498547` "Something must land on every beat for the first 16 beats; after that, every other beat is ok."); with lyrics, vary the size of the text (`anjmaxx-459455`).

**Duration and hold**: one beat to one bar (120 BPM: 0.5-2 s); low-energy sections get a quiet picture to catch a breath (`pound75423-464968`). Events hang on the beat anchor `at_beat` (M2; until then compute by hand and write it into `docs/1.7-timing.md`). For the cutting method see `transitions.md` 4.11 `beat-cut`.

| Form group | Recipe card | HyperFrames block | Notes |
|---|---|---|---|
| A | — | — | — |
| B | — | — | Group B times by narration line or reading time, and does not cut on the beat |
| C | `fx-14-stagger` | `notification-cascade`, `message-thread-reveal` | A looping UI walkthrough with one state per beat; the message stream scrolling up on the beat |
| D | candidate: `beat-cut-grid` / `big-block-title` | `beat-freeze-cut`, `editorial-flash-overlay`, `freeze-frame-dressing`, `waveform` | One cut per beat; freeze-frame hit; flash cut; numbered large-type blocks, 6 beats per section (BB) |

**Common mistakes**: a white flash and screen shake on every beat (R4); the whole picture pumping with the drum; no common theme between segments; a pure montage longer than 60 s (beat-montage form card: of the 8 entries that state a duration, 7 are within 30 s).

### I21 Layer traversal and structure build `layers`

**The viewer should feel**: layer inside layer, which layer we are in now, how far we are from the start.

**Shot size, camera position, movement**:
- Scale journey (scale-journey): the camera starts from something familiar and advances continuously (or pulls back) at constant speed - each segment's duration is proportional to log(zoom factor) (`koldo2k-778767` "Constant speed: exponential zoom to a fixed point, each segment's duration proportional to log(zoom)."); the "door" of each layer holds the next layer (same entry, "Each portal's glass holds the next world"); no hard cuts, change layers by passing through an object. Use the movement `zoom-through` (`camera-moves.md` 3.12), and `reveal-pull` to pull back to the start.
- Structure build (an architecture diagram in concept-explainer): layer plates appear or explode apart one by one, one label per layer, frontal or isometric.

**Layout**: one layer label per layer, few words; at the end return to the start, or shrink the start into a dot (`dale-vaz-879074` "Finally the camera zooms out to make the desktop look like a point in space.").

**Duration and hold**: 4-5 layers in a 30-second film, 6-8 layers in a 60-second film; in a 2-3 minute film each layer holds 10-15 s for one point (see the scale-journey form card); each label holds until it can be read.

| Form group | Recipe card | HyperFrames block | Notes |
|---|---|---|---|
| A | `constellation-pullback` | — | Pulling back from one desk to a screen full of desks (CS, form: first-person monologue) |
| B | candidate: `zoom-through-layers` / candidate: `card-assemble` | `exploded-stack`, `camera-dolly-zoom`, `gallery-tunnel`, `flowchart-vertical` | Advancing through the layers one by one; isometric layer plates exploding apart and coming back together; `camera-dolly-zoom` needs real depth (at least two translateZ layers) |
| C | — | — | — |
| D | — | `gallery-tunnel`, `spiral-galaxy` | A scale shot to open a launch event |

**Common mistakes**: no relation between layers, just showing off all the way; advancing speed sometimes fast and sometimes slow; layer labels so long they pass before they can be read; drilling all the way down and not coming back, so the viewer forgets the start (a bad smell in the scale-journey form card).

### I22 Messages and commands `message`

**The viewer should feel**: someone sent something, the system replied with something - and they can read the key line.

**Shot size, camera position, movement**: medium to close-up, with the message stream readable; the camera pushes and pulls continuously over one desktop, with no hard cuts (`jake11moran-414633` "one continuous camera over one Mac desktop, no hard cuts").

**Layout**: one message or one command is one unit; typing is faster than real; long output scrolls past quickly and stops only on the key line (see the Story-in-the-interface form card); commands and output must be real, since fake output is obvious to anyone who knows the field; text height >= `text_min_px`.

**Duration and hold**: the key line holds >=2.5 s; every message that lands hits a sound (`apoorvjain25-309680` "every DM reply that lands on screen hits a blip in the music at the same frame").

| Form group | Recipe card | HyperFrames block | Notes |
|---|---|---|---|
| A | `ai-companion-dialogue` | `thread-message-stack` | Follow-up bubbles and a source card; the dialogue of dialogue-sketch can be presented as messages |
| B | — | — | — |
| C | candidate: `chat-thread` / candidate: `terminal-session` / `fx-08-typewriter` | `claude-exchange`, `chatgpt-exchange`, `message-thread-reveal`, `thread-message-stack`, `code-snippet-apple-terminal-pro`, `code-typing`, `slack-notification-ad` | Chat back and forth; terminal commands and output; vertical-screen blocks go in a device frame |
| D | — | `macos-notification`, `notification-cascade` | A single notification as hook or evidence in a launch film |

**Common mistakes**: too much text on screen to read; typing at real speed, which drags; only the messages jump and nothing else in the picture changes (a bad smell in the Story-in-the-interface form card); real customer names or personal names appearing in messages (J-12).

## 4. Summary table: intent x form group -> recipe card / HyperFrames block

Each cell reads "recipe card / alternative ／ HyperFrames block": the entries before the "／" are the first choice and the alternative (recipe cards), and what follows "／" is the HyperFrames block. (TBB) = to be built; "candidate:" = no card written yet; "transition" means only a transition is used, with no dedicated card; "—" = this group rarely uses the intent, or nothing suitable exists yet.

| Intent | A follows the person | B follows the content | C follows the interface | D follows the rhythm |
|---|---|---|---|---|
| I01 Opening hook | meeting-question-bubbles / sprite-entrance-nameplate (TBB) ／ hw-text-cloud, lottie-character-walk | doc-card-stamp / fx-11-digit-roll ／ mk-progress-stat | fx-08-typewriter / candidate: chat-thread ／ ai-chat-reveal, app-showcase | big-block-title / fx-02-spotlight ／ carousel-text-circle-1, gooey-split |
| I02 Thesis | dawn-statement (dark-ground layout) / strike-swap ／ hw-write-title | flat-chrome (TBB) / doc-card-stamp ／ mk-callout-highlight, hw-title | — ／ mk-callout-highlight | big-block-title / fx-05-scramble ／ weight-wave, split-flap-board |
| I03 Subject entrance | sprite-entrance-nameplate (TBB) / fx-06-parallax / candidate: pip-talking-head ／ lt-clean-bar, lottie-character-walk | doc-card-stamp ／ exploded-stack | fx-02-spotlight / fx-03-tilt ／ app-showcase, macos-tahoe-liquid-glass | fx-02-spotlight / fx-03-tilt ／ product-turntable, orbit-card |
| I04 Contrast | strike-swap / transition relight ／ — | checklist-verdicts / candidate: split-compare / strike-swap ／ mk-placeholder-grid | candidate: split-compare ／ code-diff, code-morph | fx-15-lift / fx-01-edge-glow ／ code-slice-hero |
| I05 Cause chain and process | dot-pass-through ／ — | week-repeat-loop / root-cause-grid ／ flowchart, hw-pipeline | fx-04-scroll-story ／ flowchart | candidate: card-assemble / candidate: flywheel-list ／ — |
| I06 List of N points | glass-writing ／ — | checklist-verdicts / root-cause-grid ／ mk-specs-list | fx-12-scroll-reveal ／ notification-cascade | big-block-title / fx-14-stagger ／ cuboid-carousel |
| I07 Number reveal | fx-11-digit-roll ／ — | fx-11-digit-roll / candidate: dot-matrix-ratio ／ mk-progress-stat | fx-11-digit-roll ／ — | fx-11-digit-roll + fx-10-shimmer / candidate: threshold-gate ／ split-flap-board |
| I08 Time and progress | transition relight / dot-pass-through (calendar section) ／ — | week-repeat-loop / candidate: year-slam ／ split-flap-board, bar-chart-race | fx-10-shimmer ／ — | — ／ split-flap-board |
| I09 Division of labor and roles | ai-companion-dialogue / sprite-entrance-nameplate (TBB) ／ lt-clean-bar | root-cause-grid + fx-15-lift ／ mk-specs-list | fx-15-lift ／ thread-message-stack | fx-02-spotlight + fx-15-lift / fx-09-marquee ／ carousel-circle-1 |
| I10 Pause and silence | meeting-question-bubbles (heartbeat-darkening section) ／ cinemagraph | — ／ — | — ／ — | the beat before slam-title-period (silent freeze) ／ beat-freeze-cut |
| I11 Self-question and rhetorical question | glass-writing ／ hw-text-cloud | root-cause-grid ／ mk-callout-highlight | fx-08-typewriter ／ ai-chat-reveal, claude-exchange | candidate: question-countdown / fx-08-typewriter ／ split-flap-board |
| I12 Metaphor made concrete | screen-to-dot / dot-pass-through / network-growth ／ lottie-character-walk | doodle-draw-on (TBB) / dot-pass-through ／ — | — ／ — | candidate: bounce-dot-open ／ gooey-split |
| I13 Turn | lamp-iris / dot-settles-in-chest / strike-swap ／ organic-light-leak-overlay | candidate: split-compare / strike-swap ／ flowchart | candidate: ui-state-morph ／ code-diff, ai-answer-rank | fx-05-scramble / candidate: threshold-gate ／ wireframe-portal-title, code-slice-hero |
| I14 Key line and landing | dawn-statement / constellation-pullback ／ hw-write-title | — ／ mk-callout-highlight | — ／ notes-reveal | slam-title-period / big-block-title / candidate: word-architecture ／ weight-wave, extruded-logo |
| I15 Handoff and end card | final-two-dots-card / constellation-pullback / meeting-question-bubbles (second pass) ／ — | — ／ mk-callout-highlight | fx-07-magnet ／ share-sheet-carousel | slam-title-period / fx-07-magnet ／ logo-outro, extruded-logo |
| I16 Chapter | transition lamp-iris / dip-to-dark ／ transitions-dissolve | flat-chrome (TBB) / big-block-title ／ hw-title | — ／ lt-kicker-name | big-block-title / fx-06-parallax ／ canopy-part-title, yt-prism-title |
| I17 UI action | — ／ — | — ／ — | candidate: ui-state-morph / candidate: cursor-drive / fx-07-magnet ／ flowchart, macos-tahoe-liquid-glass, ui-3d-reveal | fx-03-tilt / fx-07-magnet ／ ui-3d-reveal, app-showcase |
| I18 Chart and data growth | — ／ — | candidate: chart-draw-on / candidate: dot-matrix-ratio / fx-11-digit-roll ／ mk-line-graph, data-chart, bar-chart-race | — ／ data-chart | — ／ mk-progress-stat, bar-chart-race |
| I19 Product / capability reveal | — ／ — | — ／ — | fx-10-shimmer ／ ui-3d-reveal | slam-title-period / candidate: reveal-four-step ／ logo-outro, extruded-logo, glass-hero |
| I20 Beat event | — ／ — | — ／ — | fx-14-stagger ／ notification-cascade, message-thread-reveal | candidate: beat-cut-grid / big-block-title ／ beat-freeze-cut, editorial-flash-overlay |
| I21 Layer traversal and structure build | constellation-pullback ／ — | candidate: zoom-through-layers / candidate: card-assemble ／ exploded-stack, camera-dolly-zoom, gallery-tunnel | — ／ — | — ／ gallery-tunnel, spiral-galaxy |
| I22 Messages and commands | ai-companion-dialogue ／ thread-message-stack | — ／ — | candidate: chat-thread / candidate: terminal-session / fx-08-typewriter ／ claude-exchange, message-thread-reveal, code-snippet-apple-terminal-pro | — ／ macos-notification, notification-cascade |

A few rules for reading the table:
- **Form card first**: what the recipe table in this film's form card says wins; this summary table is the default for what the form card does not cover.
- The 12 cards that came from `series1-story-v2` (`meeting-question-bubbles`, `screen-to-dot`, `dot-pass-through`, `glass-writing`, `strike-swap`, `lamp-iris`, `ai-companion-dialogue`, `dot-settles-in-chest`, `network-growth`, `dawn-statement`, `constellation-pullback`, `final-two-dots-card`) are the first choice only in group A cells; when they appear in group B it is as a "borrow" (`strike-swap` to correct a misunderstanding, `dot-pass-through` as a metaphor), in the alternative slot. The 4 cards from `series1-verify-60s` (`doc-card-stamp`, `checklist-verdicts`, `root-cause-grid`, `week-repeat-loop`) were distilled from a concept explainer and belong to group B. Which forms each card applies to is governed by the index in `../recipes/README.md`.
- In groups C and D many cells have only a block and none of our cards; HyperFrames-native films use the block directly, while canvas-engine films first file a component request or write a "candidate" card.
- Every form group can layer `fx-16-easing` (easing rules) and `fx-14-stagger` (staggering); the table does not repeat them.
- Whiteboard doodle currently has only one general card, `doodle-draw-on` (to be built); HyperFrames has 7 hand-drawn blocks (`hw-title`, `hw-write-title`, `hw-path-text`, `hw-pipeline`, `hw-text-cloud`, `hw-frame`, `hw-scribble-transition`) that can be used for now.
- One card is the lead only once in a film (aesthetic rule P4). A card appearing under several intents in the table means it can do them, not that one film may use it repeatedly.
- For the rules on which worlds cannot be mixed, see the "mixing rules" in L1 `../worlds/_router.md`.

## 5. Pacing reference

The form decides the sections and units; the world decides the feel. First set "how often a unit changes" by form group, then tune the feel by world.

### 5.1 By form group

| Form group | How often a unit changes | Basis |
|---|---|---|
| A | One act is 15-35 s, with one action per line within an act | Series 1 (form: first-person monologue); L1 world file |
| B | 1-2 s each when the viewer only needs to "see"; >=2.5 s each when they need to "understand"; reading a screen takes about 6-7 s | The form research; L1 world file |
| C | A state that has to be understood >=2.5 s; looping types can use one state per beat | `bilimfili1-459762`; `twoclipping-402193` |
| D | One idea per 1.5-2 s (`ik-builds-585923` "a new idea every 1.5–2 s"), one idea per shot (`daniel-haida-636937` "ONE SHOT = ONE IDEA."); a 15-second film has about 4 ideas | The form research |

### 5.2 By world

| World | How often the big scene changes | How often an element is added within a scene | Max elements per screen | Source |
|---|---|---|---|---|
| CS | 15-35 s per act | Slow push, few elements | 3 | L1 world file |
| RD | 10-20 s (suggested value, to be tested) | One action per line | 3 | — |
| FI | About 6.5 s | About 1 s | 4 | L1 world file |
| WD | About 15 s | 1-2 s | One focus, accumulating | L1 world file |
| BB | 3 s per section (6 beats) | On the beat | Step name + one line | `sample-agent-30s` (form: launch reveal) |
| LK | 3-6 s | Subject action arc >=3 s | 1 protagonist | Aesthetic rules R3, Q5 |
