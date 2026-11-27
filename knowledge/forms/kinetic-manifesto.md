---
title: "Form card · kinetic-manifesto: Manifesto / kinetic type"
date: 2026-11-01T09:22:35+08:00
lastmod: 2026-11-01T09:22:35+08:00
tags: [ai-dlc, reference]
status: draft
---

# kinetic-manifesto: Manifesto / kinetic type

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: properties, Stage slots, staging notes, recipe table |

The structure, staging notes, examples and anti-patterns come from the form survey (475 open-source prompts, section 4.13). The other slots are derived from the typical values for group D in the stage definitions. This system has not yet produced a film in this form.

## Properties

| Property | Value |
|---|---|
| Name | Manifesto / kinetic type (kinetic-manifesto) |
| Group | D follows the rhythm |
| One line | A very short text is read out and the words themselves are the picture: each word comes in on the beat or on the stress, builds a structure, and the last sentence lands |
| Fits (enterprise scenarios) | Culture / values slogan; theme of the year; Leadership Principle campaign; opener to warm up an event; opening or closing section of a longer film |
| Does not fit | Processes, numbers, anything that needs explaining; a whole film longer than 60 seconds |
| Evidence | Some: 7 entries in the library have this as main form (1.5% of 475, 2.8% of 248); of the 7 that state a duration, 6 are 15-20 seconds |
| Status | Card only |
| Sample films in this system | None |

## Stage slots

| Slot | Used in | This form |
|---|---|---|
| Driver | 1.7, time base of the whole film | Primary: on-screen text; secondary: music beat (slogan style) or the rhythm of the speech (speech style); narration optional |
| Basic unit | 1.6 | Phrase (2-6 words) |
| Logline pattern | 1.3 | Slogan + mood. Example (`advait-jayant-712107`): "superintelligence should belong to everyone", firm, open |
| Structure | 1.5 | cold open -> thesis lines (each line changes the picture's structure) -> one beat of stillness -> last line -> end card hold; seconds are in the "Structure" table below; 1.5 writes the number of bars (or pauses) and the energy of each section |
| Unit table | 1.6 | Beat sheet (phrase version). Required for each phrase: which bar (for speech style, which pause); the phrase on screen (2-6 words); what part of the picture's structure this line changes (what role the keyword plays: beam, pillar, platform); typeface (<= 3 in the whole film); energy 0-5 |
| Timing | 1.7 | Slogan style: beat timing. Composer and Sound Designer: 120 BPM, one word lands per beat (`techhalla-498547`). Speech style: when there is narration, read-through timing. Voice Director: lay out cues by phrase, pause and stress; do not force them onto a dance beat (`gdgtify-929495`) |
| Form scoring items | 1.8, 4.1 | 5 items, 1 veto item (the words build a structure); details in the "Form scoring items" table below |
| Curve | 2.1 | Energy curve: mark energy 0-5 per bar (or per line); one moment of complete stillness (energy 0) before the last line; the last line has the highest or steadiest energy |
| Music role | 2.3 | Slogan style: main axis; speech style: music steps back to an underlay and follows the speech; full stop 1 time, which is that one stillness |
| Intent and recipes | 2.5 | See "Recipe table" below |
| Edit priority | 3.4 | Rhythm > energy > legibility |
| Screening follow-ups | 4.2 | At which line, the moment it appeared, did you want to see it again? |

### Structure

| Section | 30 s | 60 s | 120-180 s (taken as 150 s) |
|---|---|---|---|
| Cold open: a command or an odd statement | 0-3 | 0-5 | - |
| Thesis lines: each line changes the picture's structure | 3-18 (3-4 lines) | 5-40 (6-8 lines) | - |
| One beat of stillness: the only moment in the film where everything aligns / stops | 18-20 | 40-43 | - |
| Last line: lands on the structure built before | 20-26 | 43-55 | - |
| End card hold | 26-30 | 55-60 | - |

150 seconds: using this form for the whole film is not recommended (of the 7 entries in the library only 1 goes up to 60 seconds). Use it for the first 20-30 seconds or the last 20 seconds of a 150-second film, with the in-section structure of the 30-second column. 20-second references: `techhalla-498547` cold open 0-2.5 / point A 2.5-6.5 / point B 6.5-10.5 / evidence flash 10.5-14.5 / brand lock 14.5-17.5 / hold 17.5-20; `gdgtify-929495` five lines of 2.5-3.5 seconds each + 2 seconds hold + 2 seconds back to the start.

### Form scoring items

| # | Item | 2 points | 1 point | 0 points | Veto |
|---|---|---|---|---|---|
| 1 | The words build a structure | Each line changes the picture's structure, and the last line stands on what the earlier words built | There is a structure, but the last line does not use it | The words just appear line by line, like subtitles | Yes |
| 2 | Few words | Each group <= 6 words; a 60-second film has <= 8 lines | Slightly over | So many words that it becomes subtitles | |
| 3 | Clear hierarchy | Only one word per screen moves or is the largest | Occasionally two | Every word moves | |
| 4 | One stillness | One moment in the film where everything aligns / stops (>= 0.4 seconds), placed before the last line | There is one, but in the wrong place | None | |
| 5 | The slogan is ours | It would not hold for another organization (it has specific words) | Partly generic | It would hold for anyone | |

## Staging notes

- **First 2 seconds**: a command ("STOP SCROLLING") or a situation ("We were told to wait.").
- **Middle**: each line changes the structure of the picture; give the keywords roles (`gdgtify-929495`: WAIT is the beam, VOICE is the pillar, FLOOR is the platform).
- **Climax**: the first time everything fully aligns and stops (`gdgtify-929495`: "Use a brief stillness to make the change feel earned.").
- **Ending**: the last line stands on what the earlier words built.
- **Transitions and rhythm**: speech style lays out cues by phrase and pause, not forced onto a dance beat (`gdgtify-929495`); slogan style lands one word per beat at 120 BPM (`techhalla-498547`).

## Recipe table

| Shot intent | Recipe card (`knowledge/recipes/`) | HyperFrames (block / component) | Notes |
|---|---|---|---|
| Cold open (I01) | `fx-05-scramble` | `headline-slam` (component) | Heavy headline shrinks into the frame, three frames of light shake on landing, holds |
| Thesis line built word by word (I02) | `big-block-title` | `kinetic-center-build` (component) | Words enter from the right, pushing the whole line left; the last line locks in the center |
| Swap one word in a sentence | Missing | `kinetic-type-swap` (component) | The sentence stays still; the widest word slot rolls through several candidates and stops |
| Keyword gets bolder / emphasized | Missing | `weight-wave` | A wave of font weight travels along the headline |
| Word-wall transition | Missing | `mk-clone-wall-transition` | A wall of words fills the screen, inverts, clears, and the picture below is a hard cut |
| One beat of stillness + last line (I14) | `slam-title-period` | - | Stillness for one beat, then the title slams in |

## Usual worlds and engines

- Worlds: brand beat (`brand-beat`, partly overlapping); the dark, high-contrast ground of the keynote world (`launch-keynote`); the library also has a three-typeface mix of serif + heavy sans + monospace (`gdgtify-929495`), street-poster grid + print misregistration (`techhalla-498547`), TV title sequence (`abhinayguptha-259981`).
- Engine: HyperFrames native (default; the registry has 22 kinetic-typography blocks when grouped roughly by form).
- Missing: rules for laying out cues by phrase; layouts where the words are the structure (survey section 7).

## Examples from the data

- `gdgtify-929495`: "Every line changes the architecture of the frame. The final declaration must stand on something the earlier words physically constructed."; "Do not force the speech onto a dance beat. Use a cue sheet based on phrases, pauses, and emphasis."
- `techhalla-498547`: "1. STOP SCROLLING 2. AI VIDEO ISN’T EXPENSIVE 3. BAD PROMPTING IS 4. WORKFLOWS > WISHES 5. STEAL THE PROMPT"
- `advait-jayant-712107`: "make a 20-second motion graphics manifesto for DreamFort: "superintelligence should belong to everyone"."
- `cboyack-407181`: "create a 15-second video about why we need to end the Fed"

## Anti-patterns

- Too many words, so it turns into subtitles.
- Every word moves, no hierarchy.
- A generic slogan that would hold for any organization.
- More than three typefaces.
- An extra slogan added at the end (`techhalla-498547` explicitly forbids "extra slogans beyond the locked message").

## Difference from first-person monologue

There is no character; the words are a manifesto written on the picture, not someone's inner voice.
