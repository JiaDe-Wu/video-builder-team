---
title: "Form card · dialogue-sketch: Multi-character sketch"
date: 2026-11-01T09:22:35+08:00
lastmod: 2026-11-01T09:22:35+08:00
tags: [ai-dlc, reference]
status: draft
---

# dialogue-sketch: Multi-character sketch [weak evidence]

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: properties, Stage slots, staging notes, recipe table; evidence is weak, and each filled-in part is marked |

**Evidence is weak; which parts were filled in**: of the 3 main-form prompts in the survey, none writes out any dialogue; all are action conflicts. The structure and staging notes rest mainly, as in the form survey (section 4.3), on the scene rules of the realistic drama world and on common sense. This card's form scoring items, the "dialogue turns" field of the unit table, and the timing for two-voice recording were filled in from the group A typical values in the stage definitions (chapter 0, section 3) and from common sense; none has been verified in a finished film.

## Properties

| Property | Value |
|---|---|
| Name | Multi-character sketch (dialogue-sketch) |
| Group | A follows the person |
| One line | Like a bystander watching two or three people talk or interact back and forth in one scene; the conflict is between people |
| Fits (enterprise scenarios) | Customer-meeting practice; sales-conversation demonstrations; cross-team handoff quarrels; compliance scenarios ("what do you say at this point?") |
| Does not fit | Pure concept explanation; launches |
| Evidence | Weak: main form in 3 prompts of the survey (0.6% of 475, 1.2% of 248), plus 2 as a technique inside films; none of the 3 has dialogue |
| Status | Card only |
| Sample films in this system | None |

## Stage slots

| Slot | Used in | This form |
|---|---|---|
| Driver | 1.7, the time base of the whole film | Primary: dialogue (two or three people going back and forth, sentence anchor `at_line`); secondary: character action, subtitles |
| Basic unit | 1.6 | Scene + dialogue turn (one question and one answer count as one turn) |
| Logline pattern | 1.3 | Who and who + on what occasion + which line they get stuck on + how the situation changes once the answer changes. Example (filled in): a customer asks the SA "after go-live, how do you know it has not gotten worse?"; the first time the SA can only talk about features, the second time he brings out an evaluation report |
| Structure | 1.5 | Cold open with one line -> back and forth that escalates -> stuck -> the same scene once more -> end on one line -> last frame; seconds are in the "Structure" table below |
| Unit table | 1.6 | Scene card (dialogue version). Every turn fills in: where; who and who (at most two people in one shot); who asks and who answers in this turn; the lines (no more than two sentences per person per turn); how the situation changes (tighter / eased); whom the reaction shot goes to; whether an action can replace the line |
| Timing | 1.7 | Read-through timing, led by the Voice Director: one voice per character, record the whole passage once; interruptions and pauses between lines go into `gap`. Missing: a workflow for two-voice recording (`tools/tts.py` currently has one default voice per film; a single line can change `speaker`) |
| Form scoring items | 1.8, 4.1 | 5 items, 1 veto item (the situation changes every turn); details in the "Form scoring items" table below |
| Curve | 2.1 | Emotion curve (the tension between the two people): tightest at "stuck", loosest after the answer in the second pass; the start of the second pass first returns to the tension of the first pass |
| Music role | 2.3 | Bed, very light, almost inaudible during dialogue; 0–1 full stops, placed at the moment of getting stuck (leave only room tone) |
| Intent and recipes | 2.5 | See "Recipe table" below |
| Edit priority | 3.4 | Emotion > story > rhythm; show the person speaking first, and give the reaction shot after the key line |
| Screening follow-ups | 4.2 | Which line have you heard or said at work? |

### Structure

| Section | 30 s | 60 s | 120–180 s (taken as 150 s) |
|---|---|---|---|
| Cold open: one line throws out the problem | 0–4 | 0–8 | 0–15 |
| Back and forth, the situation escalates | 4–16 | 8–30 | 15–70 |
| Stuck / consequence | — | 30–38 | 70–90 |
| A different answer: the same scene once more | 16–24 | 38–50 | 90–130 |
| End on one line | 24–27 | 50–57 | 130–145 |
| Last frame | 27–30 | 57–60 | 145–150 |

All of it is extrapolated from common sense; there is no survey data behind it.

### Form scoring items

| # | Item | 2 points | 1 point | 0 points | Veto |
|---|---|---|---|---|---|
| 1 | The situation changes every turn | Every turn changes the situation (the question gets harder, the answer drifts further), and it can be pointed to in a line | One turn stands still | Two or more turns stand still | Yes |
| 2 | The lines sound like people talking | Spoken, short, no more than two sentences per person per turn, nobody recites a definition | Occasional long sentences or manual-style sentences | Characters give long speeches in turn, or recite definitions at each other | |
| 3 | The "wrong" side is believable | The viewer thinks "I would have answered that way too" | A bit dim, but not too much | A straw man; the viewer does not identify | |
| 4 | The difference in the second pass is visible | The same scene replayed, the difference lies in one line or one object, seen at a glance | The difference needs narration to explain | No contrast | |
| 5 | You can tell who is who | Two or three people, a job-title or name bar at the first appearance, and the viewer can tell them apart | One place of confusion | More than three people, or they cannot be told apart | |

## Staging notes

- **First 2 seconds**: start from one line or one question; do not introduce the characters first.
- **Middle progression**: every turn changes the situation (the question gets harder, the answer drifts further); shot/reverse-shot cuts between two camera positions (`alexwtlf-981005`: 25 seconds with seven cuts between two camera positions).
- **Climax**: one line changes the relationship or the situation between the two.
- **Ending**: the same scene once more, and this time it is different.
- **Transitions and pace**: at most two people in one shot, one speaking and one reacting (the scene rule of the realistic drama world).

## Recipe table

| Shot intent | Recipe card (`knowledge/recipes/`) | HyperFrames (block / component) | Notes |
|---|---|---|---|
| Character entrance (I03) | `sprite-entrance-nameplate` (to be implemented, realistic drama) | `lt-clean-bar` | Lower-third name bar, used only at the character's first appearance |
| Dialogue shown as messages (chat-interface version) | Missing | `thread-message-stack` | An editable back-and-forth message stack |
| Shot/reverse shot / switching focus | Missing: a two-camera switching card | `focus-swap` (component) | With two people side by side, one steps back and dims, the other comes forward |
| Stuck (I10 Pause and silence) | Missing: a general card for "the question lands and the picture sinks" | `push-in` (component) | One slow push-in toward the person who cannot answer |
| End on one line (I14) | `big-block-title` (brand rhythm / launch event) | `titlecard-calm` (component) | In the realistic world `titlecard-calm` is more restrained |
| Second pass: the same scene with a different answer (I15 return to the opening) | Missing: a general card for a second pass of the same composition | — | |

## Usual worlds and engines

- World: realistic drama (`realistic-drama`, asset library of 64 characters); flat figures (the round-head half-length avatars of `flat-infographic`); the survey also has pixel art and anime style (`ishuagra02-922825`); for dialogue shown as chat messages see `screen-story.md`.
- Engine: HyperFrames native (default); realistic standing figures use `<img>` with `data-asset`; per-pixel effects such as cut-out edge treatment are made as one layer with `kit/kit.js`.
- Missing: dialogue writing rules; two-voice recording (survey section 7).

## Examples from the data

- `alexwtlf-981005`: "25 seconds, seven cuts between two camera positions"; "she hammers the glass and screams to make him turn, and he answers with a heart"
- `xanderwow-a-597063`: "Must have a clear winner between the two."
- `ishuagra02-922825`: "featuring Claude and ChatGPT having a ruthless battle"
- `redpersongpt-284430` (technique inside a film): "Mimicly is a chat mockup maker for screenshots, text stories, and dialogue videos."

## Anti-patterns

- The lines read like a manual, with characters reciting definitions at each other.
- Each person takes a turn at a long speech, which is a monologue in a different costume.
- The person giving the "wrong example" is so dim that the viewer does not identify.
- Too many characters; the viewer cannot remember who is who.

## Difference from first-person monologue

Information goes back and forth between people; the viewer hears a conversation, not one person's inner words.
