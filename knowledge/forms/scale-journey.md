---
title: "Form card · scale-journey: Scale journey"
date: 2026-11-01T09:22:35+08:00
lastmod: 2026-11-01T09:22:35+08:00
tags: [ai-dlc, reference]
status: draft
---

# scale-journey: Scale journey

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: properties, Stage slots, staging notes, recipe table |

The structure, staging notes, examples and anti-patterns come from the form survey (475 open-source prompts, section 4.6). The other slots are derived from the typical values of group B in the stage definitions; this system has not yet produced a film in this form.

## Properties

| Property | Value |
|---|---|
| Name | Scale journey (scale-journey) |
| Group | B follows the content |
| One line | The camera starts from something familiar and keeps moving in (or out), diving into its inside or flying out beyond it, and the viewer sees something new at each level |
| Fits (enterprise scenarios) | Architecture walkthroughs (from one API call down through service, container, chip); data centers and infrastructure; "the journey of one request"; launch-event openings |
| Does not fit | Comparing two options; processes with branches |
| Evidence | Some: 9 films in the survey have this as their main form (1.9% of 475, 3.6% of 248), 5 of them with only the original post text |
| Status | Card only |
| Sample films in this system | None |

## Stage slots

| Slot | Used in | This form |
|---|---|---|
| Driver | 1.7, time base of the whole film | Main: camera motion (continuous zoom); secondary: level labels (on-screen text); narration optional |
| Basic unit | 1.6 | Level (scale level or spatial level) |
| Logline pattern | 1.3 | Start (something everyone recognizes) -> how far in it goes -> what the deepest level is -> what the viewer knows on the way back that they did not know before. Example (made up): start from a button on a screen, push in through service, container and chip, pull back to the button; the viewer learns how many layers one click passes through |
| Structure | 1.5 | Start -> push in level by level -> deepest / farthest level -> pull back to the start or out to the full view -> end frame; seconds are in the "Structure" table below; 1.5 writes the sub-question each level answers ("what is this level, and how does it relate to the one before") |
| Unit table | 1.6 | Information card (level version). Required per level: level number; what this level is (label, at most 6 words); the new thing (one sentence); relation to the previous level (inside it / outside it); how to enter the next level (which object to pass through); zoom factor; dwell |
| Timing | 1.7 | Without narration: reading timing, owned by the Screenwriter; dwell per level = time to read the label + 1 second, and the push time between levels is proportional to log(zoom factor) (`koldo2k-778767`); with narration: read-through timing, owned by the Voice Director |
| Form scoring items | 1.8, 4.1 | 5 items, 1 veto item (levels relate to each other); details in the "Form scoring items" table below |
| Curve | 2.1 | Attention curve: a small peak on each level (the new thing appears); the deepest / farthest level is the highest point of the film; when a level holds for 10-15 seconds, something else must happen within it, otherwise it becomes a plateau |
| Music role | 2.3 | Bed, rising continuously (pad, riser); hold back one beat before the deepest level, and put the film's stillness there (0-1 full stops) |
| Intent and recipes | 2.5 | See "Recipe table" below |
| Edit priority | 3.4 | Clarity > rhythm > emotion; mostly one continuous take, so editing mainly adjusts the speed curve |
| Screening follow-ups | 4.2 | Which level did you not know was there? |

### Structure

| Part | 30 s | 60 s | 120-180 s (taken as 150 s) |
|---|---|---|---|
| Start: something everyone recognizes | 0-3 | 0-5 | 0-12 |
| Push in level by level, one new thing + one label per level | 3-22 (4-5 levels) | 5-46 (6-8 levels) | 12-120 (6-8 levels, 10-15 s per level to cover one point) |
| The deepest / farthest level | 22-25 | 46-52 | 120-135 |
| Pull back to the start or out to the full view | 25-28 | 52-57 | 135-145 |
| End frame | 28-30 | 57-60 | 145-150 |

The 150-second column is extrapolated.

### Form scoring items

| # | Item | 2 points | 1 point | 0 points | Veto |
|---|---|---|---|---|---|
| 1 | Levels relate to each other | Every level is inside (or outside) the previous one, and the viewer can state the relation between two levels | One level jumps | Levels have no relation, just a display of tricks | Yes |
| 2 | Constant speed | Even push speed (duration proportional to log zoom), slowing only at the deepest level | One place of uneven speed | Several places of uneven speed | |
| 3 | Labels can be read | One label per level, at most 6 words, dwell >= 1.5 s | One or two levels cannot be read in time | Several levels cannot be read, or one level has several labels | |
| 4 | Pass through, do not cut | All level changes pass through an object | One hard cut | Several hard cuts | |
| 5 | Return to the start | The ending returns to the start, or shrinks the start into a dot | Pulls out to the full view but not back to the start | Dives to the bottom and never returns | |

## Staging notes

- **First 2 seconds**: a desktop, a phone, a machine room, a server; the viewer recognizes it at a glance.
- **Middle**: push at constant speed (`koldo2k-778767`: each segment's duration is proportional to log(zoom factor)); the "door" of each level holds the next level (same entry: "Each portal's glass holds the next world").
- **Peak**: the deepest level (atom, chip) or the farthest level (the universe).
- **Ending**: return to the start, or shrink the start into a dot (`dale-vaz-879074`: the desktop shrinks to a point in space, then the camera pushes back into the phone screen).
- **Transitions and rhythm**: no hard cuts, change level by passing through an object; one level label per level, with few words.

## Recipe table

| Shot intent | Recipe card (`knowledge/recipes/`) | HyperFrames (block / component) | Notes |
|---|---|---|---|
| Start: something recognizable (I01) | `fx-06-parallax` | — | Three parallax layers build depth |
| Push in level by level (new intent: continuous zoom) | Missing: layered zoom shot card (exponential zoom, constant speed) | `zoom-through-transition` (component) | Pass through a focus card into the next level |
| Dive into a device screen | Missing | `parallax-device-dive` (component) | The phone rises, the camera pushes into the screen, and the inner interface fills the frame |
| The layers of an architecture | Missing | `exploded-stack` | Isometric layer boards explode apart with one label each; good for stopping at one layer |
| The farthest level | Missing | `spiral-galaxy` | A rotating galaxy seen from outside |
| Transition between levels | Missing | `cinematic-zoom` | Shader zoom-blur transition; use only where "passing through an object" is not possible |
| Level labels | `fx-05-scramble` | — | Few words, one per level |

## Usual worlds and engines

- World: none of the current six worlds fits; the dark stage of the launch keynote (`launch-keynote`) can be borrowed. The survey often shows 3D (Three.js, shaders), retro collage (`koldo2k-778767`), photoreal, particles.
- Engine: HyperFrames native (default; continuous zoom uses nested sub-compositions + a GSAP timeline, and 3D levels use Three.js-type blocks). For particle layers use `kit/kit.js`.
- Missing: shot components for 3D / layered zoom (survey section 7).

## Examples from the data

- `acoramaa-053577`: "start at my desk and don't stop zooming until we hit a single atom inside the CPU"
- `koldo2k-778767`: "Constant speed: exponential zoom to a fixed point, each segment's duration proportional to log(zoom)."
- `dale-vaz-879074`: "Finally the camera zooms out to make the desktop look like a point in space."
- `mdaman010-111079`: "Show me what goes on inside an AI data centre."
- `kgonia7-746268`: "zooms out from a hillside on Earth to the full observable universe"

## Anti-patterns

- Levels have no relation to each other, just a display of tricks.
- The push speed is uneven.
- Level labels are too long and pass before they can be read.
- Diving to the bottom without coming back, so the viewer forgets what the start was.

## Difference from first-person monologue

Progress comes from the position of the camera, not from a person's psychology.
