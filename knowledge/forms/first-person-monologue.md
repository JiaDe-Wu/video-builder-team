---
title: "Form card · first-person-monologue: First-person monologue"
date: 2026-11-01T09:22:35+08:00
lastmod: 2026-11-01T09:26:22+08:00
tags: [ai-dlc, reference]
status: draft
---

# first-person-monologue: First-person monologue

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: properties, Stage slots, staging notes, recipe table, how to write the Series 1 sub-type and its dedicated precedents; the recipe cards and precedents extracted from Series 1 live only in this card |

Sample-film directories are relative to `9_others/opus-video-lab/`. The structure, staging notes, examples and anti-patterns in the slots come from the form survey (475 open-source prompts, section 4.1); the other slots were written from the group A typical values in the stage definitions (chapter 0, section 3) and from measurements of the three sample films.

## Properties

| Property | Value |
|---|---|
| Name | First-person monologue (first-person-monologue) |
| Group | A follows the person |
| One line | One person (or a personified product or AI) uses "I" to tell one thing that happened to them and what they were thinking at the time; the picture follows their state of mind |
| Fits (enterprise scenarios) | Culture / values; one person's change; warm-up opening; an opening used once in a while in a series |
| Does not fit | Processes, numbers, compliance clauses; things that need several points of view; several films watched back to back by the same audience |
| Evidence | Some: main form in 7 prompts of the survey (1.5% of 475, 2.8% of the 248 films with a form), all of the "self-introduction" type; "stopped by a question -> inner self-reflection" (the Series 1 sub-type) 0 prompts |
| Status | Verified: `series1-story-v2` and `series1-verify-60s` are registered as signed off in the portfolio list (films from before Video Builder team, which did not go through G3; see the note in `../portfolio.md`) |
| Sample films in this system | `series1-story-v2` (116.2 seconds, cinematic story); `sample-e2e-opener` (63.6 seconds, realistic drama, awaiting G3 sign-off); `vdlc-hf-flat` and `vdlc-hf-keynote` (sample films, 2026-11-01), the same script with HyperFrames-native pictures; `series1-verify-60s` shares recipes with `series1-story-v2` but its form is concept explainer (see `concept-explainer.md`) |

**Portfolio-list reminder**: of the 6 films in the portfolio list that have a form, 5 are this one (`../portfolio.md`). Recommending it requires a stated reason, and a person must confirm it explicitly at G0.

## Stage slots

| Slot | Used in | This form |
|---|---|---|
| Driver | 1.7, the time base of the whole film | Primary: first-person narration (sentence anchor `at_line`); secondary: music as bed, a few large on-screen words (sentences of the elevation section are made directly into large type, marked `nosub`) |
| Basic unit | 1.6 | Act (one stretch of emotion), 1–3 narration sentences per act. Samples: `series1-story-v2` five acts, 21 sentences; `sample-e2e-opener` five acts, 12 sentences |
| Logline pattern | 1.3 | Who (an "I" in one concrete job) + what they want + where they are stuck + what they realize. Example (opener): an SA demos an Agent to a customer and it gets nothing wrong, yet cannot answer "how do you know it is getting better?"; they realize what was missing was not features but evaluation |
| Structure | 1.5 | The moment -> looking back -> the thought -> the turn -> one line + invitation -> last frame; seconds are in the "Structure" table below; 1.5 also writes one character, one thing they want, one change (the Pixar sentence pattern) |
| Unit table | 1.6 | Scene card. Every act fills in: where; who ("I" and at most one opponent); what "I" want; the thought of this act (one sentence); opening emotion -> closing emotion; whether a picture can replace the line (delete the line if it can); which narration sentences it covers |
| Timing | 1.7 | Read-through timing, led by the Voice Director: record the whole script once with the locked voice + one tone instruction per act; compare the speaking rate of the whole film with `voice.rate_cps` in the world tokens (cinematic story 1.8, realistic drama 2.0 words per second; Mandarin narration only: 3.3 and 4.2 characters per second) |
| Form scoring items | 1.8, 4.1 | 5 items, 1 veto item (value change); details in the "Form scoring items" table below |
| Curve | 2.1 | Emotion curve: mark each sentence with emotion −3 to +3 and intensity 0–5; one highest point and one lowest point; the lowest point comes before the turn; the ending emotion agrees with 1.1 (when someone speaks next, stop on the question; the intensity need not be the highest). The emotion rules in section 3 of `../books/craft-playbook.md` (one climax only, press down before lifting, flip direction at least once) apply to this form |
| Music role | 2.3 | Bed; 0–2 full stops, kept for before the most important sentence. Samples: in `series1-story-v2` the music drops out completely before sentence 3 "can't say it", leaving only a heartbeat; in the opener there is about 2.9 seconds of silence from the end of sentence 5 (19.1 s) to the start of sentence 6 (22.0 s) (`tools/timeline.json`) |
| Intent and recipes | 2.5 | See "Recipe table" below |
| Edit priority | 3.4 | Emotion > story > rhythm (Murch's six criteria in their original order; see section 8 of `../books/craft-playbook.md`) |
| Screening follow-ups | 4.2 | At which moment did you feel bad for "I", or feel relieved? |

### Structure

| Section | 30 s | 60 s | 120–180 s (taken as 150 s) |
|---|---|---|---|
| The moment: the situation, already inside the event at second 0 | 0–5 | 0–9 | 0–22 |
| Looking back: how it was done before | 5–9 | 9–16 | 22–40 |
| The thought: asking oneself | 9–15 | 16–28 | 40–70 |
| The turn: another possibility | 15–22 | 28–45 | 70–115 |
| One line + invitation | 22–27 | 45–57 | 115–145 |
| Last frame | 27–30 | 57–60 | 145–150 |

The 150-second column is derived from the measured Series 1 proportions (five acts, about 16% / 10% / 20% / 31% / 16%). Measured comparison: `series1-story-v2` (116.2 seconds) five acts 0–20.3 / 20.3–33.2 / 33.2–57.9 / 57.9–94.5 / 94.5–116.2; `sample-e2e-opener` (63.6 seconds, last frame 4.2 seconds), by its own 1.5, 0–9 / 9–26 / 26–44 / 44–48 / 48–60.

### Form scoring items

| # | Item | 2 points | 1 point | 0 points | Veto |
|---|---|---|---|---|---|
| 1 | Value change | Each act opens and closes on a different emotion, and the turn can be pointed to in a sentence or a picture | 1 act does not turn | 2 or more acts do not turn | Yes |
| 2 | Protagonist | An "I" in one concrete job, with something concrete they want and a view of their own | There is an "I", but what they want is abstract | It is "our team", or no single person can be found | |
| 3 | Credible turn | The turn is caused by "I" finding something out, with setup before it | There is setup, but the turn is announced by the narration | It relies on coincidence, a leader stepping in, or a system going live | |
| 4 | The line that changes the view | One line that belongs to this film, still true outside the film, not using the "not A, but B" pattern | Uses that pattern, but A and B are both concrete things | "Not A, but B" with abstract words for A and B, or there is no such line | |
| 5 | Ending fits the occasion | When someone speaks next, stop on the question and hand over; when played alone, land on a line the viewer can take away (J-01, J-02) | There is an ending, but it does not fit the occasion | Ends on a recap of the method or a slogan | |

## Staging notes

- **First 2 seconds**: land directly in "the moment"; do not first introduce who the person is. In the opener, sentence 1 starts speaking at 1.4 seconds: "Last week, I demoed an Agent to a customer."
- **Middle progression**: advance through changes of thought ("I thought... but actually..."); the emotion of each act differs from the previous act.
- **Climax**: one line that changes the view.
- **Ending**: stop on the invitation or a quiet picture; when someone speaks next, stop on the question (J-01).
- **Transitions and pace**: slow push-ins, changing the light on the same composition; the music stops completely no more than twice in the whole film (style handbook 5.3).

## Recipe table

| Shot intent | Recipe card (`knowledge/recipes/`) | HyperFrames (block / component) | Notes |
|---|---|---|---|
| The moment: the question lands (I01 Opening hook, I10 Pause and silence) | `meeting-question-bubbles`; realistic character entrance `sprite-entrance-nameplate` (to be implemented) | `camera-dolly-zoom` | Dolly zoom: the person keeps their size while the background distorts, used for the second the question lands (suggestion, not tried) |
| Looking back, time passing (I08) | `dot-pass-through` (calendar page-turn section); transition `screen-to-dot` | `organic-light-leak-overlay` | Light-leak overlay for the memory section |
| The thought: asking oneself (I11) | `glass-writing` | `mk-callout-highlight` | One sentence emphasized word by word, aligned to the narration with one scalar |
| The turn (I13) | `lamp-iris`, `strike-swap`, `dot-settles-in-chest` | `sdf-iris`, `strikethrough-replace` (component) | Iris transition; strike out and swap the word |
| The AI beside them (I09) | `ai-companion-dialogue` | — | |
| Metaphor: a network growing (I12) | `network-growth` | — | |
| One line / elevation (I14) | `dawn-statement`, `constellation-pullback` | `titlecard-calm` (component) | |
| Invitation / handoff (I15) | `final-two-dots-card` | — | |
| Explainer sections of the light 60-second version (I02, I06, I05, I08) | `doc-card-stamp`, `checklist-verdicts`, `root-cause-grid`, `week-repeat-loop` | — | The four used by `series1-verify-60s` |

## Usual worlds and engines

- World: cinematic story (`cinematic-story`, sample `series1-story-v2`), realistic drama (`realistic-drama`, sample opener); the survey also has hand-drawn stop-motion (`nikolajankovic-616097`) and fast-cut collage (`kloss-xyz-941143`).
- Engine: HyperFrames native (default). Per-pixel effects such as writing on a rainy window, the light point and realistic standing figures are made with `kit/kit.js` as one layer of the composition. `vdlc-hf-flat` and `vdlc-hf-keynote` are testing whether the same monologue script holds up with HyperFrames-native pictures.

## Series 1 sub-type: stopped by a question -> self-reflection

All three sample films in this system are of this type. The ways of writing below used to be spread over the world, the structure and the precedents; they are now kept only in this card.

**Structure (sincere narrative version, `series1-story-v2`)**: 1 The moment (stopped by the customer) -> 2 Passing through (the answer passed through "I") -> 3 I was thinking -> 4 What if -> 5 Slow is fast (elevation). The climax is sentence 17 (97.5 seconds, 84%), the low point is sentence 11, and the direction flips from − to + at sentence 9 (`../shots/arcs.md`, section 4).

**Realistic version (the default structure of the former `realistic-drama.md`)**: cold open (the question lands) -> flashback (what happened) -> consequence -> turn (do it another way) -> the same scene again (this time it is different) -> end on one line. The opener uses a compressed version of it.

**Light 60-second version (`series1-verify-60s`)**: case -> what was done -> the customer asks -> consequence -> root cause -> one line -> handoff. The narration is an observer's account ("the customer needed a cloud migration plan within two weeks") and the ending turns to "you".

**Picture and sound (formerly `cinematic-story.md`)**:
- Light is the emotion line: cold meeting room -> rainy window late at night -> warm desk lamp -> daybreak.
- A running image: one orange light point (`K.glowDot`), standing for "the answer" or "understanding".
- Text is written inside the scene (on the rainy window glass, on the daybreak sky).
- Score: 72 BPM piano + strings; when the character is stopped by the question the music withdraws completely, leaving only a heartbeat; minor key turns to major at the turn.
- Narration: the default English Polly voice (Matthew; Ruth for a softer reading), with the tone carried by punctuation, short sentences and `gap` (Polly takes no tone instruction per act). Mandarin narration only: the Volcano Engine voice "Warm Ahu" (火山温暖阿虎) + one tone instruction per act (J-16).

**Precedents dedicated to this form** (`../judgments/user-taste.md`, all from Series 1; scope as audited on 2026-11-01):

| Precedent | Rule (short) | Audit result |
|---|---|---|
| J-02 | In a narrative film played alone, the last sentence elevates | Narrative only |
| J-03 | Start with a concrete person and a concrete moment | Narrative only |
| J-04 | Less narration, more reflection ("I was thinking...") | Series 1 only |
| J-05 | To tell a change, use the question "what if..." instead of self-description | Series 1 only |
| J-06 | Push the result of the change up to a larger meaning | Narrative only |
| J-07 | Slow is fast: do not promote "faster" when talking about people and AI | Series 1 only |
| J-09 | A calm self-revelation is more persuasive than agitation | Series 1 only |
| J-14 second half | Transitions "carry the emotion and take the empathy along" | Mixed (the first half, "write a transition and its reason for every seam", is general) |
| J-15 | The score is lyrical, with one real pause | Narrative only |
| J-16 second half | The tone must be sincere | Mixed (the first half, "audition voices and let people choose", is general) |

The 4 precedents marked "Narrative only" may be widened to group A after a few films of other group A forms have been made; for now 1.8 and 4.1 check against them only for this form.

## Examples from the data

- `nikolajankovic-616097`: "make a hand-drawn stop-motion animation; story: you're defi saver and explaining yourself in 1st person"
- `kloss-xyz-941143`: "fully express what it’s like to be a very creative LLM used by me every day from your POV"
- `suryarajendhran-730437`: "Make a 30s video about what it feels like to be you"
- `blushpetal795-170220`: "of me introducing myself to a recruiter"
- 3 other first-person prompts in the survey: `souravbhar871-477361`, `1littlecoder-914649` ("shows who are you as Opus 5.5"), `mtvneo-148436` ("personify yourself in the video as introducing opus 5.5"). None of the 7 is about confusion or change.

## Anti-patterns

- Every film opens its middle with "I was thinking" or "what if".
- The narration does the telling and the picture is only an illustration; with the sound off nothing can be made out.
- The key line is always fixed as "not A, but B".
- The protagonist only thinks and never acts; the change happens in the lines and cannot be seen in the picture.
- Emotion is filled in everywhere, with no room left blank.
- The topic does not need one person's change, yet this form is applied anyway (5 of the 6 films in the portfolio list are this form).
- Scoring by J-04 as a ratio of event sentences to thought sentences (by word count): in round 2 of the opener's 1.8 review it was judged non-conforming at 87:71 (the 1.8 script review in `sample-e2e-opener`), which squeezed the event description too short, and the viewer could not follow what happened.

## Difference from first-person monologue

This card is the first-person monologue. Series 1 is one sub-type of it, "stopped by the customer -> self-reflection"; the class can also be a self-introduction or a product speaking about itself, and the tone can be light. How the other 15 cards differ from this one is written in this section of each card.
