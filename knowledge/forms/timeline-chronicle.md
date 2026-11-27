---
title: "Form card · timeline-chronicle: Timeline"
date: 2026-11-01T09:22:35+08:00
lastmod: 2026-11-01T09:22:35+08:00
tags: [ai-dlc, reference]
status: draft
---

# timeline-chronicle: Timeline

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: properties, Stage slots, staging notes, recipe table |

The structure, staging notes, examples and anti-patterns come from the form survey (475 open-source prompts, section 4.7). The other slots are derived from the typical values of group B in the stage definitions; this system has not yet produced a film in this form.

## Properties

| Property | Value |
|---|---|
| Name | Timeline (timeline-chronicle) |
| Group | B follows the content |
| One line | Move forward along time; at each year or phase an event is added to the frame, ending at "today" or "the next step" |
| Fits (enterprise scenarios) | Team / project history; year in review; technology evolution; milestones of a customer partnership; new hires learning about the organization |
| Does not fit | Arguing a point |
| Evidence | Some: 9 films in the survey have this as their main form (1.9% of 475, 3.6% of 248); the only one in the survey that specifies 2 minutes is `michaelzsguo-782312` |
| Status | Card only |
| Sample films in this system | None |

## Stage slots

| Slot | Used in | This form |
|---|---|---|
| Driver | 1.7, time base of the whole film | Main: on-screen text (year + event); secondary: visuals, narration, music |
| Basic unit | 1.6 | Time node |
| Logline pattern | 1.3 | Start (the smallest, earliest state) -> a few turning points -> today -> next step. Example (made up): a pilot group of three people, after three changes of direction, now covers the whole region; what comes next |
| Structure | 1.5 | Start -> nodes (denser toward the end) -> today -> next step / back to the start -> end frame; seconds are in the "Structure" table below; 1.5 writes the sub-question each era answers ("why does this stretch matter") |
| Unit table | 1.6 | Information card (node version). Required per node: year or phase; event (at most 8 words); why this year matters (one sentence); what the frame adds (one stroke, one object); weight (major / ordinary, which decides the dwell); which era it belongs to |
| Timing | 1.7 | Default is beat timing, owned by the Composer and Sound Designer: the year lands on the first beat of a bar, and intervals get shorter toward the end; with narration, read-through timing owned by the Voice Director, with the year attached to a sentence |
| Form scoring items | 1.8, 4.1 | 5 items, 1 veto item (nodes have weight); details in the "Form scoring items" table below |
| Curve | 2.1 | Attention curve: the denser the nodes, the higher the attention; the peak is at "today" or the most recent node; in the 150-second version each era ends with a short summary as a landing, and no plateau may exceed 15% of the film |
| Music role | 2.3 | Main axis when there is no narration (the beat grid decides where years land); bed when there is narration; 0-1 full stops, placed before "today" |
| Intent and recipes | 2.5 | See "Recipe table" below |
| Edit priority | 3.4 | Clarity > rhythm > emotion; years slam in on the beat |
| Screening follow-ups | 4.2 | Which node do you remember? |

### Structure

| Part | 30 s | 60 s | 120-180 s (taken as 150 s) |
|---|---|---|---|
| Start: the smallest, earliest state | 0-3 | 0-5 | 0-12 |
| Nodes: year + event + one picture, denser toward the end | 3-22 (6-8) | 5-45 (6-9) | 12-120 (3 eras x 3-4 nodes, each era ends with a short summary) |
| Today | 22-26 | 45-52 | 120-135 |
| Next step / back to the start | 26-28 | 52-57 | 135-145 |
| End frame | 28-30 | 57-60 | 145-150 |

### Form scoring items

| # | Item | 2 points | 1 point | 0 points | Veto |
|---|---|---|---|---|---|
| 1 | Nodes have weight | Major nodes hold longer, ordinary nodes pass quickly, and the viewer can name the most important year | There is weight, but it is not obvious | Every node is the same length, like reading out a chronology | Yes |
| 2 | Each major node says why | Every major node has a "why it matters" | Half of them | A list only | |
| 3 | Sense of acceleration | Nodes get denser toward the end | Some parts do | Constant pace | |
| 4 | Lands on the present | The ending stops at "today" or "the next step" | Stops at today, but a film played alone has no next step | Stops in the past | |
| 5 | Can be read | Years and events can both be read (needs-to-be-seen >= 1 s, needs-to-be-understood >= 2.5 s) | One or two cannot be read in time | Several cannot be read in time | |

## Staging notes

- **First 2 seconds**: use the simplest thing as the start (`retropunkai-277590`: from the simplest structure to the finished venue).
- **Middle**: nodes get denser and denser to create acceleration; years "slam" in as big type (`rpa-dake-593915`).
- **Peak**: the most recent node, or "today".
- **Ending**: leave a "next step"; or join the end to the start as a loop (the life cycle in `loicrambo-980558`).
- **Transitions and rhythm**: do not give every node equal weight; hold the important ones longer. The original words in `rpa-dake-593915` are: "the momentum of a history subject is decided by the interval at which scenes are slammed in, not by the amount of information".

## Recipe table

| Shot intent | Recipe card (`knowledge/recipes/`) | HyperFrames (block / component) | Notes |
|---|---|---|---|
| Year slams in (I08 Time and progress) | `fx-11-digit-roll` | `split-flap-board` | A split-flap board flips cell by cell to the target year |
| Pan along the timeline | `fx-12-scroll-reveal` | `pan-stations` (component) | The camera pans past a row of labeled stations and pauses at each |
| Line drawing adds strokes | `doodle-draw-on` (to be implemented) | `svg-stroke-trace` (component) | Each node adds one stroke to the picture |
| Ranking changes over time (when there is data) | Missing | `bar-chart-race` | Bars grow over time and overtake each other |
| Era summary (I16 Chapter) | `flat-chrome` (to be implemented), `big-block-title` | — | |
| Today / next step (I15) | `slam-title-period` | — | A beat of stillness, then the title slams in |

## Usual worlds and engines

- World: flat infographic (the timeline cards W1-W4 of `flat-infographic`), brand beat (`brand-beat`), hand-drawn whiteboard (`whiteboard-doodle`); the survey also has neon year numbers + line drawing adding strokes (`rpa-dake-593915`), sand painting (`michaelzsguo-782312`), origami / doodle (`songkeys-384673`), paper craft.
- Engine: HyperFrames native (default).
- Missing: a year-node component, rules for accelerating rhythm (survey section 7).

## Examples from the data

- `rpa-dake-593915`: "From 1996 to 2015, neon-style year numbers appear slammed in, rotating in 3D on a spring."; "The momentum of a history subject is decided by the interval at which scenes are slammed in, not by the amount of information." (translated from the Japanese prompt)
- `songkeys-384673`: "no spoken language (simple text is OK, but don’t use too much explanatory/narrative text"
- `retropunkai-277590`: "start with a minimal architecture to completed venue"
- `tejasthange3-128242`: "The whole Twitter → 𝕏 story in 30 seconds"
- `loicrambo-980558`: "going from childhood to adolescence to the 9-5 cycle, to family life to elder life and death, then cutting ready to loop to the beginning"

## Anti-patterns

- Every node the same length, like reading out a chronology.
- Too many years to read.
- A list only, without saying why the year matters.
- Ending in the past, with no "so now".

## Difference from first-person monologue

Progress comes from the order of time, not from one person working something out.
