---
title: "Form card · data-story: Data story"
date: 2026-11-01T09:22:35+08:00
lastmod: 2026-11-01T09:22:35+08:00
tags: [ai-dlc, reference]
status: draft
---

# data-story: Data story [weak evidence]

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: properties, Stage slots, staging notes, recipe table; evidence is weak, and the parts that were added are marked one by one |

**Weak evidence, what was added**: only 1 film in the survey has this as its main form (`groundcontrol-230877`, 3 minutes), and about 11 use numbers as a technique within the film. The structure in the form survey (475 open-source prompts, section 4.8) rests mainly on common sense and the flat infographic style (world B); the form scoring items, unit table, curve and music role in this card were added from the typical values of group B in the stage definitions and from common sense. `vdlc-hf-flat` used the HyperFrames `mk-line-graph` (`vdlc-hf-flat/compositions/mk-line-graph.html`), but that film's form was first-person monologue.

## Properties

| Property | Value |
|---|---|
| Name | Data story (data-story) |
| Group | B follows the content |
| One line | A set of numbers appears one by one, gets broken down and compared, and a conclusion is read out at the end |
| Fits (enterprise scenarios) | Opening of a WBR / monthly report; project results; customer case numbers |
| Does not fit | When you do not have reliable numbers |
| Evidence | Weak: 1 film in the survey has this as its main form (0.2% of 475, 0.4% of 248); about 11 films + 1 game use it as a technique within the film |
| Status | Card only |
| Sample films in this system | None |

## Stage slots

| Slot | Used in | This form |
|---|---|---|
| Driver | 1.7, time base of the whole film | Main: data (changes in numbers and charts); secondary: narration or on-screen text |
| Basic unit | 1.6 | Data point (one number + one sentence of "what this means") |
| Logline pattern | 1.3 | A number -> what it means -> so what to do. Example (made up, pattern only, numbers come from 1.4): "Of X projects this quarter, Y are stuck at the same step -> what is stuck is not technology, it is handoff -> next quarter, fix the handoff first" |
| Structure | 1.5 | An unusual big number -> break it down -> compare -> so what (conclusion + basis) -> next step -> end frame; seconds are in the "Structure" table below; 1.5 writes the sub-question each part answers |
| Unit table | 1.6 | Information card (data version). Required per data point: the number (value + unit); the basis (source, time, scope; it can be found in the 1.4 table); what it means (one sentence); what it is compared with (last year / peers / target); graphic (big number / line / bar / dot matrix); dwell (>= 1.5 s after the number settles) |
| Timing | 1.7 | With narration: read-through timing, owned by the Voice Director; without narration: reading timing, owned by the Screenwriter; after each number settles hold >= 1.5 s, and after a chart finishes drawing hold >= 2.5 s |
| Form scoring items | 1.8, 4.1 | 5 items, 1 veto item (a meaning follows each number); details in the "Form scoring items" table below |
| Curve | 2.1 | Attention curve: an unusual big number at the start as the hook; the peak is on the comparison screen; the breakdown part may not go more than 15% of the film without a new number; the conclusion at the end is the landing |
| Music role | 2.3 | Bed; no full stop, and pull the groove out for one beat when the most important number settles |
| Intent and recipes | 2.5 | See "Recipe table" below |
| Edit priority | 3.4 | Clarity > rhythm > emotion |
| Screening follow-ups | 4.2 | Which number do you still remember after watching, and what did it show? |

### Structure

| Part | 30 s | 60 s | 120-180 s (taken as 150 s) |
|---|---|---|---|
| An unusual big number | 0-5 | 0-7 | 0-12 |
| Break it down: what it is made of | 5-13 | 7-25 | 12-60 |
| Compare: with last year, with peers, with the target | 13-21 | 25-40 | 60-100 |
| So what: conclusion + basis | 21-27 | 40-52 | 100-130 |
| Next step | — | 52-57 | 130-145 |
| End frame | 27-30 | 57-60 | 145-150 |

All laid out from common sense and the flat infographic style (world B); no data in the survey supports it.

### Form scoring items

| # | Item | 2 points | 1 point | 0 points | Veto |
|---|---|---|---|---|---|
| 1 | A meaning follows each number | Every number is followed at once by one sentence of "what this means" | One number is not explained | Several numbers piled up with no explanation | Yes |
| 2 | One number per screen | One main number per screen | One screen has two | One screen has several | |
| 3 | Comparisons have a reference | Key numbers are compared with last year / peers / target, and the reference is stated | There is a comparison, but the reference is unclear | Isolated numbers | |
| 4 | The basis is on screen | Every number carries its source and basis in a corner of the frame | The basis is only in the narration | No basis | |
| 5 | The settled value holds | The final value after a number roll holds >= 1.5 s | Holds about 1 s | Does not hold, or the cut comes halfway through the roll | |

Whether the numbers are true or made up belongs to the general item "credibility and red lines" (veto) and is not repeated here.

## Staging notes

- **First 2 seconds**: one number that makes people stop (`viktoroddy-402509`: monthly visits passed 1 million 8 months after launch).
- **Middle**: each number is followed at once by "what this means"; numbers roll and charts draw themselves; one number per screen.
- **Peak**: the comparison (this year against previous years, `groundcontrol-230877`).
- **Ending**: the conclusion + the basis in a corner of the frame.
- **Transitions and rhythm**: use only numbers that have a source; several survey entries explicitly forbid made-up numbers (`ik-builds-585923`, `bilimfili1-459762`); say when something is an estimate (`astrothewizard-618782`).

## Recipe table

| Shot intent | Recipe card (`knowledge/recipes/`) | HyperFrames (block / component) | Notes |
|---|---|---|---|
| Unusual big number (I07 Number reveal) | `fx-11-digit-roll` | `mk-progress-stat` | Big number counting up + progress bar + caption |
| Break it down: components | `fx-14-stagger` | `data-chart` | Bars + lines, staggered entrance, with value labels |
| Compare (I04) | `fx-15-lift` | `bar-chart-race` | Ranking changes over a time series |
| Trend (new intent: chart growth) | Missing: self-drawing chart card (`kit/kit.js` has `K.ui.lineChart`, but there is no card yet) | `mk-line-graph` | One or two lines are drawn, with the value label following the drawing front |
| Counter | Missing | `count-up` (component) | The value eases into place, with a slight scale when it settles |
| Ten times larger, dot matrix | Missing: dot-matrix comparison card (`K.ui.dotMatrix` has no card) | — | |
| Conclusion + basis corner mark (I14) | `big-block-title` | — | Missing: a spec for the basis corner mark |

## Usual worlds and engines

- World: flat infographic (the big numbers and curves of `flat-infographic`); the dark stage big numbers of the launch keynote (`launch-keynote`); the survey also has a monospaced numeral font (`daniel-haida-636937` uses JetBrains Mono) and hand-drawn pencil + slight chromatic aberration (`groundcontrol-230877`).
- Engine: HyperFrames native (default; the registry has 15 data-type blocks by rough grouping by form).
- Missing: a self-drawing chart component, a spec for the basis corner mark (survey section 7).

## Examples from the data

- `groundcontrol-230877`: "Pull some online data to see why it was hot and how it compares to other years."
- `astrothewizard-618782`: "be honest about uncertainty in the estimates"
- `dys-hay-749645`: "the 0–100 timer runs in real time: 3.4 s"
- `viktoroddy-402509`: "just hit 1 million monthly visitors after 8 months after launch."
- `redp314-642106` (a game): "Game 1: dies at 128 Game 497: first 2048 Game 3,915: first 8192"

## Anti-patterns

- Several numbers on one screen.
- Numbers without a basis, or the basis only in the narration and not on screen.
- A chart so complex that the viewer is cut away before understanding it.
- Numbers roll too fast and the final value does not hold.
- Made-up numbers, or an estimate presented as a measurement.

## Difference from first-person monologue

Progress comes from changes in the numbers, not from emotion.
