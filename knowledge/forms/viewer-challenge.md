---
title: "Form card · viewer-challenge: Viewer challenge / quiz"
date: 2026-11-01T09:22:35+08:00
lastmod: 2026-11-01T09:22:35+08:00
tags: [ai-dlc, reference]
status: draft
---

# viewer-challenge: Viewer challenge / quiz [weak evidence]

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: properties, Stage slots, staging notes, recipe table; evidence is weak, and each part we added is marked |

**Evidence is weak; what we added**: 0 entries in the library have this as main form, and about 6 open with a question or speak directly to the viewer; the form survey (475 open-source prompts, section 5.2) gave only a short card. The 60-second structure (3 questions, each 4 + 4 + 4 + 6 seconds) comes from the survey's short card. The seconds in the 30-second and 150-second columns, the staging notes, the form scoring items, the unit table, the timing, the curve, the music role and the recipe table were added by us from the stage definitions and common sense.

## Properties

| Property | Value |
|---|---|
| Name | Viewer challenge / quiz (viewer-challenge) |
| Group | D follows the rhythm |
| One line | The screen asks the viewer a question directly, pauses a few seconds so people can think, then reveals the answer and the reason |
| Fits (enterprise scenarios) | Security / compliance reminders ("what is wrong with this email"); a pre-test at the start of training; event interaction |
| Does not fit | Questions that no viewer would get wrong; making a complete argument |
| Evidence | Weak: 0 entries in the library have this as main form; about 6 open with a question |
| Status | Card only |
| Sample films in this system | None |

## Stage slots

| Slot | Used in | This form |
|---|---|---|
| Driver | 1.7, time base of the whole film | Primary: the on-screen question + the pause (unit anchor `at_unit`, or beat anchor); secondary: narration |
| Basic unit | 1.6 | Question |
| Logline pattern | 1.3 | A question from a work situation + how most people would answer + the correct answer and why. Example (added by us): What is wrong with this password-reset email from "IT"? Most people look at the sender name; the answer is in the domain of the link |
| Structure | 1.5 | Each question = question -> countdown -> reveal -> reason; at the end wrap-up -> last frame; seconds are in the "Structure" table below; 1.5 writes the knowledge point each question tests and the difficulty order |
| Unit table | 1.6 | Information card (question version; this form is in group D, but the unit is the question, so the information card is used). Required for each question: the question (the question on screen, <= 12 words); options (2-4) or the thing to find; pause (countdown seconds); answer; reason (one sentence + evidence on screen); which knowledge point it tests; what most people are expected to answer |
| Timing | 1.7 | Reading timing. Screenwriter: time to read the question + 3-5 seconds countdown + reveal + reason (at 3 words per second, >= 2.5 seconds); when there is narration, read-through timing. Voice Director: no narration during the countdown |
| Form scoring items | 1.8, 4.1 | 5 items, 1 veto item (the reveal gives a reason); details in the "Form scoring items" table below |
| Curve | 2.1 | Attention curve (not the energy curve): one rise and fall per question (question appears -> countdown rises -> reveal peaks -> reason falls back); the question "most people get wrong" is the highest point of the film |
| Music role | 2.3 | Underlay + countdown sound effect (ticking), one accent hit on the reveal; pull out the groove during the countdown; no separate full stop (the countdown is the pause) |
| Intent and recipes | 2.5 | See "Recipe table" below |
| Edit priority | 3.4 | Legibility > rhythm > energy (the question and the answer must be fully readable) |
| Screening follow-ups | 4.2 | Which question did you get wrong? |

### Structure

| Section | 30 s (1 question) | 60 s (3 questions) | 120-180 s (taken as 150 s, 5 questions) |
|---|---|---|---|
| Opening: go straight to the first question, or one line "what would you do" | 0-2 | - | 0-5 |
| Each question: the question | 2-7 | 4 s | 5 s |
| Each question: countdown | 7-12 | 4 s | 5 s |
| Each question: reveal | 12-16 | 4 s | 4 s |
| Each question: reason | 16-25 | 6 s | 11 s |
| All questions together | 2-25 | 0-54 (18 s each) | 5-130 (25 s each; put "the question most people get wrong" at the 3rd or 4th, with a longer reason) |
| Wrap-up: one action or one sentence | 25-27 | 54-57 | 130-145 |
| Last frame | 27-30 | 57-60 | 145-150 |

The 60-second column comes from the survey's short card; the seconds in the 30-second and 150-second columns were added by this card.

### Form scoring items

| # | Item | 2 points | 1 point | 0 points | Veto |
|---|---|---|---|---|---|
| 1 | The reveal gives a reason | After each reveal a reason is given, with evidence on screen (circle the link, mark that line) | The reason is one sentence, with no evidence | Only the answer | Yes |
| 2 | Right difficulty | At least one question most people will get wrong; no question makes people feel treated like children | All somewhat easy or all somewhat hard | The questions are too simple | |
| 3 | Enough pause to think | 3-5 seconds per question, countdown visible | Only about 2 seconds | No pause | |
| 4 | Questions come from work situations | Each question is something the viewer meets at work (an email, a configuration, a message) | Some are | Abstract knowledge quiz | |
| 5 | Speaks directly to the viewer | Picture and narration use "you"; the question is asked of the viewer | Mixed | Explains the question in the third person | |

## Staging notes

What follows is what we added; the library only has in-film techniques from openings that ask a question.

- **First 2 seconds**: go straight to the first question, or one line "what would you do"; opening questions in the library: `howdevelop-733090` "What can one AI API become?", `techhalla-498547` "STOP SCROLLING".
- **Middle**: difficulty goes from easy to hard; insert one "question most people get wrong" in the middle.
- **Climax**: the reveal of the question most people get wrong.
- **Ending**: one concrete action ("next time you get this kind of email, look at the link domain first"), not just a total score.
- **Transitions and rhythm**: make the countdown visible (a ring, numbers); at the reveal the other elements fold away, leaving only the answer and the evidence.

## Recipe table

| Shot intent | Recipe card (`knowledge/recipes/`) | HyperFrames (block / component) | Notes |
|---|---|---|---|
| Question on screen (I01) | `fx-08-typewriter` | `typed-prompt` (component) | The question is typed out at a human pace |
| Countdown | Missing | `conic-progress-ring` (component) | The ring and the number in the middle run together |
| Circle the place to look at | Missing | `hw-callout-circle` (component), `yt-circle-pointer` (component) | A hand-drawn ellipse around the target; a circled callout with a small countdown tag |
| Reveal: right / wrong (I07, I13) | `fx-13-elastic`, `fx-01-edge-glow` | `success-check` (component) | The correct option lights its edge or gets a check mark with a bounce |
| Reason (I05) | `fx-15-lift` | - | The named item floats up, the rest dim |

## Usual worlds and engines

- Worlds: flat infographic (`flat-infographic`), hand-drawn whiteboard (`whiteboard-doodle`); for situation questions such as "what do you reply at this point", use scene pictures of the realistic drama world (`realistic-drama`); security topics can borrow the dark stage of the keynote world (`launch-keynote`).
- Engine: HyperFrames native (default).

## Examples from the data

No entry in the library has this as main form; those that open with a question or speak directly to the viewer:

- `howdevelop-733090`: "What can one AI API become?"
- `verbove-268381`: "“is this you?”" in the interface
- `techhalla-498547`: "STOP SCROLLING"
- `retropunkai-277590`: "and guess who is attending? We are!"
- `x4b47x-034026`: the topic "What makes a place feel like home?"
- `jake11moran-414633`: a question mark pops up after the list stops.

## Anti-patterns

- Questions too simple; the viewer feels treated like a child.
- Pause too short, no time to think.
- No reason given after the reveal.
- Abstract knowledge questions unrelated to the viewer's work.

## Difference from first-person monologue

The viewer is the one answering, and the film speaks to them; they are not listening to someone else's inner voice.
