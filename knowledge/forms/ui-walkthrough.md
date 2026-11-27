---
title: "Form card · ui-walkthrough: UI walkthrough"
date: 2026-11-01T09:22:35+08:00
lastmod: 2026-11-01T09:22:35+08:00
tags: [ai-dlc, reference]
status: draft
---

# ui-walkthrough: UI walkthrough

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: properties, Stage slots, staging notes, recipe table |

The structure, staging notes, examples and anti-patterns come from the form survey (475 open-source prompts, section 4.10). The other slots are derived from the typical values of group C in the stage definitions; this system has not yet produced a film in this form.

## Properties

| Property | Value |
|---|---|
| Name | UI walkthrough (ui-walkthrough) |
| Group | C follows the interface |
| One line | A cursor clicks, drags and types on a real interface, and the interface turns into the result step by step |
| Fits (enterprise scenarios) | New feature launch; tool onboarding training; promotion of an internal platform; Agent product demo |
| Does not fit | Explaining "why we built it"; culture |
| Evidence | Some: 15 films in the survey have this as their main form (3.2% of 475, 6.0% of 248), 7 of them from one "one shape, never cut" template (the `twoclipping-402193` family), so the diversity is lower than the count |
| Status | Card only |
| Sample films in this system | None |

## Stage slots

| Slot | Used in | This form |
|---|---|---|
| Driver | 1.7, time base of the whole film | Main: interface operation (cursor clicks, drags, types); secondary: music beat (one state per beat in the loop type), short on-screen text |
| Basic unit | 1.6 | State (UI state) or step |
| Logline pattern | 1.3 | Who + uses it to get what task done (+ what result). Example (made up): a new hire on the internal platform looks up a customer's ticket history and owner in three steps |
| Structure | 1.5 | Start -> chain of states / tasks (goal -> action -> result) -> summary -> back to the start / name + where to use it -> end frame; seconds are in the "Structure" table below; 1.5 writes each task's goal -> action -> result |
| Unit table | 1.6 | State table. Required per state: the interface state (before the action); the action (what is clicked / dragged / typed); the result (what changes on screen after the action); cursor position; camera (which area it pushes in to); dwell (>= 2.5 s for states that must be understood); interface source (real screen recording / rebuilt from the real product / schematic, matching 1.4) |
| Timing | 1.7 | Loop type: beat timing, owned by the Composer and Sound Designer, one state per beat; task type: reading timing, owned by the Screenwriter, >= 2.5 s for each state that must be understood |
| Form scoring items | 1.8, 4.1 | 5 items, 1 veto item (the result of each step is clearly visible); details in the "Form scoring items" table below |
| Curve | 2.1 | Attention curve: each result appearing is a small peak; the step that best shows the value is the highest point; in a long task, break plateaus with push-ins and highlights, and no plateau may exceed 15% of the film |
| Music role | 2.3 | Loop type: the beat grid is the main axis; task type: bed + a light sound effect for each result; no full stop |
| Intent and recipes | 2.5 | See "Recipe table" below |
| Edit priority | 3.4 | Clarity > rhythm |
| Screening follow-ups | 4.2 | Which step do you want to try right now? |

### Structure

| Part | 30 s (loop type) | 60 s (task type) | 120-180 s (task type, taken as 150 s) |
|---|---|---|---|
| Start: one button or one question | 0-2 | 0-6 | 0-12 |
| Chain of states / tasks (goal -> action -> result) | 2-26 (8-12 states) | 6-50 (3 tasks, 13-15 s each) | 12-130 (4 tasks, 25-30 s each) |
| Summary: one screen looking back over all results | — | — | 130-140 |
| Back to the start / name + where to use it | 26-28 | 50-57 | 140-145 |
| End frame | 28-30 | 57-60 | 145-150 |

The 30-second column takes `twoclipping-402193` (120 BPM, 12 states in 7 bars, about 14 seconds), relaxed to 30 seconds; 60 and 150 seconds are the task type, and the 150-second column is extrapolated.

### Form scoring items

| # | Item | 2 points | 1 point | 0 points | Veto |
|---|---|---|---|---|---|
| 1 | The result of each step is clearly visible | After each action, the result on screen is clearly visible (push-in or highlight) | One or two steps show what was clicked but not what was obtained | Several steps show only what was pressed | Yes |
| 2 | The 2.5-second rule | Every state that must be understood holds >= 2.5 s (`bilimfili1-459762`) | One or two under 2.5 s | Several under 2.5 s | |
| 3 | Real interface, real data | Interface and data come from a real screen recording or are rebuilt from the real product; schematic interfaces are labeled | Some placeholder data | Fake interface, fake data, not labeled | |
| 4 | The camera follows the action | The camera pushes in to the area of action, the cursor is enlarged and moves smoothly | The camera does not move, but it is clear | Screen-recording feel: camera still, cursor wandering | |
| 5 | The value step | One step clearly reads as "this is what it is for", and holds longest | There is one, but it does not stand out | Every step has the same weight | |

## Staging notes

- **First 2 seconds**: start from one button or one line of "what you want to do".
- **Middle**: one shape that is never cut, with states morphing into each other (`twoclipping-402193`); the camera pushes in so each state fills the frame; content comes in after the container starts to morph and leaves before the next morph (`verbove-268381`).
- **Peak**: the step that best shows the value (the closing toast "Paused 3 losing ads" in `annacher-433425`).
- **Ending**: return to the starting state (loop), or stop on the result.
- **Transitions and rhythm**: each feature that must be seen clearly stays at least 2.5 seconds (`bilimfili1-459762`); if all you need is for it to "look smooth", one state per beat is fine.

## Recipe table

| Shot intent | Recipe card (`knowledge/recipes/`) | HyperFrames (block / component) | Notes |
|---|---|---|---|
| Cursor operation (new intent: UI action) | `fx-07-magnet` (the cursor approaches a button, is pulled in and presses) | `agent-cursor` (component) | A cursor with a name tag clicks and types step by step |
| Camera pushes in following the click | Missing | `cursor-zoom-follow` (component) | Screen-recording-style automatic push-in, the camera follows the cursor |
| Push in to one area | Missing | `ui-focus-zoom` (component) | The whole interface is established first, then pushes to the anchor area on a cue |
| One shape, never cut (state morph) | Missing: state-morph card | `modal-morph` (component) | A small card expands into a full panel, the container morphing continuously |
| Device frame / browser frame | Missing | `browser-device-stage` (component) | The screen is a slot for a screen recording or a rebuilt interface |
| Result notice (toast) | `fx-13-elastic` | `macos-notification` | A notification pops when the result lands |
| Typing | `fx-08-typewriter` | — | Typed at the speed a real person reads |

## Usual worlds and engines

- World: none of the current worlds is a specific match. The survey often shows a light warm-grey base + black-and-white components + one accent color + Geist / Inter (`twoclipping-402193`, `annacher-433425`); phone / browser frames (`wani-shola-459278`); "the feature bursts out of the phone and changes the world around it" (`bilimfili1-459762`). Some recipes of the launch keynote (`launch-keynote`) and flat infographic (`flat-infographic`) can be borrowed.
- Engine: HyperFrames native (default; the interface itself is HTML, and cursor, push-in and morph all have ready-made components).
- Missing: recipe cards for cursor-driven action and state morph (one shape, never cut) (survey section 7).

## Examples from the data

- `twoclipping-402193`: "One shape, never cut: every state is the same element morphing its size, radius and color while its content swaps with a short blur."; "A cursor drives every change with real clicks and drags."
- `verbove-268381`: "Real UI. Real data. No placeholders."
- `annacher-433425`: "toast "Paused 3 losing ads""
- `bilimfili1-459762`: "Real, not mocked: record each feature being used in the simulator"; "each feature stays on screen for at least 2.5 seconds."
- `charlesmendez-476517`: "with an example of a user creating a chatgpt ads campaign, then connecting their metrics, understanding attribution"

## Anti-patterns

- Screen-recording feel: camera still, cursor wandering.
- Fake interface, fake data.
- States cut too fast to see (under 2.5 seconds).
- Showing what was pressed, not what was obtained.
- Text on the interface too small (below `text_min_px` in `spec/film.json`).

## Difference from first-person monologue

Progress comes from operations and changes in the interface; there is no character psychology.
