---
title: "L2 Whole-film structures: index of historical structures (30-second brand film, 60-second light explainer, 90-120-second sincere narrative, 2-4-minute method explainer); the form card's structure takes precedence"
date: 2026-11-01T01:59:00+08:00
lastmod: 2026-11-01T09:28:30+08:00
tags: [ai-dlc, reference]
status: draft
---

# L2 Whole-film structures: index of historical structures

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: 4 structures (plus 3 variants: realistic drama, 2-minute flat, hand-drawn whiteboard), with each section's share of duration, emotion value, music pauses and accents, recommended shot intents and recipe cards; all taken from measurements of films already verified |
| v0.2 | 2026-11-01 | Turned into an index of historical structures: the structure comes from the form card (`../forms/`); each of the 7 structures is labeled with the form it belongs to; the word-count formula changed from "x 0.85" to the stage 1.6 formula (film length - end frame - picture-only sections) x whole-film speech rate, and the counts in each section were recalculated; the emotion-curve rules are limited to group A, and groups B, C, D follow the "Curve" slot of the form card |

**The structure comes from the form card; this file is an index of historical structures.** In 1.5, write the sections and seconds from the "Structure" slot of this film's form card (`../forms/<form>.md`, chosen at G0) first. The 7 structures here were measured on films that have already been made, and serve only as a reference. By form: 3 belong to first-person monologue (the two Series 1 films and its realistic version), 1 to launch reveal, 3 to concept explainer (the timing in section 5 comes from the 4-minute Series 1 script, so counted by origin, 4 are "from Series 1"):

| Structure | Section | Sample film | Which form it belongs to |
|---|---|---|---|
| 30-second brand film | 2 | `sample-agent-30s` | `launch-reveal` Launch reveal |
| 60-second light explainer | 3 | `series1-verify-60s` | `concept-explainer` Concept explainer (scene opening; the narration is an observer's account, and it shares recipes with Series 1, see `../portfolio.md`) |
| 90-120-second sincere narrative | 4 | `series1-story-v2` | `first-person-monologue` First-person monologue (Series 1 sub-type) |
| Realistic drama variant | 4.1 | None (`sample-e2e-opener` used a compressed version of it) | `first-person-monologue` First-person monologue (realistic version of the Series 1 sub-type) |
| 2-4-minute method explainer (by the eight questions) | 5 | The 4-minute Series 1 verbatim script (never made into a film) | `concept-explainer` Concept explainer (one screen answers one question; timing taken from the Series 1 script) |
| 2-minute flat infographic | 5.1 | A colleague's work, "Adoption rollout" | `concept-explainer` Concept explainer |
| Hand-drawn whiteboard | 5.2 | A colleague's work, "Principles" | `concept-explainer` Concept explainer (case -> reason -> practice -> back to the case) |

## 1. How to use

Used in 1.5 (the Screenwriter allocates by film length when building the structure), 2.1 (the Director marks the emotion curve), 2.3 (the Composer sets pauses and accents), 2.5 (the Director picks shot intents per section).

1. Use this film's form-card structure first; where this file has a measured structure under the same form, compare the section shares. Seconds = share x film length; the shares were measured from sample films as a reference, not a hard rule. A structure is no longer chosen by L1 world (the world governs the picture only).
2. Narration length ~ (film length - end frame - planned picture-only sections) x whole-film speech rate (stage 1.6; the whole-film rate already includes the pauses between sentences, so no further discount), and the measurement in 1.7 takes precedence. The whole-film rate comes from the English tiers in words per second (the "Speech rate" row of `craft-playbook.md`, derived from `voice.rate_cps` of the world tokens): cinematic story 1.8, realistic drama 2.0, keynote 2.2, hand-drawn whiteboard 2.3, brand beat 2.4, flat infographic 2.6. Mandarin narration only: 3.3, 4.2, 4.5, 4.7, 5.0, 5.5 characters per second.
3. Write emotion values as "intensity (0-10) / direction (- / 0 / +)" (this is the old Series 1-era scale; the current scale is emotion value -3 to +3 and intensity 0-5, see section 3 of `craft-playbook.md` for the conversion). For how to mark them and the rules, see section 3 of `craft-playbook.md` (these emotion rules apply to group A forms only; groups B and C use the attention curve and group D the energy curve, with the rules in the "Curve" slot of each form card): within the first 10% there is one line of intensity >= 5; the climax is unique and sits at 70-90%; before the climax there is one trough at least 4 below the climax; the ending is 2-4 below the climax; the direction flips at least once; lines of intensity >= 7 are no more than 1/3.
4. Recommended shot intents for each section use the numbering of `_router.md`; which intent and which card for each line is chosen in 2.5 using `_router.md`.
5. A full music stop is written into `music_cuts` in `spec/film.json`, and the check verifies that the score has this pause (`musicCuts` in `checks/lib.mjs`):

```json
{"music_cuts": [{"from_line": 3, "from_frac": 0.5, "to_line": 4, "to_frac": 0, "tol_s": 0.5}]}
```

Numbers in the "Intent" column of the tables: I01 Opening hook, I02 Thesis, I03 Subject entrance (character entrance), I04 Contrast, I05 Cause chain and process, I06 List of N points, I07 Number reveal, I08 Time and progress, I09 Division of labor and roles, I10 Pause and silence (emotional turn and silence), I11 Self-question and rhetorical question (inner self-question), I12 Metaphor made concrete, I13 Turn (change and insight), I14 Key line and landing (key line and sublimation), I15 Handoff, call to action and end card, I16 Chapter card and breathing room. "Candidate" means a technique that has no card yet, listed in section 2.3 of `../recipes/README.md`.

## 2. 30-second brand film

**Belongs to form**: `launch-reveal` (Launch reveal).

**Applies to**: brand beat, keynote. One name, N steps of a methodology. Sample film `sample-agent-30s` (`PROMPT.md` + `index.html`), 120 BPM, 1 bar = 4 beats = 2 seconds, 60 beats in the whole film.

| Section | Time (at 30 s) | Share | Beats | Emotion value | Music: pauses and accents | Recommended intents | Recommended recipe cards |
|---|---|---|---|---|---|---|---|
| Opening | 0-4 | 13% | 8 | 5 / 0: one question | Kick drum comes in; two lines of on-screen text take one bar each, the second landing on beat 5 | I01 Opening hook -> I02 Thesis | `bounce-dot-open` (candidate), `fx-05-scramble`, `big-block-title` |
| Body, N sections (sample film: 6 sections x 3 seconds) | 4-22 | 60% | 36 | 4 -> 6, rising a little section by section / + | A short sound effect on each section's entrance, pitch rising section by section; all cuts land on the beat | I06 List of N points, I05 Cause chain and process; within a section pick by content: I07 Number reveal (a score), I13 Turn (below the line -> above the line), I08 Time and progress (observation curve) | `big-block-title`, `threshold-gate` (candidate), `fx-11-digit-roll`, `fx-14-stagger`, `card-assemble` (candidate) |
| Flywheel | 22-26 | 13% | 8 | 7 / + | Groove at its fullest; **everything silent for one beat at 25.5 s** (the only full stop in the film) | I05 Cause chain (six steps joined end to end), I14 Key line (one line to gather it up: "Definition produces it, evaluation draws on it, feedback flows back into it") | `flywheel-list` (candidate) |
| Closing | 26-30 | 13% | 8 | 9 -> 6 / + | **Heavy hit at 26.0 s**: the strongest sync point of the film; then a sustained bass, fade to black over the last 0.5 s | I15 End card (brand end card) | `slam-title-period` |

Key points:
- Energy curve: the one silent beat at 25.5 s is the only stillness in the film and the heavy hit at 26.0 s is the peak (at 87%); this corresponds to the "four reveal steps" of launch reveal (build-up -> burst).
- Full-screen impacts <= 3: the sample film uses two (the gold dot scales up and swallows the picture at 21.75 s, the light burst on the heavy hit at 26.0 s).
- Each section puts only "step name + one sentence" on screen; the same entrance technique is not used three times in a row (taboo in L1 `brand-beat.md`).
- Transitions <= half a beat: each transition in the sample film is 0.3 seconds (`TD = 0.3`), and the six cuts use six kinds of transition (dissolve, rise, zoom, whip, iris, push), see `transitions.md` 4.4.
- The sample film has no narration, only on-screen text. To add narration, the length is about (30 - 2 end frame) x 2.4 ~ 67 words (Mandarin narration only: about 140 Chinese characters at 5.0 characters per second), or about 48 words (Mandarin: about 100 characters) when the opening and flywheel sections (8 seconds together) are picture-only, and the narration sentences must be cut on bar lines.

## 3. 60-second light explainer

**Belongs to form**: `concept-explainer` (Concept explainer, scene opening). The narration is an observer's account with no "I" in the film; recipes are shared with Series 1, but the staging is "concrete scene -> consequence -> root cause -> one sentence -> question as handoff" (revised 2026-11-01, see `../portfolio.md`).

**Applies to**: flat infographic, the cream-ground version of brand beat. Warm-up before a meeting, replacing a spoken opener at a team showcase. Sample film `series1-verify-60s` (60.0 seconds, 22 lines, 232 Chinese characters (this sample film is Mandarin narration), light marimba groove), covering only items 1-4 of the eight questions, ending on a question handed to the person on stage. Music timing points are taken from `series1-verify-60s/tools/make_audio.py`.

| Section | Time (sample film) | Share | Lines | Emotion value | Music: pauses and accents | Recommended intents | Recommended recipe cards |
|---|---|---|---|---|---|---|---|
| A Case | 0-7.2 | 12% | 1-2 | 3 / 0 | Groove comes in; a light pop each for "within two weeks", "three roles" and "AI" | I01 Opening hook (case opening), I02 Thesis | `doc-card-stamp` |
| B What was done | 7.2-15.7 | 14% | 3-7 | 4 / - | A dull thud for the "Adopt as is" stamp; one pop per list item, pitch rising item by item | I06 List of N points | `checklist-verdicts` |
| C The customer's question | 15.7-23.4 | 13% | 8-9 | 6 / - | **S(8) - 0.25 groove pulled out**, leaving only a quarter-note tick and a low underlay; S(9) + 1.05 the "redo the briefing" stamp | I01 (the question lands), I10 Pause and silence | `meeting-question-bubbles` (flat version) |
| D Consequence | 23.4-34.4 | 18% | 10-13 | 5 / - | S(10) - 0.25 groove returns (no kick yet); S(12) - 0.25 kick returns | I08 Time and progress (the next week), I04 Contrast (the plan is full, the capability is empty), I04 / I13 (not a problem of expression, it was never learned) | `week-repeat-loop`, `dual-meter-gap` (candidate), `strike-swap` |
| E Root cause | 34.4-49.4 | 25% | 14-19 | 6 -> 7 / 0 | **S(19) + 1.7 accent on "Fast replaced learning"** (the strongest in the film) | I06 List of N points, I05 Cause chain; last line I14 Key line | `root-cause-grid`, `strike-swap` (big type "Fast replaced learning") |
| F One sentence | 49.4-53.4 | 7% | 20-21 | 6 / - | S(20) - 0.4 only the underlay remains; the answer "passes through" with a long gust of wind | I12 Metaphor made concrete (the answer passes through you) | `dot-pass-through` (flat version) |
| G Handoff | 53.4-60 | 11% | 22 | 5 / + (suspense left open) | S(22) - 0.5 an unresolved chord (Dm9) fades out; the last ~5 seconds have no narration, still frame | I15 Handoff | A navy-ground question (sample film `sceneEnd`, no dedicated card yet, staged close to `big-block-title`) |

Key points:
- Sections A-D answer eight-question items 1 (problem and impact) and 2 (facts); section E answers 3 (why it keeps happening), and the last line touches 4 (what AI changes); items 5-8 are left to the person on stage.
- A big scene changes about every 6.5 seconds, with 2-4 elements popping in one after another on each screen.
- The music does not do a full stop; "pulling out the groove" replaces it (section C): in a 60-second film a full stop is too heavy and pulling out the groove is enough. If a full stop is a must, put it 0.6-0.8 seconds after the line "could not answer on the spot" (suggested value, not yet measured).
- Narration length: the Mandarin sample film has 232 Chinese characters (edge-tts sped up 12%), a whole-film rate of 232 / 60 ~ 3.9 characters per second. For English narration, at the flat infographic's 2.6 words per second it would be (60 - about 5 end frame) x 2.6 ~ 143 words (132 at brand beat's 2.4), and at that density subtitles are required. Mandarin narration only: at 5.5 characters per second about 300 characters (275 at brand beat's 5.0).
- The climax is at the end of section E (about 47 seconds, 78%).

## 4. 90-120-second sincere narrative

**Belongs to form**: `first-person-monologue` (First-person monologue, Series 1 sub-type "stumped -> self-reflection"). The writing details have been merged into `../forms/first-person-monologue.md`.

**Applies to**: cinematic story; for realistic drama use the variant below. About attitude and change. Sample film `series1-story-v2` (116.2 seconds, 21 lines, 382 Chinese characters (Mandarin narration only), about 3.3 characters per second (about 1.8 words per second in English), 72 BPM piano + strings). Emotion values are taken from the Series 1 curve in `craft-playbook.md` 3.5; music timing points are taken from `series1-story-v2/tools/make_audio.py`.

| Act | Time (sample film) | Share | Lines | Emotion value (line by line) | Music: pauses and accents | Recommended intents | Recommended recipe cards |
|---|---|---|---|---|---|---|---|
| 1 That moment | 0-20.3 | 17% | 1-3 | 5, 4, 7 / -: tension -> embarrassment | Very sparse piano + low strings + air-conditioning noise floor; **before line 3, "could not say it", the music pulls out completely, leaving only a heartbeat** (one beat per second from S(3) + 2.4, 4 beats in all), the first full stop in the film | I01 Opening hook, I10 Pause and silence | `meeting-question-bubbles`; transition out `screen-to-dot` |
| 2 Passing through | 20.3-33.2 | 11% | 4-6 | 5, 4, 5 / -: loss | One high note (that light dot) enters, piano solo in a minor arpeggio; a page turn on "the next week" | I12 Metaphor made concrete, I08 Time and progress (calendar pages turning) | `dot-pass-through` |
| 3 I was thinking | 33.2-57.9 | 21% | 7-10 | 3, 4, 6, 5 / 0 -> +: reflection -> realization | One long chord holds on "I was thinking" (Fmaj7); then piano + light strings + rain; the arpeggio strengthens after line 9 | I11 Self-question and rhetorical question; line 9 I04 Contrast / I13 Turn | `glass-writing`, `strike-swap` |
| 4 Could it be | 57.9-94.5 | 32% | 11-15 | 3, 5, 6, 6, 7 / +: hesitation -> hope -> warmth | **Desk-lamp "click" at S(11) - 0.85** (main sync point); shift to major, strings crescendo from line 13; "help him see" lands on a C major triad (S(14) + D(14) x 0.55) | I13 Turn (iris opens), I09 Division of labor and roles (AI accompanies), I13 insight (the light dot rests on the chest), I15 return to the opening (same meeting room, warm light), I12 Metaphor made concrete (the network grows) | `lamp-iris`, `ai-companion-dialogue`, `dot-settles-in-chest`, `relight` (transition), `network-growth` |
| 5 Slow is fast | 94.5-116.2 | 19% | 16-21 | 4, **9**, 7, 8, 8, 6 / +: realization -> warmth -> resolve | On line 16 one chord gathers into a breath (inhale); **on line 17 two single piano notes** (S(17) + 0.05, S(17) + 0.75); "teacher" F -> "partner" G -> "let it" C resolves, the tail fades out; still frame at the end >= 3 seconds | I14 Key line and landing, I14 sublimation (pull back), I15 Handoff | `dawn-statement`, `constellation-pullback`, `final-two-dots-card` |

Key points:
- Light is the emotion line: cold meeting room -> rainy window at night -> warm desk lamp -> daybreak. Each act is 15-35 seconds, with <= 3 elements per screen.
- The climax is line 17 (97.5 seconds, 84%); the trough is line 11 (intensity 3); the direction flips from - to + at line 9.
- The lines of the fifth act are made directly into big on-screen type with no subtitles (`subtitle.nosub` in `film.json` lists lines 7 and 16-21).
- Narration length: (120 - 5 end frame) x 1.8 ~ 207 words (Mandarin narration only: x 3.3 ~ 380 characters); the Mandarin sample film by measurement is (116.2 - 2.6 end frame) x 3.3 ~ 375 characters, actual 382, about 2% off (the check calculation in `../books/short-script-playbook.md` 4.4).
- Known deviation: the big type "Slow is fast" holds alone for about 1.2 seconds, below the default "intensity 9 (old 0-10 scale, about intensity 5 on the current scale) holds 2-4 seconds" (`craft-playbook.md` 4.3); lengthen it in the next film or state that it is violated.

### 4.1 Variant: realistic drama (60-120 seconds)

**Belongs to form**: `first-person-monologue` (First-person monologue, realistic version of the Series 1 sub-type). `sample-e2e-opener` used a compressed version of it.

The structure was originally written as the "default structure" in L1 `../worlds/realistic-drama.md` and has moved to `../forms/first-person-monologue.md`; the shares are suggested values, not yet measured.

| Section | Share | Emotion value | Music | Recommended intents | Recommended recipe cards |
|---|---|---|---|---|---|
| Cold open: the question lands | 15% | 6 / - | At the moment of being stumped the music pulls out entirely, leaving only the air-conditioning noise floor (written into `music_cuts`) | I01 Opening hook, I10 Pause and silence | `meeting-question-bubbles` (realistic version, to be implemented) |
| Flashback: what happened | 20% | 4 / - | Piano underlay returns | I03 Subject entrance, I08 Time and progress | `sprite-entrance-nameplate` (to be implemented), `doc-card-stamp` |
| Consequence | 15% | 5 / - | Thins out | I04 Contrast, I12 Metaphor made concrete | `strike-swap`, `screen-to-dot` |
| Turn: a different way of doing it | 20% | 6 / 0 -> + | Shift to major or strings enter = main sync point | I13 Turn, I09 Division of labor and roles | `lamp-iris`, `ai-companion-dialogue` |
| The same scene again: this time it is different | 20% | 8 / + (climax) | Fullest | I15 return to the opening (`relight`, same meeting room with different light) | `meeting-question-bubbles` (same composition, second pass) |
| Land on one sentence | 10% | 6 / + | Resolves, fades out; still frame >= 3 seconds | I14 Key line and landing | `dawn-statement` |

## 5. 2-4-minute method explainer (by the eight questions)

**Belongs to form**: `concept-explainer` (Concept explainer): one screen answers one question. The timing comes from the 4-minute Series 1 verbatim script, but the staging is not first-person monologue.

**Applies to**: flat infographic (default); for hand-drawn whiteboard see 5.2. Answers the eight team showcase questions. The timing comes from the 4-minute Series 1 verbatim script (its "eight-question self-check table"; that document is not shipped). The team showcase hard limit is 4 minutes with 5 points deducted per minute over, and the video plus what is said on stage is planned at <= 3:45 in total.

| Q | To answer | Position in the 4-minute script | Share | Emotion value | Music | Recommended intents | Recommended recipe cards |
|---|---|---|---|---|---|---|---|
| 1 | What are the problem and impact | 0:00-0:32 | 13% | 6 / - | Leave 1 second empty after the opening question | I01 Opening hook, I02 Thesis | `doc-card-stamp`, `meeting-question-bubbles`, `flat-chrome` |
| 2 | Which facts support the judgment | 0:32-1:18 | 19% | 5 / - | Groove | I07 Number reveal, I04 Contrast ("AUC 1.000 but 0% intervention rate", "372 vs 64") | `fx-11-digit-roll`, `dual-meter-gap` (candidate), `strike-swap` |
| 3 | Why it keeps happening | 1:18-1:36 | 8% | 5 / 0 | - | I06 List of N points, I05 Cause chain | `root-cause-grid`, `checklist-verdicts` |
| 4 | What AI changes | 1:36-1:50 | 6% | 6 / 0 | One accent | I13 Turn, I14 Key line (one judgment) | `strike-swap`, `fx-05-scramble` |
| 5 | What changes, how people and AI divide the work | 1:50-2:36 | 19% | 6 / + | Groove brightens (key change or one more instrument) | I09 Division of labor and roles, I05 Cause chain and process (three gates) | `ai-companion-dialogue` (flat version), `fx-04-scroll-story`, `root-cause-grid` (turned into two role cards) |
| 6 | Who is responsible, what support is needed | 2:36-3:00 | 10% | 5 / + | - | I09 Division of labor and roles, I06 List of N points | `checklist-verdicts`, `fx-15-lift` |
| 7 | How the 30 days start, are checked and adjusted | 3:00-3:30 | 13% | 5 / + | - | I08 Time and progress (W1-W4) | `week-repeat-loop` (turned into four weeks), `flat-chrome`, `fx-12-scroll-reveal` |
| 8 | What changes if the target is scaled up ten times | 3:30-3:50 | 8% | **8 / +** (climax) | Main sync point | I07 Number reveal (x10), I04 Contrast (one-to-dozens -> one-to-thousands, `K.ui.dotMatrix`) | `fx-11-digit-roll`, `fx-14-stagger` |
| Closing | One sentence + handoff | 3:50-4:00 | 4% | 6 / + | Music lands on a strong beat, or one full stop | I14 Key line and landing, I15 Handoff | `dawn-statement` (the flat version uses `K.ui.quote`), `final-two-dots-card` |

Key points:
- One screen answers one question, conclusion as the title first and the reasons after; each screen's title is the conclusion. Chapter changes use the breadcrumb and numbered titles of `flat-chrome`, and transitions use `push-slide`.
- By the rules the climax belongs at 70-90%; in the 4-minute script item 8 starts at 87.5%, which fits; the closing key line sits at 96% and its intensity should be 2 lower than item 8. (This point and the next were written in v0.1 by the emotion curve; concept explainer is self-checked by the attention curve, see the "Curve" slot of `../forms/concept-explainer.md`.)
- Trough: for a reframing like "not lazy, but rational" in item 3 "why it keeps happening", keep the intensity at 4-5 to leave room for the lift of item 5.
- Narration length: (240 - 5 end frame) x 2.6 ~ 610 words (the flat-infographic tier of 2.6 words per second is the fast-delivery tier and requires subtitles; Mandarin narration only: about 1,290 characters at 5.5 characters per second); if the person on stage also speaks, the video covers only items 1-4 (use the 60-second structure in section 3).

### 5.1 Variant: 2-minute flat infographic (all eight questions squeezed into 2 minutes)

**Belongs to form**: `concept-explainer` (Concept explainer).

Timing is taken from a colleague's finished film (Adoption - habitual hands-on, 120 seconds, 1.5x speed).

| Section | Time | Share | Recommended intents |
|---|---|---|---|
| Title question | 0:00-0:05 | 4% | I01 Opening hook |
| Root cause 1 | 0:05-0:20 | 12% | I05 Cause chain (a red cross where the process chain breaks), I04 Contrast (not lazy, but rational) |
| Root cause 2 | 0:20-0:37 | 14% | I08 Progress (72-hour decay curve), I14 Key line (a balanced pair of sentences) |
| Solution + why it works | 0:37-0:54 | 14% | I13 Turn, I06 List of N points |
| 3A framework | 0:54-1:09 | 12% | I06 List of N points (three cards) |
| 30 days | 1:09-1:21 | 10% | I08 Time (W1-W4) |
| Division of labor | 1:21-1:24 | 3% | I09 Division of labor and roles (two role cards) |
| Scale up ten times | 1:24-1:48 | 20% | I07 Number reveal, I04 Contrast (dot matrix) |
| Key line | 1:48-2:00 | 10% | I14 Key line (two English sentences, long hold, no Chinese subtitles) |

### 5.2 Variant: hand-drawn whiteboard (about 4 minutes)

**Belongs to form**: `concept-explainer` (Concept explainer). The structure was originally also written as the "default structure" in L1 `../worlds/whiteboard-doodle.md`.

Timing is taken from a colleague's finished film (principles-update, 245 seconds). Low-volume piano underlay, no drums; one element added every 1-2 seconds within a scene, a big scene change about every 15 seconds; at the end the sun rises and the key line holds for about 6 seconds. All drawn with the `doodle-draw-on` technique (to be implemented).

| Section | Time | Share | Recommended intents |
|---|---|---|---|
| Title question | 0:00-0:04 | 2% | I01 Opening hook (a question mark between two teams) |
| Case 1: the TBD on the tracking sheet | 0:04-0:25 | 9% | I12 Metaphor made concrete (a clipboard tracking sheet), I08 Time and progress (a calendar, 9 days) |
| Case 2: a three-leg relay | 0:25-1:02 | 15% | I09 Division of labor and roles (standing in turn on the horizon), I05 Cause chain |
| Three reasons | 1:02-1:13 | 4% | I06 List of N points (a fence, a broken bridge, a spotlight) |
| Practice 1 | 1:13-1:57 | 18% | I16 Chapter card (colored numbered circle), I06 List of N points |
| Practice 2 | 1:57-2:31 | 14% | I16, I12 Metaphor made concrete (a big cloud broken into small squares) |
| Practice 3 | 2:31-2:58 | 11% | I16, I12 (a thank-you letter, a trophy) |
| Back to case 2 | 2:58-3:19 | 9% | I13 Turn |
| Becoming a habit | 3:19-3:42 | 9% | I08 Time and progress (five boxes, Monday to Friday) |
| Back to case 1 | 3:42-3:51 | 4% | I15 return to the opening (the same sheet now has a name written on it, `match-cut`) |
| Call to action + key line | 3:51-4:05 | 6% | I15 Call to action, I14 Key line |

## 6. From structure to shot list

1. Use the form card's structure, and set section boundaries by the 1.7 timing (read-through, beat or reading): with narration, boundaries fall between sentences and never cut through a sentence; when beat-driven they fall on bar lines.
2. Mark a value for each unit by the form card's "Curve" slot and self-check: group A marks emotion values and passes the eight rules in `craft-playbook.md` 3.3; groups B and C mark attention; group D marks energy per bar. If it does not pass, change the script or the hold; do not force it.
3. For each section, pick an intent for each unit using the form card's recipe table and the "Recommended intents" in the table, then go to `_router.md` to pick the shot technique and recipe card; one technique is the lead only once in the whole film (P4).
4. Set transitions between sections (`transitions.md` section 1, chosen by emotional function).
5. A music full stop is written into `music_cuts` in `film.json`; accents (main sync points) go into the Composer's sync-point table, and are the same moments as the full-screen impacts (<= 3).
6. Write `spec/shots.json`: for each shot, `lines`, `intent`, `recipe`, `camera`, `transition_out`, `must_show`, `hold_after_s`, `max_focus`.
