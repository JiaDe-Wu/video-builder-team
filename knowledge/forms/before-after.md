---
title: "Form card · before-after: Before and after"
date: 2026-11-01T09:22:35+08:00
lastmod: 2026-11-01T09:22:35+08:00
tags: [ai-dlc, reference]
status: draft
---

# before-after: Before and after [weak evidence]

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: properties, Stage slots, staging notes, recipe table; evidence is weak, and the parts that were added are marked one by one |

**Weak evidence, what was added**: no film in the survey has this as its main form; about 5 use a "pain point -> solution" move inside a launch film, plus 3 games. `refs/ref2_paukraft.mp4` has one typical split-screen comparison. The structure in the form survey (475 open-source prompts, section 4.9) rests mainly on template B ("as is" vs "what could be") in `../books/short-script-playbook.md` and on common sense; the form scoring items, unit table, curve and music role in this card were added from the typical values of group B in the stage definitions and from common sense.

## Properties

| Property | Value |
|---|---|
| Name | Before and after (before-after) |
| Group | B follows the content |
| One line | Two states of the same scene, messy before and orderly after; the difference between them is the point being made |
| Fits (enterprise scenarios) | Improvement project reports; rollout of a new process; before and after a tool is introduced; configuration comparison |
| Does not fit | Things whose before-and-after difference cannot be seen on screen |
| Evidence | Weak: no film in the survey has this as its main form; about 5 films + 3 games use it as a technique within the film |
| Status | Card only |
| Sample films in this system | None |

## Stage slots

| Slot | Used in | This form |
|---|---|---|
| Driver | 1.7, time base of the whole film | Main: the picture (two states of one composition); secondary: narration or on-screen text |
| Basic unit | 1.6 | A pair of pictures (before / after) |
| Logline pattern | 1.3 | Before (one concrete mess) -> one action -> after (the same picture, now orderly) -> what the difference is. Example (made up): a tracking sheet whose Owner column says TBD -> each row is assigned one person -> the same sheet, every row now has a name |
| Structure | 1.5 | Before -> transition action -> after -> side-by-side comparison / a second before-and-after pair -> one line -> end frame; seconds are in the "Structure" table below; 1.5 writes the sub-question each pair answers |
| Unit table | 1.6 | Information card (comparison version). Required per pair: what this pair is about; the "before" picture (concrete objects, concrete numbers); the transition action (drag, click, gather); the "after" picture (same composition, one change); what the one change is; dwell ("after" longer than "before") |
| Timing | 1.7 | With narration: read-through timing, owned by the Voice Director; without narration: reading timing, owned by the Screenwriter |
| Form scoring items | 1.8, 4.1 | 5 items, 1 veto item (same composition, one change); details in the "Form scoring items" table below |
| Curve | 2.1 | Attention curve: the transition action is a peak; the "after" part slows down and holds attention with detail; the side-by-side comparison is the second peak |
| Music role | 2.3 | Bed; dense groove in "before", simple in "after"; pull the groove out on the beat of the transition, no full stop |
| Intent and recipes | 2.5 | See "Recipe table" below |
| Edit priority | 3.4 | Clarity > rhythm > emotion |
| Screening follow-ups | 4.2 | Can you say in one sentence what the difference is between before and after? |

### Structure

| Part | 30 s | 60 s | 120-180 s (taken as 150 s) |
|---|---|---|---|
| Before: one concrete sheet, one concrete process | 0-9 | 0-15 | 0-35 |
| Transition action: drag, click, gather | 9-13 | 15-22 | 35-50 |
| After: same composition, slower rhythm | 13-22 | 22-40 | 50-95 |
| Side-by-side comparison / a second pair | 22-26 | 40-52 | 95-135 |
| One line | 26-28 | 52-57 | 135-145 |
| End frame | 28-30 | 57-60 | 145-150 |

All laid out from template B and common sense; no data in the survey supports it.

### Form scoring items

| # | Item | 2 points | 1 point | 0 points | Veto |
|---|---|---|---|---|---|
| 1 | Same composition, one change | Before and after share one composition and one camera position, with only one change, and the difference is seen at a glance | Two or three changes, the difference has to be searched for | Different compositions, and it is unclear what is being compared | Yes |
| 2 | "Before" is believable | A real state the viewer recognizes (one concrete sheet), not mocked | A little exaggerated | A straw man; the viewer feels mocked | |
| 3 | "After" is believable | One concrete improvement, not necessarily perfect | Too perfect | Exaggerated, or the improvement is unclear | |
| 4 | The transition is one action | A visible action between the two (drag a slider, click a button, gather) | Cross-fade | Hard cut | |
| 5 | "After" slows down | The "after" part is slower than "before" | Equally fast | Faster | |

## Staging notes

- **First 2 seconds**: a "before" the viewer recognizes (for example a tracking sheet whose Owner column says TBD).
- **Middle**: complete the transition with one action (`twoclipping-496100`: dragging a slider relights the photo from day to dusk; `daniel-haida-636937`: scattered signals gather into one overview).
- **Peak**: the side-by-side comparison (`refs/ref2_paukraft.mp4`: "Agent alone" on the left, "With a Skill" on the right).
- **Ending**: stop on the "after".
- **Transitions and rhythm**: the two states share one composition and one camera position and differ in only one thing; the "after" part slows down (`daniel-haida-636937`: "This scene should feel calmer than the previous scene. The rhythm briefly slows.").

## Recipe table

| Shot intent | Recipe card (`knowledge/recipes/`) | HyperFrames (block / component) | Notes |
|---|---|---|---|
| Transition: slider reveal (I04 Contrast) | Missing: same-composition before/after switch card | `before-after-wipe` (component) | A divider line wipes the "after" layer over the "before" |
| Transition: split-screen comparison | Missing | `comparison-split` (component) | "Before" dimmed, "after" bright, the divider stays |
| One picture at two stages of completion | Missing | `grade-split-reveal` (component) | One side flat, the other finished, a hard edge sweeps across and stops in the middle |
| Strike out and replace a word | Missing: general strike-and-replace card | `strikethrough-replace` (component) | A line strikes through the old word, then the new word appears |
| Side-by-side comparison, naming the difference | `fx-15-lift`, `fx-01-edge-glow` | `focus-swap` (component) | Two cards side by side, one steps back and dims, one comes forward |
| Mess gathers into one overview | `fx-14-stagger` (used in reverse: full board first, then gather) | — | |

## Usual worlds and engines

- World: flat infographic (strikethrough on `flat-infographic` cards), launch keynote (`launch-keynote`); the survey also has split screen, slider reveal, relighting the same composition.
- Engine: HyperFrames native (default; the three before-and-after components are all native).
- Missing: split-screen / slider-reveal components (survey section 7; the registry already has components, but they are not yet written up as our recipe cards).

## Examples from the data

- `daniel-haida-636937`: "CHAOS → CONTROL → CLARITY → TAXTELLO"; "multiple noisy signals collapse into one calm, structured tax overview"
- `aschapmann-724497`: "(why the market matters, why it's painful today, how [product] fixes it, what you get) in 4 to 5 scenes with one short title each"
- `twoclipping-496100`: "Dragging relights the photo from day to golden hour (two aligned shots)"
- `rush3rx-342153` (a game): "A dead planet to a breathable one, one camera, no cuts."

## Anti-patterns

- The "before" is drawn as a straw man and the viewer feels mocked.
- The two compositions differ, so the viewer cannot find the difference.
- The "after" is too perfect to believe.

## Difference from first-person monologue

The change is seen directly in the picture; nobody has to think it through.
