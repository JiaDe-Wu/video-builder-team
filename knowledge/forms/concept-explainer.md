---
title: "Form card · concept-explainer: Concept explainer"
date: 2026-11-01T09:22:35+08:00
lastmod: 2026-11-01T09:26:08+08:00
tags: [ai-dlc, reference]
status: draft
---

# concept-explainer: Concept explainer

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: properties, Stage slots, staging notes, recipe table |

The structure, staging notes, examples and anti-patterns come from the form survey (475 open-source prompts, section 4.5). The 150-second column is scaled from template C in `../books/short-script-playbook.md`. The other slots are derived from the typical values of group B in the stage definitions; this system has not yet produced a film in this form.

## Properties

| Property | Value |
|---|---|
| Name | Concept explainer (concept-explainer) |
| Group | B follows the content |
| One line | One mechanism is drawn and animated step by step, and each screen answers one question |
| Fits (enterprise scenarios) | Training opening; solution walkthrough; how a new feature works; how a security mechanism works; one component inside an architecture |
| Does not fit | Culture films meant to move people; launches where the goal is a sense of occasion |
| Evidence | Strong: 30 films in the survey have this as their main form (6.3% of 475, 12.1% of 248), 12 of them with only the original post text |
| Status | Verified (`series1-verify-60s` signed off, see `knowledge/portfolio.md`) |
| Sample films in this system | `series1-verify-60s` (60 s, an explainer with a scenario opening: concrete scene -> consequence -> "why does this keep happening?" four root causes -> one line -> handoff as a question; `brand-beat` visuals, canvas-kit) |

## Stage slots

| Slot | Used in | This form |
|---|---|---|
| Driver | 1.7, time base of the whole film | Main: narration or on-screen text (both occur in the survey); secondary: explainer animation, data |
| Basic unit | 1.6 | Screen (one screen, one question) or step |
| Logline pattern | 1.3 | Problem -> method -> result. Example (made up, using the subject of `parkerrex-701462`): why a rate limiter drops requests -> watch how the token bucket fills and leaks -> once you see it, you know which parameter to tune |
| Structure | 1.5 | Opening question -> point 1 -> point 2 -> evidence or example -> answer to the opening question + core line -> call to action -> end frame; seconds are in the "Structure" table below; 1.5 writes the sub-question each part answers |
| Unit table | 1.6 | Information card. Required per screen: which sub-question it answers; what new information it gives (one sentence); what is read on screen (at most 4 words per line); how the mechanism moves (on-screen action); dwell (only needs to be seen, 1-2 s / needs to be understood, >= 2.5 s); the matching narration line (when there is narration) |
| Timing | 1.7 | With narration: read-through timing, owned by the Voice Director; without narration: reading timing, owned by the Screenwriter |
| Form scoring items | 1.8, 4.1 | 5 items, 1 veto item (one new piece of information per screen); details in the "Form scoring items" table below |
| Curve | 2.1 | Attention curve: mark information density and attention 0-5 on each screen; a hook within the first 10%; no plateau longer than 15% of the film; the peak at the most critical step of the mechanism; a landing at the end |
| Music role | 2.3 | Bed (light groove); no full stop, but pull the groove out for 1-2 beats before the critical step |
| Intent and recipes | 2.5 | See "Recipe table" below |
| Edit priority | 3.4 | Clarity > rhythm > emotion |
| Screening follow-ups | 4.2 | On which screen did you learn something new? |

### Structure

| Part | 30 s | 60 s | 120-180 s (taken as 150 s) |
|---|---|---|---|
| Opening question: one concrete scene, no definition first | 0-5 | 0-8 | 0-15 |
| What it is / point 1 | 5-10 | 8-24 | 15-55 |
| How it works / point 2 (3 steps or one mechanism demo) | 10-20 | 24-40 | 55-95 |
| One piece of evidence or an example / point 3 (optional) | 20-25 | 40-48 | 95-125 |
| Answer to the opening question + core line | 25-28 | 48-54 | 125-138 |
| Call to action | — | 54-57 | 138-145 |
| End frame | 28-30 | 57-60 | 145-150 |

The 30-second column takes the five scenes of `alex-prompter-997524`. The number of points is capped by length: 1 for 60 seconds, 2 for 2 minutes, 3 for 3-5 minutes (template C in `../books/short-script-playbook.md`). The 60-second column shows two points because the survey laid it out from the films in the data; cut to the template C cap when you use it.

### Form scoring items

| # | Item | 2 points | 1 point | 0 points | Veto |
|---|---|---|---|---|---|
| 1 | One new piece of information per screen | Each screen answers one question and gives one new piece of information; remove any screen and the viewer knows one thing less | One screen packs two concepts, or repeats the previous one | Two or more screens pack several concepts or idle | Yes |
| 2 | Sub-questions build on each other | The question each screen answers comes from the previous screen (because / so / but) | One jump | A list | |
| 3 | The mechanism moves by itself | The key mechanism is demonstrated in motion (the token bucket really fills and leaks) | Partly static diagrams | Page after page, like a slide deck | |
| 4 | Example before definition | Opens with a concrete scene or an anomaly; definition comes after | Definition and example appear together | Definition first | |
| 5 | Return to the opening question | The ending answers the opening question explicitly | It answers, but not the same question as the opening | No answer | |

## Staging notes

- **First 2 seconds**: an anomaly or a concrete scene raises the question (`linearuncle-971663`: "make it easy to understand, with examples, and make people think").
- **Middle**: let the mechanism move by itself instead of drawing one diagram (`astrothewizard-618782`: a random walk must really be a random walk); give the explanation a small character or a visual joke to hold attention (same entry: "Give the photon a personality.").
- **Peak**: the most critical step of the mechanism (the token bucket overflows, the recursion hits bottom).
- **Ending**: return to the opening question and give the answer.
- **Transitions and rhythm**: transform the same diagram in place or add a layer; avoid replacing the whole screen.

## Recipe table

| Shot intent | Recipe card (`knowledge/recipes/`) | HyperFrames (block / component) | Notes |
|---|---|---|---|
| Opening question / thesis (I01, I02) | `fx-05-scramble`, `big-block-title` | — | The question freezes into keywords |
| Cause chain and process (I05) | `fx-04-scroll-story` | `flowchart`, `hw-pipeline` | Nodes and connectors drawn in turn; `hw-pipeline` is the hand-drawn version |
| The layers of an architecture (new intent: architecture build) | Missing: architecture build card | `exploded-stack` | Isometric layer boards explode apart, one label per layer, then close again |
| List of points (I06) | `fx-14-stagger` | `grid-card-assemble` (component) | Capability cards assemble into a grid one by one |
| One number as evidence (I07) | `fx-11-digit-roll` | `count-up` (component) | Give the basis of the number next to it |
| Small character / visual joke | Missing | `lottie-character-walk` | A flat character walks in and points at a card |
| Chapter (I16) | `flat-chrome` (to be implemented) | — | Progress bar, breadcrumbs, numbered titles |

## Usual worlds and engines

- World: flat infographic (`flat-infographic`), hand-drawn whiteboard (`whiteboard-doodle`, `tak3sh8-441895` in the survey); a world with a cinematic feel also works (the form and the world are chosen separately; see `README.md`). The survey also has Manim-style math animation (`linearuncle-971663`), 3D cutaway (`iniyanai-856596`), picture-book style (`astrothewizard-618782`).
- Engine: HyperFrames native (default; `flowchart` and `exploded-stack` are native blocks). For mechanisms computed frame by frame, such as a true random walk or a particle simulation, build a layer with `kit/kit.js`.

## Examples from the data

- `parkerrex-701462`: "explain a token bucket rate limiter, canvas only, no libraries, every frame a pure function of time"
- `emollick-019567`: "every explanation about recursion has a radically different video style"
- `astrothewizard-618782`: "the random walk should be an actual random walk, not a drawing of one"; "be honest about uncertainty in the estimates"
- `mattbean-917572`: "steps are: 1. connect your agent 2. your agent fills out your listing and sets up redemption 3. go live!"
- `alex-prompter-997524`: "5 scenes. The customer's problem, what I do, how it works in 3 steps, one proof point, and my name at the end."

## Anti-patterns

- Three concepts on one screen.
- Definition first, example after.
- The visuals are only illustrations of the narration, page after page, like a slide deck.
- Numbers without a stated basis.
- The same entrance animation on every screen.

## Difference from first-person monologue

The protagonist is a mechanism, not one person's inner path.
