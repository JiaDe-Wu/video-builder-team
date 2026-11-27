---
title: "Form card · talking-head-plus: Talking head plus graphics"
date: 2026-11-01T09:22:35+08:00
lastmod: 2026-11-01T09:22:35+08:00
tags: [ai-dlc, reference]
status: draft
---

# talking-head-plus: Talking head plus graphics [weak evidence]

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: properties, Stage slots, staging notes, recipe table; evidence is weak, and each filled-in part is marked |

**Evidence is weak; which parts were filled in**: the survey has 4 main-form prompts, 3 of which have only the original post text; almost all usable detail comes from one prompt (`stokebuilder-356793`). The structure was arranged by common sense in the form survey (section 4.4); this card's form scoring items, unit table, curve type and music role were filled in from the stage definitions (chapter 0, section 3) and common sense, and have not been verified in a finished film.

## Properties

| Property | Value |
|---|---|
| Name | Talking head plus graphics (talking-head-plus) |
| Group | A follows the person |
| One line | One person (real or virtual) talks to the camera; at the key points it cuts to a full-screen diagram and the person shrinks into a picture-in-picture in the corner |
| Fits (enterprise scenarios) | Executive speeches; expert talks; customer testimonials; internal podcasts; clips cut from a lecturer's course |
| Does not fit | When there is no usable footage of a person; one person talking for 5 minutes with no graphic cards |
| Evidence | Weak: main form in 4 prompts of the survey (0.8% of 475, 1.6% of 248), 3 of which have only the original post text; plus 1 as a technique inside a film |
| Status | Card only |
| Sample films in this system | None |

## Stage slots

| Slot | Used in | This form |
|---|---|---|
| Driver | 1.7, the time base of the whole film | Primary: talking head (speaking to the audience, second person); secondary: graphic cards, subtitles |
| Basic unit | 1.6 | Talking segment + graphic-card insertion point |
| Logline pattern | 1.3 | Who (job) + what they say to the audience + what proves it (the most important graphic card). Example (filled in): a TAM explains why an evaluation set must be written before go-live, with one card as evidence, "error-rate curve in the two weeks after go-live" |
| Structure | 1.5 | The person starts speaking -> graphic cards interleaved (the person in a corner picture-in-picture) -> the person closes + one line -> last frame; seconds are in the "Structure" table below |
| Unit table | 1.6 | Information card (talking-head version; this form is in group A, but its units are talking segments and graphic cards, so the information card is used). Every segment fills in: the spoken words (or the recording timecode); what question this segment answers; whether a graphic card is inserted; what the card says (as spoken, not rewritten); the word at which the card appears; whether the person is full screen or in picture-in-picture; hold time |
| Timing | 1.7 | Read-through timing, led by the Voice Director. When the material is a recording of a real person, measure the timecode of the original and do not re-record; with TTS + a virtual person, record the whole passage once |
| Form scoring items | 1.8, 4.1 | 5 items, 1 veto item (the graphic cards match the words); details in the "Form scoring items" table below |
| Curve | 2.1 | Attention curve: information density 0–5; a face segment of more than 15 seconds in a row with no graphic card counts as a plateau (a filled-in judgment); the most important graphic card is the high point and is held longest |
| Music role | 2.3 | Bed, at least 15 dB below the voice, or no music; no full stop, replaced by pulling out the groove |
| Intent and recipes | 2.5 | See "Recipe table" below |
| Edit priority | 3.4 | Legibility > story > rhythm; never cut a sentence in half, and jump cuts fall only between sentences |
| Screening follow-ups | 4.2 | Which graphic card made you remember the thing he said? |

### Structure

| Section | 30 s | 60 s | 120–180 s (taken as 150 s) |
|---|---|---|---|
| The person starts speaking: the first sentence is the question or the conclusion | 0–4 | 0–6 | 0–12 |
| Graphic cards interleaved (the person in a corner picture-in-picture) | 4–22 (2 cards) | 6–48 (3–4 cards, 6–10 seconds each, with a few seconds of the face between them) | 12–130 (at least 2 cards per chapter) |
| The person closes + one line | 22–27 | 48–57 | 130–145 |
| Last frame | 27–30 | 57–60 | 145–150 |

### Form scoring items

| # | Item | 2 points | 1 point | 0 points | Veto |
|---|---|---|---|---|---|
| 1 | The graphic cards match the words | Each card appears on the very word that introduces it (±0.5 seconds), and the text on the card is as spoken | It matches, but is 1 second or more late, or the spoken words were rewritten | The card does not match what is being said | Yes |
| 2 | Switching between person and graphic | When the graphic is full screen the person is in the lower-right picture-in-picture; a few seconds of the face are left between two cards | One stretch of full-screen graphic with no person visible | The person is never visible, or the face runs the whole film with no graphic cards | |
| 3 | The first sentence carries information | The first sentence is the question or the conclusion | Small talk in the first 5 seconds | Self-introduction for the first 10 seconds | |
| 4 | The cards are one set | All cards use the same font, colors and entrance | One or two differ | Every card is different | |
| 5 | Subtitles give way | When a card appears the subtitles move aside or change position, with no overlap | Occasional overlap | Frequent overlap | |

## Staging notes

- **First 2 seconds**: the first sentence already carries information; no small talk.
- **Middle progression**: the animation beats in the cards align with the spoken words (`stokebuilder-356793`); when a graphic is full screen the person moves to the lower-right corner in picture-in-picture; leave a few seconds of the face between two cards.
- **Climax**: the most important graphic card, held longest.
- **Ending**: return to the person.
- **Transitions and pace**: the text on the cards is written exactly as spoken, with no invented numbers or quotes; write one common card style first so that all the cards in an episode look like the same show. Do not push in or pull out on the face.

## Recipe table

| Shot intent | Recipe card (`knowledge/recipes/`) | HyperFrames (block / component) | Notes |
|---|---|---|---|
| Name bar (I03) | Missing | `lt-kicker-name` | A lower third with no backing card, suited to sitting on top of real footage |
| Keyword emphasis that follows the talk | Missing | `mk-callout-highlight` | One scalar drives word-by-word emphasis, aligned to the talk |
| Number in a card (I07) | `fx-11-digit-roll` | `mk-progress-stat` | Large number + progress bar + a note on the basis |
| Key points in a card (I06) | `fx-14-stagger` | `mk-specs-list` | Left-aligned points slide in line by line |
| Quote / testimonial (I14) | Missing | `testimonial-card` (component) | The quote appears at reading speed, then the name lands |
| Picture-in-picture | Missing: a picture-in-picture layout card (the person shrinks to the lower right and follows whoever is speaking) | — | |

## Usual worlds and engines

- World: real footage + brand three-color cards; the cards can use the flat infographic (`flat-infographic`); the survey also has halftone, typewriter labels and hand-drawn marks (references in `stokebuilder-356793`).
- Engine: HyperFrames native (default). HyperFrames ships a workflow, `/talking-head-recut`, for "an existing talking-head recording -> overlay graphic cards by transcript" (see the workflow list in each project's `CLAUDE.md`).
- Missing: where the footage of people comes from; the picture-in-picture layout; the card style (survey section 7).

## Examples from the data

- `stokebuilder-356793`: "one of us is in a corner picture-in-picture, bottom-right, following whoever is talking"; "Sync each animation's beats to the spoken words."; "leave a few seconds of faces between graphics"
- `sab8a-475686`: "Cut a raw talking-head clip into a punchy, fun edit with subtitles, graphics and music"
- `qinelke-271655`: "animated a talking sales guy with lip-sync"
- `localjulius-625706`: "create an ad from excerpts of popular podcasts and with it make a story explaining what Audivo does"
- `wani-shola-459278` (technique inside a film): "Show the site's chat answering real questions about my work, with the questions and answers large and bold."

## Anti-patterns

- The graphic card does not match what is being said.
- Full-screen graphics all the way through with no person visible, which makes it an ordinary explainer.
- Subtitles and the text on the cards fight each other.
- Pushing in or pulling out on the face, which interrupts the talk.

## Difference from first-person monologue

A talking head speaks to the audience, outward and in the second person; it is not inner words.
