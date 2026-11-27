---
title: "Form card · launch-reveal: Launch reveal"
date: 2026-11-01T09:22:35+08:00
lastmod: 2026-11-01T09:22:35+08:00
tags: [ai-dlc, reference]
status: draft
---

# launch-reveal: Launch reveal

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: properties, Stage slots, staging notes, recipe table; registered sample film `sample-agent-30s` |

The structure, staging notes, examples and anti-patterns come from the form survey (475 open-source prompts, section 4.12). The other slots are written from the typical values for group D in the stage definitions and from what was measured on `sample-agent-30s`.

## Properties

| Property | Value |
|---|---|
| Name | Launch reveal (launch-reveal) |
| Group | D follows the rhythm |
| One line | The viewer is hooked by a question or an image, then watches a product / capability appear one item at a time, and finally the name and a slogan land |
| Fits (enterprise scenarios) | New product / new capability / methodology launch; opener for a quarterly kickoff; project go-live announcement |
| Does not fit | Explaining how something works; explaining root causes and problems (it would look overblown) |
| Evidence | Strong: 129 entries in the library have this as main form (27.2% of 475, 52.0% of 248), the largest class in the library; 46 of them have only the original post text, and 8 are the same SaaS launch template |
| Status | Has sample film: `sample-agent-30s` is registered in the portfolio as a sample film (whether the user picked it is still to be checked; once confirmed it becomes sign-off and this card becomes Verified) |
| Sample films in this system | `sample-agent-30s` (30.0 seconds, brand beat, 120 BPM, no narration: question opener -> six steps of 3 seconds each -> flywheel -> title slam). `vdlc-hf-keynote` uses the keynote world, but its form is first-person monologue, so it is not a sample film of this form |

## Stage slots

| Slot | Used in | This form |
|---|---|---|
| Driver | 1.7, time base of the whole film | Primary: music beat + on-screen text (beat anchor `at_beat`); secondary: product picture / interface; little or no narration |
| Basic unit | 1.6 | Beat / shot (one idea per shot) |
| Logline pattern | 1.3 | Name + one capability + for whom. Example (`sample-agent-30s`): Agent-DLC, six steps that let an agent prototype go live with confidence, for teams that already have a prototype |
| Structure | 1.5 | hook -> why it matters -> lead established + capabilities appear one by one -> peak / unveiling -> end card hold; seconds are in the "Structure" table below; 1.5 writes the number of bars and the energy of each section |
| Unit table | 1.6 | Beat sheet. Required for each beat (or bar): which bar and beat; what text is on screen (<= 4 words); what event happens (product picture, what feature the transition demonstrates); energy 0-5; sound effect; whether it is one of the four reveal steps (set-up / build-up / burst / settle) |
| Timing | 1.7 | Beat timing. Composer and Sound Designer: fix BPM, beats per bar and bars per section, and write `tools/beats.json` (`tools/beats.py` is not implemented yet; until then the numbers were worked out by hand and written into `docs/1.7-timing.md`). `sample-agent-30s`: 120 BPM, 1 bar = 4 beats = 2 seconds, 60 beats in the whole film |
| Form scoring items | 1.8, 4.1 | 5 items, 1 veto item (organized as one story); details in the "Form scoring items" table below |
| Curve | 2.1 | Energy curve: mark energy 0-5 per bar; a build-up before the reveal (energy first drops, then rises); keep one stillness in the film; peak at 75-90%; the end card energy falls back but the picture holds. `sample-agent-30s`: everything is silent for one beat at 25.5 seconds, and a heavy hit lands at 26.0 seconds (at 87%) |
| Music role | 2.3 | Main axis, fixed before the picture (1.7 has fixed the beat grid; 2.3 fixes the instrumentation and the texture of each section); full stop 1 time, placed one beat before the reveal |
| Intent and recipes | 2.5 | See "Recipe table" below |
| Edit priority | 3.4 | Rhythm > energy > legibility; cuts land on the beat, transitions <= half a beat (each transition in `sample-agent-30s` is 0.3 seconds) |
| Screening follow-ups | 4.2 | Which moment did you want to see again? |

### Structure

| Section | 30 s | 60 s | 120-180 s (taken as 150 s) |
|---|---|---|---|
| Hook: a question, an odd picture, one dot in a black screen | 0-2 | 0-5 | 0-10 |
| Why it matters / today's pain | 2-8 | 5-15 | 10-30 |
| Lead established + capabilities appear one by one (one idea each, the transition is the demonstration) | 8-22 (3 of them) | 15-45 (4-5 of them) | 30-120 (3 sections, each = problem -> demo -> one number) |
| Peak / unveiling: drop, wordmark lands | 22-27 | 45-55 | 120-140 |
| End card hold: name + one sentence + where to go | 27-30 | 55-60 | 140-150 |

The 30-second column takes the four-part story of `aschapmann-724497`; the 15-second reference is `howdevelop-733090` (hook 0-2, four capabilities 2-11.5, unveiling 11.5-15). Measured on `sample-agent-30s`: opening 0-4 (8 beats) / six steps 4-22 (36 beats) / flywheel 22-26 (8 beats) / closing 26-30 (8 beats); it has no "why it matters" section, and the opening question goes straight into the six steps. The 150-second column is an extrapolation.

### Form scoring items

| # | Item | 2 points | 1 point | 0 points | Veto |
|---|---|---|---|---|---|
| 1 | Organized as one story | Sections run "why it matters -> today's pain -> how it is solved -> what you get"; remove one and it breaks | There is a story, but the middle is a feature list | A feature-list slide deck | Yes |
| 2 | An event on every beat | In the first 16 beats every beat has an event landing, after that at least one every two beats; events land on the beat | 1-2 places where a bar passes empty | Many empty beats, or events do not land on the beat | |
| 3 | Four reveal steps | set-up -> build-up (about 1 second) -> burst (aligned with the drop) -> settle and hold | One step missing | The logo simply appears | |
| 4 | The transition is the demonstration | Most transitions demonstrate a feature themselves; the next picture grows out of the previous one | Half of them | One card swapped for another | |
| 5 | Opening and end card | The first product picture comes no later than 2 seconds, no logo intro; after the wordmark lands it holds long enough to read (name + one sentence + where to go) | One missing | Both missing | |

## Staging notes

- **First 2 seconds**: the first 1.5 seconds must already look good, the first product picture comes no later than 2 seconds, and there is no 5-second logo intro (`daniel-haida-636937`).
- **Middle**: each transition itself demonstrates a feature (`howdevelop-733090`); the next picture grows out of the previous one; write the whole as one story, not as a feature list (`aschapmann-724497`, `daniel-haida-636937`).
- **Climax**: the music's drop and the unveiling are aligned (`twoclipping-000267`: a circle opens out of the button into a dark scene).
- **Ending**: after the wordmark lands, hold long enough to read (`howdevelop-733090`: "Hold the final frame long enough to read it.").
- **Transitions and rhythm**: a 120 BPM grid is the most common; the first version's tempo is almost always too fast (a taboo in the `launch-keynote` world; the rework note for `sachaarbonel-673648` was "a bit too fast and bumpy").

## Recipe table

| Shot intent | Recipe card (`knowledge/recipes/`) | HyperFrames (block / component) | Notes |
|---|---|---|---|
| Hook / thesis (I01, I02) | `fx-05-scramble`, `big-block-title` | - | `big-block-title` comes from `sample-agent-30s` |
| Lead established (I03) | `fx-02-spotlight` | `ui-3d-reveal` | Perspective 3D reveal of interface elements |
| Capabilities appear one by one (I06) | `fx-15-lift`, `fx-03-tilt`, `fx-14-stagger` | `orbit-card` | One feature card circles a dot-matrix sphere |
| Beat-synced freeze, hard cut | Missing | `beat-freeze-cut` | Speed change on the beat, freeze frame, hard cut |
| White-flash transition | Missing | `flash-through-white` | Shader white-flash crossfade |
| Number (I07) | `fx-11-digit-roll` | - | |
| Shimmer sweep, calling out a recommendation (I04) | `fx-10-shimmer`, `fx-01-edge-glow` | - | At most one shimmer sweep per shot |
| Unveiling / wordmark lands (I14, I15) | `slam-title-period` | `extruded-logo`, `logo-outro` | 3D letters flip up one by one; logo assembles + tagline + link |

## Usual worlds and engines

- Worlds: keynote (`launch-keynote`), brand beat (`brand-beat`, sample film `sample-agent-30s`); the library also has graphite ground (`howdevelop-733090`), deep blue + gold (`daniel-haida-636937`), light minimal + one accent color (`twoclipping-000267`), liquid glass (`twoclipping-496100`), paper canvas + marker + large kinetic type (`ik-builds-585923`), retro CRT (`johnsavage-ai-427263`).
- Engine: HyperFrames native (default; the registry has 75 launch-reveal / product-showcase blocks when grouped roughly by form). The 13 sub-compositions and 5 shader transitions of `vdlc-hf-keynote` can serve as a project reference (different form).

## Examples from the data

- `howdevelop-733090`: "On-screen: “What can one AI API become?”"; "Every transition should visually demonstrate a feature, rather than simply replace one title card with another."
- `daniel-haida-636937`: "The first meaningful product moment should happen by ~2 seconds. No five-second logo intro."; "I would rather have: 3 extraordinary visual moments than 10 mediocre feature animations."
- `twoclipping-000267`: "Bar 1: the hook lands word by word on the beats."; "The drop: a circle opens out of the button into a dark scene."
- `aschapmann-724497`: "keep each scene on screen long enough to read"
- `viktoroddy-402509`: "just hit 1 million monthly visitors after 8 months after launch."

## Anti-patterns

- A feature-list slide deck (the counter-example in `daniel-haida-636937`: "five screenshots sliding around").
- A 5-second logo intro.
- A different effect for every feature, 20 kinds of motion in one film.
- Tempo too fast.
- Overstating: calling a release candidate the final release, or a planned feature a shipped one (`howdevelop-733090`: "Do not call it a stable v1 release.").

## Difference from first-person monologue

The viewer watches a product appear, not a person change.
