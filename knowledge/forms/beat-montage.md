---
title: "Form card · beat-montage: Beat montage"
date: 2026-11-01T09:22:35+08:00
lastmod: 2026-11-01T09:22:35+08:00
tags: [ai-dlc, reference]
status: draft
---

# beat-montage: Beat montage

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: properties, Stage slots, staging notes, recipe table |

The structure, staging notes, examples and anti-patterns come from the form survey (475 open-source prompts, section 4.14). The other slots are derived from the typical values for group D in the stage definitions. This system has not yet produced a film in this form.

## Properties

| Property | Value |
|---|---|
| Name | Beat montage (beat-montage) |
| Group | D follows the rhythm |
| One line | The viewer watches a run of very short clips cut to music, one image per beat or per bar, and remembers a feeling or a body of work through rhythm and repetition |
| Fits (enterprise scenarios) | Year in review; team promo / recruiting; event highlights; team showcase opener |
| Does not fit | Films where the viewer must take in new information; pure montage longer than 60 seconds (the survey's reading: of the 18 entries in the library, 8 state a duration, and 7 of those 8 are within 30 seconds) |
| Evidence | Some: 18 entries in the library have this as main form (3.8% of 475, 7.3% of 248): MV / music film 9, showreel of works or techniques 6, fast cut 3. A further 70 open-ended prompts (14.7%) give only the genre "showreel"; by genre they belong here, but they carry no staging information |
| Status | Card only |
| Sample films in this system | None (`sample-gallery` is a sample set that shows 16 kinds of motion one after another; it is not a montage cut to beats) |

## Stage slots

| Slot | Used in | This form |
|---|---|---|
| Driver | 1.7, time base of the whole film | Primary: music beat (beat anchor `at_beat`); secondary: picture, lyrics / big type |
| Basic unit | 1.6 | Beat / bar |
| Logline pattern | 1.3 | Slogan + mood. Example (added by us): "What we did together this year", lively, proud |
| Structure | 1.5 | hook -> first section -> breathing room -> climax section -> end card or return to the first frame; seconds are in the "Structure" table below; 1.5 writes the number of bars and the energy (effect intensity) of each section |
| Unit table | 1.6 | Beat sheet. Required for each beat (or bar): which bar and beat; picture (which footage / which shot); big type or lyric (if any); effect intensity (%); whether it is the same shot as the previous beat (it must not be); section (first section / breathing room / climax section) |
| Timing | 1.7 | Beat timing. Composer and Sound Designer: fix the track, BPM and number of bars per section first, and write `tools/beats.json` (`tools/beats.py` is not implemented yet) |
| Form scoring items | 1.8, 4.1 | 5 items, 1 veto item (has a common theme); details in the "Form scoring items" table below |
| Curve | 2.1 | Energy curve: mark energy 0-5 per bar; first section 40-70%, climax section 100%, breathing room lowest; a breathing room sits before the climax section as build-up |
| Music role | 2.3 | Main axis, fixed before the picture; full stop 0-1 times, placed before the drop |
| Intent and recipes | 2.5 | See "Recipe table" below |
| Edit priority | 3.4 | Rhythm > energy > legibility; hard cuts on the beat, the first beat of a bar is strongest |
| Screening follow-ups | 4.2 | Which moment did you want to see again? |

### Structure

| Section | 30 s | 60 s | 120-180 s (taken as 150 s) |
|---|---|---|---|
| Hook: the strongest picture or the largest type | 0-2 | 0-4 | 0-10 |
| First section (effect intensity about 40-70%) | 2-14 | 4-25 | 10-60 |
| Breathing room: a quiet picture | - | 25-30 | 60-75 |
| Climax section (chorus / drop, effect 100%) | 14-26 | 30-52 | 75-135 |
| End card, or return to the first frame | 26-30 | 52-60 | 135-150 |

The 60-second column takes its sections and effect intensity from `pound75423-464968`. The 150-second column is an extrapolation, and it exceeds the 60 seconds given under "Does not fit" above; if you use it, change the section or insert another form in the middle.

### Form scoring items

| # | Item | 2 points | 1 point | 0 points | Veto |
|---|---|---|---|---|---|
| 1 | Has a common theme | All clips belong to one theme (a year, a team, a body of work) and the viewer can say what it is | Most do | A string of showing off, with no common theme | Yes |
| 2 | One change per beat, no repeats | Cuts land on the beat; two adjacent beats never use the same shot | One or two lapses | Many | |
| 3 | Effect intensity follows the section | First section 40-70%, climax section 100%, breathing room quiet | There are sections, but the intensity is not separated | Full intensity throughout (white flash and screen shake on every beat) | |
| 4 | Has breathing room | A 60-second film has at least one quiet picture of 3-5 seconds | Has one, but under 3 seconds | None | |
| 5 | Footage and music are licensed | Source and license are written for every piece of footage and for the score | Some still to be checked | Not resolved | |

## Staging notes

- **First 2 seconds**: the strongest picture; when there are lyrics, the opening words are big (`anjmaxx-459455`).
- **Middle**: two adjacent beats never use the same shot (`pound75423-464968`); effect intensity follows the section; low-energy sections get quiet pictures so the viewer can "catch a breath".
- **Climax**: the chorus or the drop.
- **Ending**: an end card, or a last frame that equals the first frame so the film loops.
- **Transitions and rhythm**: hard cuts on the beat plus white flash, the first beat of a bar is strongest; vary the lyric size, sometimes like subtitles and sometimes filling the screen (`anjmaxx-459455`); there is no need to draw the literal meaning of every lyric line (`doubleunplussed-181894`).

## Recipe table

| Shot intent | Recipe card (`knowledge/recipes/`) | HyperFrames (block / component) | Notes |
|---|---|---|---|
| Beat-synced speed change, freeze, hard cut (new intent: beat section) | Missing | `beat-freeze-cut` | |
| Flash transition | Missing | `editorial-flash-overlay` | Neutral warm flash layer, seek-safe |
| Footage grid | `fx-14-stagger` | `mk-placeholder-grid` | 2 / 3 / 4-up grid, staggered entrance |
| A hit on the heavy beat | Missing | `beat-accent` (component) | Impact flash + slight scale on the subject |
| Big type / lyrics | `big-block-title` | `caption-kinetic-slam` (component) | One full-screen word at a time, entrance direction alternates |
| Collage freeze | Missing | `freeze-frame-dressing` | Paper, tape and flash decoration on a frozen frame |
| End card (I15) | `slam-title-period` | - | |

## Usual worlds and engines

- Worlds: brand rhythm (the 120 BPM beat-point rule of `brand-beat`); common in the library: psychedelic glitch (`pound75423-464968`), paper feel + K-pop (`anabology-491441`, `anjmaxx-459455`), ballpoint sketch + collage (`paranoidamerica-686717`), demoscene (`gandamu-ml-220530`).
- Engine: HyperFrames native (default; the registry has 23 beat / music-driven blocks when grouped roughly by form). HyperFrames ships a "music -> cut to the beat" workflow, `/music-to-video` (see the workflow list in each project's `CLAUDE.md`).
- Missing: a footage clip library; MV section rules (survey section 7).

## Examples from the data

- `pound75423-464968` (Japanese prompt, translated): "Switch the cut every beat."; "Do not use the same pose on two adjacent beats."; "Where the energy is low, use a scene image or a quiet cut to let the viewer catch a breath."
- `anjmaxx-459455`: "sometimes I think lyrics will just appear more like subtitles, and then other times they're going to be really present and really big"
- `doubleunplussed-181894`: "Don't feel the need to represent everything in the lyrics literally"
- `lukasersil-726495`: "Showcase a wide range of advanced techniques"
- `iammukeshm-421585`: "a cool 30-second motion graphic that introduces me as a developer and content creator"

## Anti-patterns

- No common theme between the clips; just a string of showing off.
- White flash and screen shake on every beat.
- Music copyright not resolved.
- Too long; the viewer tires around second 40 (the survey's reading, not tested).

## Difference from first-person monologue

It runs on the rhythm of music and picture, not on language.
