---
title: "Form card · character-fable: Character fable"
date: 2026-11-01T09:22:35+08:00
lastmod: 2026-11-01T09:22:35+08:00
tags: [ai-dlc, reference]
status: draft
---

# character-fable: Character fable

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: properties, Stage slots, staging notes, recipe table |

The structure, staging notes, examples and anti-patterns come from the form survey (475 open-source prompts, section 4.2); the other slots were derived from the group A typical values in the stage definitions (chapter 0, section 3). This system has not yet made a film in this form, so none of it has been verified in a finished film.

## Properties

| Property | Value |
|---|---|
| Name | Character fable (character-fable) |
| Group | A follows the person |
| One line | Seen from the outside: a character (often a personified animal, object or small bug) wants something, meets an obstacle, tries several times and finally finds something out; the point is hidden in the character's situation |
| Fits (enterprise scenarios) | Ideas and culture (things like Ownership, "slow is fast"); new-hire training opening; team promotion; holiday / event films |
| Does not fit | When steps the viewer can follow are needed; when numbers are needed; compliance clauses |
| Evidence | Some: main form in 13 prompts of the survey (2.7% of 475, 5.2% of 248); several explicitly ask for no dialogue |
| Status | Card only |
| Sample films in this system | None |

## Stage slots

| Slot | Used in | This form |
|---|---|---|
| Driver | 1.7, the time base of the whole film | Primary: picture action; secondary: music and sound effects. There may be no dialogue and no narration; on-screen text only as one line at the end |
| Basic unit | 1.6 | Scene, one action beat per scene (want -> obstacle -> attempt -> discovery) |
| Logline pattern | 1.3 | One character + what it wants + what blocks it + what it finally discovers; then one more sentence saying which thing at work this corresponds to (this sentence does not go on screen). Example (`gmgmgm1545-245507`): a mechanical hermit crab chases a beam of light in the deep sea, and at the end discovers that the light was in its own hand all along |
| Structure | 1.5 | Establish the character -> attempt 1 -> attempt 2 -> turn -> new daily life + one line of text -> last frame; seconds are in the "Structure" table below; 1.5 also writes one character, one thing it wants, one change |
| Unit table | 1.6 | Scene card (picture version). Every scene fills in: where; what the character wants; what action it takes in this scene; the result (closer to or further from the goal); the cost; what the sound does (which half of the story the sound effects / music tell); whether text is needed (default: no) |
| Timing | 1.7 | No narration (default): beat timing, led by the Composer and Sound Designer, each action beat lands on a bar; with an observer's narration: read-through timing, led by the Voice Director |
| Form scoring items | 1.8, 4.1 | 5 items, 1 veto item (want and obstacle); details in the "Form scoring items" table below |
| Curve | 2.1 | Emotion curve (how good or bad the character's situation is): each attempt's low point is lower than the last; the lowest point comes before the turn and the highest point is the discovery; the ending is calmer than the moment of discovery |
| Music role | 2.3 | Bed; with no dialogue it also tells the story (music and sound effects are the main sound); 0–1 full stops, placed on the beat before the discovery |
| Intent and recipes | 2.5 | See "Recipe table" below |
| Edit priority | 3.4 | Emotion > story > rhythm; match cuts follow the character's movement |
| Screening follow-ups | 4.2 | After watching, which thing at work do you think it is about? |

### Structure

| Section | 30 s | 60 s | 120–180 s (taken as 150 s) |
|---|---|---|---|
| Establish the character and what it wants | 0–4 | 0–7 | 0–18 |
| Attempt 1 (fails) | 4–10 | 7–20 | 18–50 |
| Attempt 2 (harder, the cost appears) | 10–17 | 20–36 | 50–95 |
| The turn: the character's own discovery or choice | 17–23 | 36–47 | 95–120 |
| New daily life + one line of text that states the point | 23–27 | 47–57 | 120–145 |
| Last frame | 27–30 | 57–60 | 145–150 |

The 150-second column is extrapolated (among survey entries that state a duration, only 19 are 60 seconds or longer); the longest fable in the survey is the 90 seconds written in `kamstudiolabs-877996`.

### Form scoring items

| # | Item | 2 points | 1 point | 0 points | Veto |
|---|---|---|---|---|---|
| 1 | Want and obstacle | What the character wants is clear from the first scene; the obstacle is visible and each one is harder than the last | The want is clear, but the obstacles do not escalate | No obstacle; it turns into a stretch of scenery | Yes |
| 2 | Distance of the moral | The viewer can state the link to work themselves, and the picture does not spell it out | The link only forms through the closing line of text | No link can be seen; or the character has a job title on its chest and the lines are the training points | |
| 3 | The discovery is made by the character | The turn comes from the character's action or choice, and looking back there were clues | There were clues, but it relies on an outside force | It falls from the sky | |
| 4 | Sound tells half | Sound effects and music carry at least one key piece of information (`kamstudiolabs-100086`) | Sound is only a bed | Sound fights the picture | |
| 5 | End: one picture, one line | One picture + no more than one line of text | Two or three lines of text | A paragraph explaining the moral | |

## Staging notes

- **First 2 seconds**: the character is already doing something (chasing a beam of light, delivering a letter); do not explain the world first.
- **Middle progression**: each attempt is harder than the last; use match cuts that follow the character's movement.
- **Climax**: the discovery must be unexpected yet reasonable in hindsight (`gmgmgm1545-245507`: the light chased all along was in its own hand).
- **Ending**: one picture + one line of text; do not use a paragraph to explain the moral.
- **Transitions and pace**: sound can tell half of the story (`kamstudiolabs-100086`); with no dialogue, make the actions a little exaggerated so people can read them.

## Recipe table

| Shot intent | Recipe card (`knowledge/recipes/`) | HyperFrames (block / component) | Notes |
|---|---|---|---|
| Establish the character (I03 Subject entrance) | `doodle-draw-on` (to be implemented, hand-drawn whiteboard) | `lottie-character-walk` | A flat character walks in, stops and points at a card; missing: a library of personified characters |
| Attempts and obstacles (I05 Cause chain and process) | Missing: character action cards (jump, push, fall, detour) | `offset-path-traveler` (component) | The character walks along a path, with turns |
| Scene change that follows movement | Missing | `match-cut` (component) | A circle speeds up and hard-cuts to a circle in the same position in the next scene |
| The turn: the discovery (I13 Turn) | Missing | `rack-focus` | Focus pulls from far away to the hand; suits discoveries like "the thing was in its own hand all along" |
| Breathing room, scenery (I16 Chapter card and breathing room) | `fx-06-parallax` | — | Far, middle and near layers move sideways to build depth |
| One closing line of text (I14 Key line and landing) | Missing | `hw-write-title` | Handwritten text written stroke by stroke, to go with a hand-drawn world |

## Usual worlds and engines

- World: hand-drawn whiteboard (`whiteboard-doodle`; the metaphor-object library and the little-figure library are to be implemented); cinematic story (`cinematic-story`) can try a fable with no dialogue that tells its emotion through light (a judgment, no sample film); the survey also has paper-fold / doodle (`songkeys-384673`), silhouette shadow puppets (`x4b47x-034026`), mosaic (`zeezomb-726206`), 3D cartoon (`anilraok-009118`) and 80s–90s cartoon (`ryzoft-887481`), none of which exist among the current worlds.
- Engine: HyperFrames native (default; `lottie-character-walk` and the `hw-*` series of blocks are native). Per-pixel effects such as particles and underwater light beams are made as one layer with `kit/kit.js`.
- Missing: a character library; sound-design rules for films without narration (survey section 7).

## Examples from the data

- `gmgmgm1545-245507`: "A mechanical hermit crab chases a beam of light in the deep sea, and at the end discovers that the light was in its own hand all along" (translated from Chinese)
- `kamstudiolabs-877996`: "Make a 90-second animated short film about a bug that doesn't want to be fixed."
- `kamstudiolabs-100086`: "Make a 45-second silent short film with no dialogue, where sound tells half the story."
- `eric-khun-667455`: "The character will have adventures, fast cuts, zooms, animations going all out in the hand drawn style."
- `anilraok-009118`: "I want you to imagine a story, that subtly promotes grid genius."

## Anti-patterns

- The moral is too obscure; the viewer cannot see what it has to do with work.
- The moral is too plain: the character has "SA" written on its chest and its lines are the training points.
- A cute character with no obstacle turns into a stretch of scenery.
- The ending uses a long block of text to explain the moral.

## Difference from first-person monologue

The viewer watches the character act from the outside and does not enter its inner life; it also works with no narration.
