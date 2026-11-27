---
title: "Form card · list-countdown: List countdown"
date: 2026-11-01T09:22:35+08:00
lastmod: 2026-11-01T09:22:35+08:00
tags: [ai-dlc, reference]
status: draft
---

# list-countdown: List countdown [weak evidence]

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: properties, Stage slots, staging notes, recipe table; evidence is weak, and the parts that were added are marked one by one |

**Weak evidence, what was added**: no film in the survey has this as its main form, and the form survey (475 open-source prompts, section 5.1) gave only a short card. "Show every feature / use case one by one" as the inner structure of a launch film appears in about 17 films, and 2 explicitly argue against making a list. The structure was extrapolated by the survey from common sense; the staging notes (opening, peak, transitions), form scoring items, unit table, curve, music role and recipe table in this card were added from the typical values of group B in the stage definitions, from the principle that the title of each screen is the conclusion, and from common sense.

## Properties

| Property | Value |
|---|---|
| Name | List countdown (list-countdown) |
| Group | B follows the content |
| One line | Numbered items appear one by one, one sentence and one picture each, with the most important item last |
| Fits (enterprise scenarios) | "The 5 most common configuration mistakes"; this quarter's Top 3; 5 things to know in a new hire's first week; items for a security / compliance reminder |
| Does not fit | Items whose order you cannot justify; arguing a point; launches (2 survey entries explicitly argue against making a launch film a feature list) |
| Evidence | Weak: no film in the survey has this as its main form; about 17 use it as a technique within the film (8 of them the same SaaS launch template) |
| Status | Card only |
| Sample films in this system | None |

## Stage slots

| Slot | Used in | This form |
|---|---|---|
| Driver | 1.7, time base of the whole film | Main: on-screen text (number + item); secondary: narration |
| Basic unit | 1.6 | Item |
| Logline pattern | 1.3 | A scope + N items + which one is the most important. Example (made up): the 5 configuration mistakes new hires make most often in their first week, and the last one costs the most |
| Structure | 1.5 | Title -> N items (each = number + one example + one piece of advice) -> wrap-up -> end frame; seconds are in the "Structure" table below; 1.5 writes the reason for the order |
| Unit table | 1.6 | Information card (item version). Required per item: number; the item (one sentence, at most 6 words); one example (a picture); one piece of advice; why it sits in this position; dwell |
| Timing | 1.7 | With narration: read-through timing, owned by the Voice Director; without narration: reading timing, owned by the Screenwriter (7-9 s per item, the last item longest) |
| Form scoring items | 1.8, 4.1 | 5 items, 1 veto item (the order has a reason); details in the "Form scoring items" table below |
| Curve | 2.1 | Attention curve: a small peak per item; the last item is the highest; no plateau longer than 15% of the film in the middle (most likely when all items are the same length) |
| Music role | 2.3 | Bed; a short sound effect as each item enters, rising in pitch item by item; no full stop |
| Intent and recipes | 2.5 | See "Recipe table" below |
| Edit priority | 3.4 | Clarity > rhythm > emotion |
| Screening follow-ups | 4.2 | Which of these items do you remember? |

### Structure

| Part | 30 s | 60 s | 120-180 s (taken as 150 s) |
|---|---|---|---|
| Title: scope + count | 0-3 | 0-5 | 0-8 |
| Items (number + one example + one piece of advice) | 3-24 (3 items, about 7 s each) | 5-50 (5 items, about 9 s each) | 8-135 (7 items, about 18 s each, the last longest) |
| Wrap-up: touch the most important item once more | 24-28 | 50-57 | 135-145 |
| End frame | 28-30 | 57-60 | 145-150 |

The 30-second and 60-second columns come from the survey's short card; for 150 seconds the survey only wrote "7 items", and the seconds were added in this card by dividing evenly across 7 items.

### Form scoring items

| # | Item | 2 points | 1 point | 0 points | Veto |
|---|---|---|---|---|---|
| 1 | The order has a reason | The order has a stated reason (light to heavy, the most expensive last), and the viewer can say it | There is an order, but it is not stated | Arbitrary order | Yes |
| 2 | Each item has an example | Every item has a picture example | Half of them | Text only | |
| 3 | Item count fits the length | 30 s <= 3 items, 60 s <= 5 items, 150 s <= 7 items | 1-2 over | More over | |
| 4 | Rhythm varies | Items are not all the same length, the last is longest; entrance moves are not all the same | Some variation | Every item the same length with the same animation | |
| 5 | The viewer knows which item it is | The number or progress is always visible | Only visible at the start of an item | No numbers | |

## Staging notes

The following was added; the survey has only the technique inside films.

- **First 2 seconds**: the title states the scope and the count directly ("5 traps in a new hire's first week") and does not start with background.
- **Middle**: each item = number + one example + one piece of advice; you can first use a fast-scrolling long list to create "a lot", then slowly stop on one item (`jake11moran-414633`: "Go fast, it's not meant to be read, then land slowly on "managing your desktop"").
- **Peak**: the last item (the most important, the most expensive, the one most people trip on).
- **Ending**: touch the most important item once more, or give an action.
- **Transitions and rhythm**: do not use the same entrance move three times in a row (a rule of brand beat); keep the number fixed in one corner.

## Recipe table

| Shot intent | Recipe card (`knowledge/recipes/`) | HyperFrames (block / component) | Notes |
|---|---|---|---|
| Title (I02 Thesis) | `big-block-title` | — | Number + very large type + two lines of explanation |
| Items appear one by one (I06 List of N points) | `fx-14-stagger`, `fx-13-elastic` | `mk-specs-list` | Left-aligned items slide in line by line, with an emphasis underline |
| Handwritten checklist version | `doodle-draw-on` (to be implemented) | `marker-checklist-card` (component) | Marker title + three checked items |
| Number / progress always visible (I16) | `flat-chrome` (to be implemented) | `state-chip-rail` (component) | A row of status chips, the current one highlighted |
| Scroll a long list fast, then stop on one item | `fx-12-scroll-reveal` | `ticker-takeover` (component) | The scroll locks onto one word, then enlarges into a full-screen title |
| Wrap-up (I15) | `slam-title-period` | — | |

## Usual worlds and engines

- World: flat infographic (`flat-infographic`), brand beat (`brand-beat`, one sound effect per item rising in pitch), hand-drawn whiteboard (`whiteboard-doodle`).
- Engine: HyperFrames native (default).
- Missing: a general "item-by-item verdict" recipe card (a verdict word added at the end of each item sentence).

## Examples from the data

The survey has no entry with this as its main form; below are techniques inside films and objections:

- `jake11moran-414633` (technique inside a film): "Go fast, it's not meant to be read, then land slowly on "managing your desktop""
- `daniel-haida-636937` (objection): "Do not make this a list of five features."
- `howdevelop-733090` (objection): "The goal is a memorable showreel, not a slideshow of feature bullets."
- "Show every feature one by one" as the inner structure of a launch film: `ratheejaisal-154698`, `bilimfili1-459762`, `kmasiff-549880`, `chapi13-131449` and others.

## Anti-patterns

- Every item the same length with the same animation.
- No reason for the order of the items.
- Too many items; the viewer cannot remember what item number what said.
- Text only, no examples.

## Difference from first-person monologue

It moves by the order of the items; there is no character.
