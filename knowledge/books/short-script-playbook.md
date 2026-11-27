---
title: "Short-film script working manual: key-point notes (synthesis of five books, for 1-5 minute corporate films)"
date: 2026-11-01T01:32:25+08:00
lastmod: 2026-11-01T09:25:48+08:00
tags: [ai-dlc, reference]
status: draft
---

# Working manual for scripts of 1-5 minute corporate films

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: combines Writing the Short Film, Made to Stick, Story, the Pixar story spine and 22 rules, and Resonate into an operating manual for Stages 1.1-1.8; includes logline templates and counter-examples, three structure templates (60/120/180/300 seconds), the scene card, narration rules and speaking-rate conversion, read-through timing rules, the script review scoring sheet, and a complete example of a fictional 2-minute film |
| v0.2 | 2026-11-01 | Revised for form-first v1.0: structure templates, logline patterns, unit tables, timing and form scoring items now follow the form cards; A/B/C are kept as sketches of three forms and matched to short names; the scoring sheet in section 8 is split into 8 general items (16 points) + form items (from the form card), and the 4 items that rewarded only narrative moved to the group A reference; the checklist in section 12 is split into general + by group; sections 4, 5 and 7 branch by group (information card, state table, beat sheet; beat timing, reading timing); "rules shared by the three templates" split into general and group A; Series 1 examples are labeled with their form, with one example from another form added to each section; new 11.7, the same core turned into a concept explainer; stage names follow v1.0 of the stage definitions; the "to be confirmed by a human" item of the character-count formula is settled |

## 0. How to use this manual

- **Who it is for**: the Screenwriter follows it (1.3, 1.5, 1.6); the Producer uses section 2 (1.1); the Voice Director uses sections 6 and 7 (1.7); the Script Reviewer uses section 8 (1.8).
- **Relation to the five books**: this is the operating procedure, and each step says which book it comes from. To learn the "why", read the books themselves:

| Short name | Book | What it governs in this manual |
|---|---|---|
| Short Film | Writing the Short Film | A short film says one thing, is told through picture and sound, narration is written as action, genre sets the tone |
| Stick | Made to Stick | Core line, hook, concreteness, credibility, the screening questionnaire |
| McKee | Story (McKee) | Value change, the five-step scene analysis, the gap, the choice under crisis, the controlling idea |
| Pixar | Pixar story spine and 22 rules | Story spine, write the ending first, stakes, coincidence can only make trouble |
| Duarte | Resonate (Duarte) | Audience analysis, the big idea, the what-is / what-could-be structure, the call to action and the new bliss |

- **Form first**: a film first has its form chosen at G0 (`knowledge/forms/<short name>.md`, 16 forms in four groups: A follows the person, B follows the content, C follows the interface, D follows the rhythm). Logline pattern, structure, unit table, timing and form scoring items all follow the "Stage slots" of the form card; this manual writes the steps and rules that every form needs. A rule marked "group A", "group B" or with a form short name holds only there; a rule without a mark is general.
- **Templates A/B/C are sketches of three forms**: template A is roughly the narrative structure of group A (`character-fable`, `first-person-monologue`), template B is roughly `before-after` (what is <-> what could be, Duarte's persuasion structure), template C is roughly `concept-explainer` (one question per screen). The other forms have no sketch; use the form card directly.
- **Nature of the rules**: thresholds and templates (for example a core line within 10 words, the share of time per structure part, the scoring lines) are initial values we set, not from the books. After a few films adjust them against the precedent library, and any adjustment must be recorded in the version table of this manual.
- **When they conflict**: where the five books disagree, follow the choices in section 9.
- **Where the numbers come from**: the Series 1 numbers in this manual come from `series1-story-v2/tools/timeline.json` and its script (form: first-person monologue). The films are made in English, so the limits in this manual are written in words, with the rate in words per second: English narration with Amazon Polly neural voices at rate 0 reads about 2.5 words per second (about 14 characters per second including spaces), and the whole-film budget is about 2.2 words per second of film length. The starter `tools/tts.py` prints both words and characters (characters: every letter and digit counts 1, punctuation and spaces count 0). The Series 1 numbers (characters, characters per second) were measured on Mandarin narration and are kept only as "Mandarin narration only" notes; the English tiers are in the "Speech rate" row of `craft-playbook.md` and in 4.4 below.
- **Form of each example**: every example is labeled with its form. Series 1 = first-person monologue; `series1-verify-60s` = concept explainer; `sample-agent-30s` = launch reveal; the "Stuck for 24 hours" example in section 11 = character fable (third-person narration); examples with a slug (such as `howdevelop-733090`) come from the open-source prompt library cited in the form survey (475 open-source prompts).

## 1. Process overview

Stage names and owners are those of the 30-stage workflow (v1.0).

| Stage | Owner | Input | Output | Main books | Pass condition (if you cannot write it, stop) |
|---|---|---|---|---|---|
| 1.1 Audience and purpose | Producer | 0.2 Material inventory, 0.3 Constraints | Audience and purpose card (section 2) | Duarte, Stick | You can write "the one thing to do after watching" |
| 1.2 Creative proposal (form proposal) | Director | Audience and purpose card, material inventory, `knowledge/forms/_router.md`, portfolio `knowledge/portfolio.md` | 2-3 form candidates (from at least two groups); for each the world, engine, length and look; one recommended | Short Film, Duarte | Candidates come from at least two groups; the length cap is written into `duration_cap_s` of `project.json` |
| G0 Kickoff [human] | Human | Gate materials (compiled by the Line Producer) | Form chosen; the Line Producer writes `form` into `project.json` | - | Without a human decision it stops here; nobody approves on the human's behalf |
| 1.3 One-line core | Screenwriter | Audience and purpose card, form card | Core card (section 3): logline (form card pattern), core line, big idea, controlling idea (group A), 5 hooks | Stick, Duarte; group A adds McKee, Pixar | If a core line cannot be written in three tries -> go back to 1.1 |
| 1.4 Material and claims | Researcher | Core card | The basis of every fact, number and interface; synthetic cases and mock-up interfaces labeled | Stick | Numbers without a basis are deleted from the script |
| 1.5 Structure | Screenwriter | Core card, the "Structure" row of the form card | Structure (section 4): parts, shares, how each part advances the core, character budget or dwell | Form card; group A adds Pixar, McKee; group B adds Duarte | Every part states how it advances the core; shares deviate from the form card by <= 20%, with a reason if more; with narration the character budget is not exceeded |
| 1.6 Script | Screenwriter | Structure | Unit table (section 5: scene card / information card / state table / beat sheet) + `tools/script.json` | Short Film, Stick; group A adds McKee | Every unit can state the new thing it gives the audience (group A: a change; B: new information; C: a visible result; D: an event) |
| 1.7 Timing | By driver: Voice Director (read-through timing) / Composer and Sound Designer (beat timing) / Screenwriter (reading timing) | `script.json` | Timing report (section 7); read-through timing also delivers `build/voice_only.wav`, beat timing also delivers `tools/beats.json` | - | Total length does not exceed the cap |
| 1.8 Script review | Script Reviewer | Core card, form card, structure, script, timing report | Review report (section 8) | All | General items >= 12/16, form items >= 70% of full marks, no veto item |
| G1 Script lock [human] | Human | Gate materials | Approve, send back or discuss; with narration the human listens to the read-through audio; a change of form goes back to G0 | - | The human approves |

Hard rules on order:
1. As soon as 1.6 has a first draft, go to 1.7 timing; do not polish the text over and over (Pixar rule 18; the three rounds of Series 1 script revision all happened after hearing the voiceover; form: first-person monologue). The same holds for a film without narration: once the first draft is written, produce the beat sheet or the unit dwell table for a human to look at before writing code (`twoclipping-402193` "show me the state list on the beat grid before you write any code"; form: UI walkthrough).
2. In the first round, 1.8 gives only structure comments; once the structure is settled it gives text comments (Short Film).
3. After timing the Screenwriter only cuts and does not add; to add a sentence (or a unit) an equal number of words or an equal duration must be cut at the same time.

## 2. Audience and purpose card (1.1, Producer)

### 2.1 Template

```
[Audience and purpose card]
Title (working):
Occasion: (which slot in team showcase / opening of the first lesson of a training / opening of a briefing / posted in a chat to watch alone)
Playback: (venue big screen / shared screen in a meeting / phone)
Sound: (venue speakers / muted autoplay; a film played muted cannot rely on narration to be clear)
Before and after: who comes before the film and who speaks after it; if there is a handoff, in which sentence it happens
Length: target ___ seconds, hard cap ___ seconds
The one group of viewers that decides success or failure: (choose only one group: front-line SA / sales / managers / new hires / judges)
  - What they know now:
  - What they believe now (including misunderstandings):
  - What they care about:
  - What they fear and what they will resist (2-3 items):
Known vocabulary of the audience: (abbreviations and terms that can be used directly, e.g. SA, POC, PDM)
Words that cannot be used: (internal code names, unpublished metric names, jargon)
Journey: the audience changes from "___" to "___"
The one sentence to remember after watching: (draft, finalized in 1.3)
The one thing to do after watching: (who, when, what; whether it was done can be seen)
What this gives the viewer personally: (land it on their own situation, do not write organizational goals)
Why now: (one fact + one belief: "We believe ...")
Content red lines: (personal names, customer names, product names, basis of numbers, AI is never the villain)
Materials: (paths; which numbers can be used and their basis)
```

### 2.2 Filling rules

- "The one group of viewers that decides success or failure" takes only one group (Duarte). With a mixed audience, the rest only need to "be able to follow".
- If "the one thing to do after watching" cannot be written, the film does not go on to 1.3. It is the end point of the whole film (Duarte).
- "Why now" has to reach the level of belief; "the leader asked for it" or "the theme of the quarter" is not enough (Pixar rule 14).
- "Known vocabulary of the audience" is a hard constraint for the Screenwriter and the reviewer: abbreviations outside the list cannot go into the narration (Stick, the curse of knowledge).
- "What they fear and resist" is written as things the audience would say themselves: "one more process", "I have no time", "AI can answer that anyway".

## 3. One-line core (1.3, Screenwriter)

### 3.1 Four outputs and who each is for

| Output | For whom | Rule | Source |
|---|---|---|---|
| Logline | The team (to see whether the film holds up) | One sentence, about 20 words, at most 25; written with the "Logline pattern" of the form card (3.2) | Form card; group A: Short Film, McKee |
| Core line | The audience (to remember and retell) | One spoken sentence, at most 10 words, an assertion and not a topic; held at the end of the film | Stick |
| Big idea | The Screenwriter and the reviewer (to choose material) | "We believe ___, because if not, you will ___"; has a viewpoint and has stakes | Duarte |
| Controlling idea | The Screenwriter and the reviewer (to judge whether each unit serves the core) | Group A: "Value ___, because ___". Other groups need not write it and use the big idea to judge | McKee |

One more deliverable: 5 alternative hooks (Pixar rule 12), marking which one is the most obvious; by default do not pick that one.

### 3.2 Logline pattern (the form card decides; fill in the pattern first, then turn it into fluent sentences)

The "Logline pattern" row of each form card is how the logline of that film is written. Typical patterns of the four groups:

| Group | Pattern | Example |
|---|---|---|
| A follows the person | Who + wants + obstacle + change | See template A below |
| B follows the content | Problem -> method -> result; or a number -> what it means | See templates B and C below; data story: of 40 POCs last quarter only 9 entered the go-live plan, and of the 31 that were stuck 22 stopped at the same step (form: data story; numbers fictional) |
| C follows the interface | Who + uses it to complete what task | An SA doing a POC for the first time picks a template, fills in three parameters on the new platform and sees the first log line in three minutes (form: UI walkthrough; fictional) |
| D follows the rhythm | Name + one capability + for whom; or slogan + emotion | (Platform name): one command builds a POC environment, for SAs doing their first POC (form: launch reveal; fictional) |

The three below are early sketches, matching three forms:

**Narrative type** (template A, group A; one change in one person):
```
A [role + situation] wants [a specific goal], but [obstacle];
after [inciting event] happens, he [chooses / discovers], and as a result [change].
```

**Persuasive type** (template B, `before-after`; the audience is the hero):
```
[Audience] is used to [the current way of doing it], and assumes [the default view];
the film uses [a specific scene or evidence] to show [the point] and asks them to [a specific action].
```

**Explanatory type** (template C, `concept-explainer`; one question per screen):
```
When [audience] meets [a specific problem], [a method, at most 3 steps] gets them [a specific result];
the film demonstrates it once with [one case].
```

### 3.3 Logline counter-examples

| Counter-example | Problem | After revision |
|---|---|---|
| AI empowers SAs and improves solution quality across the board | Jargon; no protagonist, obstacle or change; it is a slogan | An SA who writes solutions with AI is stopped by one customer question, "why did you design it this way?"; he starts having AI question him in return, instead of only asking it for answers. (Series 1, form: first-person monologue) |
| This film introduces the three steps of the new handover process | A topic, not a story; no stakes | A CSM who has just taken over a customer has to answer the customer's questions on Monday, and the handover package holds a single zip file; at the next handover the predecessor leaves a three-column table. (form: before and after) |
| This film introduces five features of the new platform | A table of contents, not a task; five features side by side | An SA doing a POC for the first time picks a template, fills in three parameters on the new platform and sees the first log line in three minutes. (form: UI walkthrough; fictional) |
| Report on this quarter's POC data | A topic; no number and no "so what" | Of 40 POCs last quarter only 9 entered the go-live plan; of the 31 that were stuck, 22 stopped at the same step: nobody wrote acceptance criteria. (form: data story; numbers fictional) |
| All-new upgrade, major release | A slogan; no name, capability or audience | (Platform name): one command builds a POC environment, for SAs doing their first POC. (form: launch reveal; fictional) |
| The story of a team that overcame great difficulties and finally succeeded | Fits any film at all, which means it says nothing | Say which role, which difficulty, and how it was overcome |
| An SA learns to communicate better with customers | Abstract goal; no event; no obstacle | An SA gets thrown off by the first question in every customer meeting; he starts writing down, before each meeting, the three "whys" the customer will ask. |
| Through the 3A framework, a 30-day plan and a division-of-labor mechanism, move training from completion to application | Three things side by side, with no order; no person | The day after training ends, have the learners use it once on a real customer. (Keep only one thing; the other two are for the person on stage to say) |
| Our team ranked first in the region for POC success rate last quarter | The hero is "we"; the audience is only a spectator | The end of a POC is the customer saying the go-live plan themselves; if that is not achieved, the more beautiful the POC, the more the customer stops at the evaluation stage. |

### 3.4 Core line counter-examples

| Counter-example | Problem | After revision |
|---|---|---|
| Embrace change, create the future together | A slogan; no way to tell right from wrong | Stuck for 24 hours? Write three lines. Send them |
| About handover | A topic, not an assertion | The end of a handover is the next person answering the customer alone |
| Value learning in the AI era | Abstract; no action | Not whether it was handed over, but whether it was understood (Series 1, form: first-person monologue) |
| Smart, efficient, reliable | Three adjectives, no action, and no way to say for whom | One command builds the POC environment (form: launch reveal; fictional) |
| Use three tools, two mechanisms and one habit well | Not one sentence, a table of contents | Keep only the one ranked first |

### 3.5 Check with Made to Stick

- Simple: only one core; you can write the commander's intent, "even if everything else is forgotten, the audience must ___".
- Concrete: the logline contains one person, object, number, interface or moment that can be drawn.
- Unexpected: the hook is opposite to the audience's default view, and makes sense afterwards.

If a qualified core line cannot be written in three tries, stop, go back to 1.1, and attach the reason it is stuck (for example: "the one thing to do after watching" has two, and one cannot be chosen).

## 4. Structure (1.5, Screenwriter)

### 4.1 Four steps

1. Open the form card chosen at G0 and take, from its "Structure" row, the column closest to the film length (30 / 60 / 150 seconds); parts and shares start from there; a part that deviates from the form card by more than 20% needs a reason.
2. For each part write one sentence on "how it advances the core", then add one item by group:
   - Group A: 6-8 sentences of story spine (Pixar); write "until finally" and "ever since" first, then fill in the middle (Pixar rule 7).
   - Group B: the sub-question each part answers, with each sub-question raised by the previous part (because / so / but); the persuasive type can use the variant of the Pixar story spine.
   - Group C: for each task, goal -> action -> result.
   - Group D: the number of bars (BPM, beats per bar) and the energy of each part, 0-5.
3. With narration, compute the character cap of each part from the film length (4.4); without narration, write the dwell of each part (reading timing) or the number of bars (beat timing); see section 7.
4. Write one line per part (output format in 4.5).

### 4.2 Structure templates follow the form card; three sketches

Each of the 16 forms has its own structure (the "Structure" row of the form card, three columns: 30 / 60 / 150 seconds). The three below are early templates, sketches of three forms, to serve as a time reference for 60-300 second films with narration:

| Sketch | Matching form | When to use as a reference |
|---|---|---|
| Template A, narrative | Group A: `character-fable` (third person), `first-person-monologue` (first person); the conflict part of `dialogue-sketch` can also use it | The form card has no 180 or 300 second column, and the film is laid out longer |
| Template B, persuasive | `before-after` (what is <-> what could be, Duarte) | Same as above; also the persuasion structure of report-style films |
| Template C, explanatory | `concept-explainer` | Same as above; the 150-second column of the `concept-explainer` form card is scaled from it |

The other 13 forms (scale journey, timeline, data story, list countdown, the two interface forms, the four group D forms, talking head plus graphics, multi-character sketch) have no sketch; use the form card directly.

**Template A: narrative (group A; one change in one person)**. Sources: Short Film, McKee, Pixar.

| Beat | Function | Share | 60 s | 120 s | 180 s | 300 s |
|---|---|---|---|---|---|---|
| Hook | The inciting event or an unusual picture, starting at second 0, no background first | 8-10% | 0-6 | 0-10 | 0-15 | 0-25 |
| Setup | Who the protagonist is, his "every day", what he wants, his viewpoint | 10-15% | 6-14 | 10-25 | 15-40 | 25-65 |
| Conflict | At least two "thought ... but ..." beats, each harder than the last; the stakes appear here | 35-40% | 14-36 | 25-72 | 40-110 | 65-185 |
| Turn | The choice or discovery under crisis; the protagonist's own action | 15-20% | 36-47 | 72-95 | 110-140 | 185-235 |
| Ending | The new normal (set against the "every day") + core line (+ call to action) | 15-20% | 47-57 | 95-115 | 140-175 | 235-295 |
| End frame | A still frame; the person on stage picks up | 3-5 s | 57-60 | 115-120 | 175-180 | 295-300 |

**Template B: persuasive (`before-after`; Duarte's what-is / what-could-be structure)**. Source: Duarte.

| Beat | Function | Share | 60 s | 120 s | 180 s | 300 s |
|---|---|---|---|---|---|---|
| What is | The world the audience knows, with one specific scene | 12-13% | 0-8 | 0-15 | 0-22 | 0-35 |
| Call | The first turn: a fact or event that makes the status quo untenable | 7-8% | 8-13 | 15-25 | 22-35 | 35-55 |
| Contrast | Back and forth between what is <-> what could be; once for 60 seconds, twice for 2 minutes, 3-4 times for 3-5 minutes, each more specific | 45-50% | 13-40 | 25-80 | 35-120 | 55-205 |
| Call to action | The second turn: one specific action (who, when, what) | 8-10% | 40-46 | 80-92 | 120-137 | 205-230 |
| New bliss | The picture after doing it + core line | 18-22% | 46-57 | 92-115 | 137-175 | 230-295 |
| End frame | A still frame | 3-5 s | 57-60 | 115-120 | 175-180 | 295-300 |

When a handoff to the person on stage is needed (Duarte), the film stops after the call or after the first contrast, and the person on stage tells the call to action and the new bliss; then reallocate the time according to the beats the film actually carries.

**Template C: explanatory (`concept-explainer`; one question per screen)**. Sources: Stick (concreteness, story), Duarte (from data to meaning).

| Beat | Function | 60 s | 120 s | 180 s | 300 s |
|---|---|---|---|---|---|
| Opening question | One specific scene raises the question; no definition first | 0-8 | 0-12 | 0-18 | 0-30 |
| Point 1 | Conclusion heading -> reason -> one example | 8-40 | 12-45 | 18-65 | 30-110 |
| Point 2 | Same; joined to point 1 with "because / so / but" | - | 45-78 | 65-112 | 110-190 |
| Point 3 (optional) | Same | - | - | 112-150 | 190-255 |
| Wrap-up | Answer the opening question + core line | 40-50 | 78-100 | 150-165 | 255-275 |
| Call to action | One specific action | 50-57 | 100-115 | 165-175 | 275-295 |
| End frame | A still frame | 57-60 | 115-120 | 175-180 | 295-300 |

Cap on the number of points of the explanatory type: 1 for 60 seconds, 2 for 2 minutes, 3 for 3-5 minutes. Cut anything beyond that; give what is cut to the person on stage or make it an appendix.

**General rules of structure** (any form):
- Every part can state "how it advances the core"; if it cannot, delete it or merge it into the neighboring part.
- Breathing parts (pure picture, stillness, music passages) are marked separately and are not judged on "advancing". For a film with narration, the total length of breathing parts does not exceed 10% of the film; this does not apply to group D and films without narration (picture and music are the body).
- At most one S.T.A.R. moment in the whole film (Duarte), with the second and the type marked (demo / quotable line / picture / story / number). The reveal of a launch reveal, the big number of a data story, the step of a UI walkthrough that best shows the value can each be it.
- The music stops completely 0-2 times, with a reason; if there is one it goes first to the S.T.A.R. moment (stage 2.3); group B pulls the groove out instead of a full stop; in group D the music is the main axis, written as one stillness in the whole film (stage 2.1).
- Part times are a starting point, not a fixed rule. For parts where measured timing and plan differ by more than 30%, mark them in the timing report, and the Director draws the intensity curve at 2.1 from the measured values.

**Added for group A** (McKee): the opening value and closing value of each beat differ; the last change is the biggest of the whole film and irreversible.

**Corresponding requirements for groups B, C and D** (details in the "Form scoring items" of the form card): group B gives each part one new piece of information and answers one sub-question; in group C each task stops on a visible result, and a state that must be understood holds >= 2.5 seconds; in group D the energy of each part differs from the previous one, and there is build-up before the reveal.

### 4.3 Measured comparison: the template is not the only shape

The actual times of the five acts of Series 1 (form: first-person monologue; 116.2 seconds): act 1 1.2-19.3 s, act 2 20.6-32.0 s, act 3 33.4-56.9 s, act 4 58.3-93.8 s, act 5 95.2-113.6 s, end frame about 2.6 s. Its big turn ("not whether it was handed over, but whether it was understood") is at 44.0 seconds, about 38% in, much earlier than the turn position of template A; afterwards 35 seconds tell the "could be" and 20 seconds close. This is a mix of template A and template B: the first half is one person's story and the second half is the persuasion structure. Such mixing is allowed on condition that the structure states which beat of which template each part uses.

A comparison without narration, with the structure written by beats: `sample-agent-30s` (30 seconds, form: launch reveal) at 120 BPM, 1 bar = 2 seconds; opening 0-4 s (8 beats), six steps 4-22 s (3 seconds each = 6 beats), flywheel 22-26 s (8 beats), closing 26-30 s (8 beats), one beat of silence at 25.5 s and a hit at 26.0 s entering the closing (section 2 of `sample-agent-30s/PROMPT.md`). The structure writes only beat counts and makes no character budget. A similar layout in the open-source prompts: `howdevelop-733090` (15 seconds, launch reveal) hook 0-2 s, four capabilities 2-11.5 s, reveal 11.5-15 s.

### 4.4 Word budget (with narration)

**A film without narration has no word budget**: group D computes the full length from the number of bars (7.5), and groups B and C without narration compute the full length from unit dwell (7.6); the words of on-screen text are controlled by 6.4.

**Two speaking-rate bases** (you must write which one is used; counts in words for English; the Series 1 column is a Mandarin film, counted in Chinese characters):

| Basis | How computed | Used for | Series 1 measured (form: first-person monologue) |
|---|---|---|---|
| Whole-film rate | Total words of narration / full film length | Making the word budget before writing | Mandarin narration only: 382 characters / 116.2 s = about 3.3 characters/s (English lyrical tier: about 1.8 words/s) |
| Pure reading rate | Total words of narration / sum of the audio durations of all sentences (the "words/s" printed by `tts.py`) | Checking in the read-through whether the reading is rushed | Mandarin narration only: 382 characters / 95.9 s = about 4.0 characters/s; single sentences 2.9-5.9, median about 4.0 (English lyrical reading: about 2.2 words/s) |

**Rate tiers (whole-film basis, English)**: lyrical 1.8 words/s (restrained narrative, style C and Series 1 in their English form); normal explanation 2.0-2.2 words/s (style A and similar); fast 2.4 words/s (only when information is dense and subtitles back it up throughout). The budget follows the tier of the world: cinematic story 1.8, realistic drama 2.0, keynote 2.2, hand-drawn whiteboard 2.3, brand beat 2.4, flat infographic 2.6 words/s; the 2.6 of the flat infographic is above the fast tier of this table, so use subtitles throughout when using it. (`voice.rate_cps` in `kit/worlds/*.json` is in characters per second, about 14 for English and 4.5 for Mandarin; the values currently stored there, 3.3 to 5.5, are the Mandarin ones.) Mandarin narration only: the tiers in characters per second are lyrical 3.3 (style C, Series 1), normal explanation 4.0-4.5 (style A), fast 5.0; the 6.7 characters/s of style B is the result of 1.5x playback and is not a default tier; the worlds are 3.3, 4.2, 4.5, 4.7, 5.0 and 5.5.

**Budget formula**:
```
word cap = (film length - end frame - planned segments without narration) x whole-film rate
```
Series 1 check (form: first-person monologue; Mandarin narration only): (116.2 - 2.6) x 3.3 = about 375 characters, actual 382, an error of about 2%.

| Film length (end frame) | Lyrical 1.8 | Explaining 2.0 | Explaining 2.2 | Fast 2.4 |
|---|---|---|---|---|
| 60 s (end frame 3 s) | 103 words | 114 words | 125 words | 137 words |
| 120 s (end frame 5 s) | 207 words | 230 words | 253 words | 276 words |
| 180 s (end frame 5 s) | 315 words | 350 words | 385 words | 420 words |
| 300 s (end frame 5 s) | 531 words | 590 words | 649 words | 708 words |

(Mandarin narration only: the same table in characters, at 3.3 / 4.0 / 4.5 / 5.0 characters/s, is 188 / 228 / 256 / 285 for 60 s, 379 / 460 / 517 / 575 for 120 s, 577 / 700 / 787 / 875 for 180 s and 973 / 1180 / 1327 / 1475 for 300 s.)

The table does not deduct "planned segments without narration"; when there are pure-picture segments (an opening without narration, music passages) subtract them from the film length first. The word cap of each beat = seconds of that beat x the rate tier.

**Already aligned with the other playbooks**: an earlier style rule used "duration x rate x 0.85"; the whole-film rate (1.8 words/s lyrical; Mandarin narration only: 3.3 characters/s) already includes pauses, and multiplying by 0.85 deducts the pauses twice (by that formula Series 1 could only have about 325 characters, but 382 were written, Mandarin narration only). The formula above replaces it, and section 2 of `craft-playbook.md` uses the same formula.

**The budget is a cap, not a target**: if the words are below budget, do not add sentences to fill it (Duarte: brevity is itself a value).

### 4.5 Output format of the structure

```
[Structure] (general part, filled for any form)
Form: <form card short name> (chosen at G0); driver: narration / dialogue / on-screen text / interface action / music beat
Length: target ___ s / cap ___ s; structure column used: 30 / 60 / 150 s
With narration: rate tier ___ words/s; without narration: BPM ___, ___ beats per bar (beat timing) or reading timing
Part table:
  | Part | Start-end second (or bar) | Share | Form card share | Basic units | How it advances the core | Word cap / dwell |
S.T.A.R. moment: second ___, type (demo / quotable line / picture / story / number)
Music full stop or stillness: second ___ (0-2 places, with reasons)
Handoff (if any): the last sentence or last screen of the film ___, the person on stage picks up ___

[Additional for group A]
Story spine:
  Once upon a time, ...
  Every day, ...
  But one day, ...
  Because of that, ...
  Because of that, ...
  Until finally, ...
  Ever since then, ...
Main value: ___ / ___ (McKee)
Controlling idea: value ___, because ___
Which level the opposing force is on: inner / relationship / institution (not AI, not some team)
Stakes: if he fails (if the audience does not act), ___ will happen
Add a column to the part table: opening value -> closing value

[Additional for group B] the sub-question each part answers; the connectors between sub-questions (because / so / but); for a data story, the source of the basis of every number (row number of the 1.4 table)
[Additional for group C] each task: goal -> action -> result; what the result looks like on screen; how many states must be understood
[Additional for group D] bars and energy 0-5 of each part; in which bar the reveal comes; where the one stillness of the whole film is
```

## 5. Unit table (1.6, Screenwriter)

The kind of unit table follows the "Unit table" row of the form card. The typical formats of the four groups are below; each part has at least one unit.

### 5.1 Scene card (group A)

One card per major scene (10-40 seconds).

```
[Scene card] Scene N of M (matching beat: ___)
Time: ___ s - ___ s (duration ___ s, character cap ___, actually written ___)
Where: (a place that can be drawn + time + light, e.g. cold-toned meeting room, afternoon)
Who: (role; at most two characters per scene)
Wants: (the protagonist's specific goal in this scene)
What is in the way:
Opening value -> closing value: (+ / - / ++ / --)
What changes: (one sentence; the turning point is at sentence ___ / the picture "..."; by: action / reveal)
Which part of the core it serves: advancing the idea / advancing the counter-idea / setup / call to action / breathing room
Picture:
  - Main picture:
  - The object or action that carries the change:
  - On-screen text (if any, at most 6 words):
Narration:
  | Sentence no. | tts (how it is read) | sub (subtitle; only when different from the reading) | Words | Exposition / action | Can the picture replace it: keep / change to picture / delete |
Sound: (narrative sound; is this scene silent)
Emotion: (one sentence, for the Voice Director to write the tone instruction)
Shot intent (for the Director): question / contrast / cause / list / number / turn / key line / ending
```

### 5.2 Information card (group B)

One card per screen, layer, time node or data point.

```
[Information card] N of M (matching part: ___)
Time: ___ s - ___ s (dwell ___ s; a screen that must be "understood" >= 2.5 s)
Which question this screen answers: (one sentence, raised by the previous screen: because / so / but)
What new information it gives: (one sentence; what the audience would know less if this screen were deleted)
What is read on screen: (<= 4 words per line, at most two lines; a number carries its basis, basis at row ___ of the 1.4 table)
How the picture moves: (the mechanism moves by itself, one more layer on the same diagram, morphing in place; no whole-screen page change)
Narration (if any): | Sentence no. | tts | sub | Characters | Can the picture replace it |
Shot intent (for the Director): question / cause / list / number / layers / chart / contrast
```

Example (form: concept explainer; the subject is taken from `parkerrex-701462` "explain a token bucket rate limiter"; picture and numbers fictional):

```
[Information card] 2 of 5 (matching part: what it is)
Time: 8 - 16 s (dwell 8 s)
Which question this screen answers: When many requests arrive, why are some rejected? (raised by screen 1, "the same endpoint, sometimes 200 and sometimes 429")
What new information it gives: every request must take one token, and the bucket refills at a fixed rate
What is read on screen: "Refills 10 per second" "Bucket holds 20"
How the picture moves: tokens drop into the bucket one by one; an incoming request takes one; when the bucket is empty the request turns gray
Narration: | 3 | Every request first takes one token from the bucket. | - | 9 words | keep |
Shot intent: cause
```

### 5.3 State table (group C)

One row per interface state or message.

```
[State table] Task N: goal ___
| # | Interface state (what is on screen) | Action (who clicks what, types what) | Result (the visible change on screen) | Dwell (seen 1-2 s / understood >= 2.5 s) | Anchor (beat number or unit) |
```

Example (form: UI walkthrough; fictional):

```
[State table] Task 1: build a POC environment
| 1 | A blank "new" page with one button, "New environment" | The cursor moves to the button, click | A template list pops up | 1.5 s (seen) | B(1,1) |
| 2 | Template list | Choose "Agent POC" | The list collapses into one card with three parameter fields | 2.5 s (understood) | B(2,1) |
| 3 | Parameter card | Enter region, instance count, owner | The "Create" button lights up | 2.5 s | B(3,1) |
| 4 | Progress bar | - | The first log line appears: "Environment ready" | 3 s (the result, longest of the section) | B(5,1) |
```

### 5.4 Beat sheet (group D)

One row per beat or bar.

```
[Beat sheet] BPM ___; ___ beats per bar; full length ___ bars + end frame ___ s
| Bar.beat | What text appears on screen (<= 4 words) | What event happens | Energy 0-5 | Music (kick, drop, stillness) |
```

Example (form: launch reveal; rewritten from the beats in section 2 of `sample-agent-30s/PROMPT.md`, the text is fictional):

```
[Beat sheet] BPM 120; 4 beats per bar; full length 15 bars = 30 s
| 1.1 | - | A gold dot drops in the black | 2 | Kick enters |
| 3.1 | "01 Define" | The first step card lands | 3 | - |
| 12.1 | - | Six cards assemble into a flywheel | 4 | Crescendo |
| 13.4 | - | The only still beat of the whole film | 0 | Full stop |
| 14.1 | Name + one line | Hit, the wordmark lands | 5 | Hit |
```

### 5.5 Filling rules

General (any unit table):
1. Every unit must state the new thing it gives the audience: for group A it is "what changes", for group B "what new information", for group C "the result", for group D "what event happens". If it cannot be filled in, the unit does not hold: fill it in, merge it into a neighboring unit, or delete it.
2. It must be drawable: write objects, interface elements, numbers, light, positions; do not write "a warm atmosphere" or "a feeling of technology" (Short Film).
3. With narration, judge every sentence on "can the picture replace it". Where it can, move it into the picture column and delete or shorten the narration (Short Film).
4. Put background information at the moment the audience needs it, not at the start (McKee).
5. For synthetic cases and mock-up interfaces, add a small corner text on screen, "Plot is a synthetic case" or "Mock-up interface".
6. After writing: for films with narration and dialogue, copy them in order into `lines` of `tools/script.json`: one entry per sentence, `act` holds the act number (or part number), `tts` is the reading, `sub` is written only when the subtitle differs from the reading, `gap` holds the pause (6.3); the one-sentence tone instruction of each act in `acts` is written by the Voice Director at 1.7. Units without narration go into `units`.

Added for group A:
7. If exposition takes more than half of the scene, rewrite it into action sentences (Short Film).
8. At most two characters per scene; character lines also have to be synthesized by TTS, so by default do not write character dialogue; when needed, one or two lines per scene at most (Short Film). The dialogue turns of `dialogue-sketch` follow the form card.

Added for group B: one screen answers one question; at most one number per screen. Added for group C: every step stops on a result, not only on what was pressed. Added for group D: adjacent beats do not use the same picture (`pound75423-464968`); few words, one phrase per beat.

## 6. Writing rules for narration and on-screen text

6.1-6.3 are the rules for films with narration or dialogue; 6.4 is the rule for on-screen text, used in any form (in a film without narration, on-screen text is the entire language).

### 6.1 Fifteen rules

1. **One meaning per sentence.** Test: can this sentence be split into two sentences that each stand alone? If so, split it.
2. **Sentence length**: aim for 8-14 words per sentence; hard cap 18 words, because a subtitle has at most two lines of 42 characters (about 7 words) each, so a sentence above about 14 words needs a third line or has to be split; one subtitle corresponds to one narration sentence and does not span sentences. Mandarin narration only: explanation sentences within 25 characters and lyrical sentences within 20 are suitable, hard cap 40 characters (two subtitle lines of 22 characters); the longest sentence of Series 1 is 36 characters, median 18 (form: first-person monologue, lyrical tier).
3. **Say the event or the conclusion first, then the reason.**
4. **Spoken language**: read aloud it sounds like a colleague talking. No written connectors (therefore, however, in summary, meanwhile), no "Hello everyone, today we will talk about".
5. **No jargon and no empty adjectives**: empower, closed loop, leverage, "get it working end to end", deep, comprehensive, significant, huge.
6. **Use concrete nouns and verbs**, not abstract nouns (efficiency, experience, value, capability). No more than two abstract words in the whole film (Stick).
7. **Do not restate the picture.** A sentence already written as large text on screen does not get a subtitle.
8. **Numbers**: at most one number per sentence; at most 2-3 in the whole film; each with a basis (Duarte). Subtitles write digits, and where the reading needs it, `tts` writes them out in words ("$1.2M" as "one point two million dollars"; years and ranges as the voice should say them). Every number is followed by "what this means".
9. **English abbreviations**: only those in the audience's known vocabulary. In the read-through, listen to how each one is read; if it is read wrongly, change the `tts` field (for example spell it as separate letters), and leave the subtitle as is.
10. **Person**: choose one for the whole film (first or third) and do not switch midway; turning to "you" at the end is fine, but only once (the last sentence of Series 1, "Let it be your partner too", form: first-person monologue; sentence 18 of "Stuck for 24 hours", "The customer is waiting for an answer, not for you to tough it out alone", form: character fable). Talking head plus graphics says "you" to the audience from start to finish, which does not count as switching person; concept explainers mostly use "you" or no subject.
11. **Pauses**: control them with full stops, commas and `gap`; do not pile up ellipses. Series 1 used a dash ("I was thinking --", form: first-person monologue); in the read-through confirm that it is read with a sense of pause. In explainer films pauses mostly go before the picture that has to be read (for example "leave 3-4 seconds before the three lines of original text appear", see 6.3), not at emotional points.
12. **Do not write emotion into the narration**: do not write "I am sad" or "what is exciting is"; emotion is written in the unit table (for group A the "Emotion" field of the scene card) and left to the Voice Director and the picture.
13. **At most one parallel or rhetorical-question series in the whole film.** The four "would it ...?" of Series 1 are the only such series in the film, and each sentence goes further than the one before (form: first-person monologue). The five escalating lines of a manifesto film are the same kind of device: `techhalla-498547` "1. STOP SCROLLING 2. AI VIDEO ISN'T EXPENSIVE 3. BAD PROMPTING IS 4. WORKFLOWS > WISHES 5. STEAL THE PROMPT" (form: manifesto / kinetic type); the whole film is this one series and nothing else parallel is added.
14. **The core line appears once or twice in the whole film**: the first time at the turn or in the ending, the second time in the hold at the end of the film (Stick).
15. **For every sentence you must be able to answer "if it is deleted, what will the audience know less?"** If you cannot answer, delete it.

### 6.2 Per-sentence checklist (the Screenwriter goes through every sentence; the reviewer spot-checks)

```
Sentence no. | Characters (<= 40) | One meaning? | Exposition/action | Can the picture replace it | Any jargon or abstract word | If there is a number, where is the basis | What is lost if deleted
```

### 6.3 Default pauses (written into `gap` of `script.json`)

The first three rows of the table below are measured on the lyrical tier (Series 1, a Mandarin film at 3.3 characters/s; English lyrical tier 1.8 words/s) from Series 1 (form: first-person monologue). For films on the explaining tier (English 2.0-2.2 words/s; Mandarin 4.0-4.5 characters/s) and the fast tier, sentence gaps within the same part can be shortened to 0.3-0.5 seconds and gaps between parts to 0.8-1.0 seconds (suggested values, not yet measured); pauses are mainly kept for "the picture that must be read" (row 4), not for emotion.

| Position | Default (lyrical tier) | Basis |
|---|---|---|
| Between sentences in the same act | 0.5-0.8 s | Series 1 measured 0.44-0.80 s; `tts.py` defaults to 0.5 s when `gap` is not written |
| Between acts | 1.2-1.5 s | Series 1 measured 1.31-1.42 s |
| Before the core line and the S.T.A.R. moment | about 1.0 s | About 1.0 s before the key sentence of the climax part of Series 1 |
| Planned pure-picture segment | Written into the `gap` of the next sentence as the picture needs | Example: three lines of text to read on screen need at least 3-4 s |
| End frame | 3 s or more | Note that when `tail_s` is not set, `tts.py` of the starter defaults to 2.6 s; write `"tail_s": 3.0` or longer in `script.json` |

### 6.4 On-screen text (any form)

In films without narration (group D, most of group C, some of group B) on-screen text is the entire language; in films with narration, on-screen text and narration each carry half. The rules come from items 5, 8 and 9 of section 6 of the form survey (475 open-source prompts):

1. **No more than 4 words per line** (and at most 24 characters; Mandarin text only: about 4-10 Chinese characters), at most two lines; complete sentences are left to the narration or the end card (`daniel-haida-636937` at most 3-4 words per sentence; `techhalla-498547` "Supporting crumbs (mono, <=18 chars, never full sentences)").
2. **No full stop on on-screen text** (`twoclipping-000267` "No full stops in on-screen text."); the slogan of the end card is an exception, decided by the world.
3. **The old text leaves first, then the new text arrives**, never stacked in the same place (`brainextends-606193` "Outgoing titles must disappear before incoming titles occupy the same space").
4. **It must be understood on mute**: with the sound off, looking only at on-screen text and picture you can read the core and the main information of each part (`howdevelop-733090` "The story must also work muted.").
5. **Write what the subject learns, not abstract words and animation jargon** (`ik-builds-585923` "Name what the product learns, never the abstraction.").
6. **Dwell**: only 1-2 s to be "seen"; >= 2.5 s to be "understood"; for a long sentence count 3 words per second (minimum hold = 1 second + words / 3; Mandarin narration only: 4 characters per second) (reading timing, 1.7).
7. With narration, a sentence already written as large text on screen gets no subtitle (`nosub`); narration and on-screen text must not say the same sentence and also write different words (the audience would read one sentence and hear another).

## 7. Timing rules (1.7)

The timing method follows the "Timing" row of the form card: narration- or dialogue-driven films use read-through timing (7.1-7.4, Voice Director); music-driven films use beat timing (7.5, Composer and Sound Designer); on-screen-text-driven films use reading timing (7.6, Screenwriter). One film can mix them, for example read-through timing for the narrated part and beat timing for the end card.

### 7.1 Steps of read-through timing

1. Synthesize the whole piece in one go with the final voice (`speaker` in `script.json`) and the tone instruction of each act (`acts`), without picking good versions sentence by sentence: `python3 tools/tts.py`.
2. Read the output of `tts.py`: start and end time of each sentence, total narration words (and characters), pure reading rate, full length; keep `tools/timeline.json` on file.
3. Compute the whole-film rate = total words / full length.
4. Judge by 7.2; give cutting suggestions in the order of 7.3.
5. Hand `build/voice_only.wav` to 1.8: the Script Reviewer agent reads the report, and at the gate the human listens to this audio.
6. After the Screenwriter revises, do the whole read-through again until the judgment passes.

### 7.2 Judgment

| Check | Pass | If not passed |
|---|---|---|
| Full length vs hard cap | Not above `duration_cap_s` | If over, it must be cut and does not go to 1.8 |
| Full length vs target | Within 5% over the target | 5-10% over: the Screenwriter cuts sentences and re-reads; more than 10% over: go back to 1.5 and reallocate the beats |
| Full length shorter than target | Not a problem | Do not add sentences; check whether there is enough breathing room; the Producer may change the target to the measured duration |
| Whole-film rate vs rate tier | Not more than 10% above the rate tier | Cut sentences; do not speed up the TTS to fit words in |
| Pure reading rate of a single sentence | Lyrical <= 2.5, explaining <= 3.0 words/s (initial thresholds; Mandarin narration only: <= 5.0 and <= 6.0 characters/s) | Listen to the sentences above it by hand; if it sounds rushed, split the sentence or cut words |
| Duration of each beat vs structure | Deviation within 30% | Mark it and hand it to the Director for 2.1 |
| Pronunciation | Abbreviations, acronyms, numbers, product names and homographs are all read correctly (Mandarin narration only: polyphonic characters too) | Change the `tts` field, leave the subtitle as is |
| Tone | The tone at sentence ends matches the "Emotion" of the scene card | Change the tone instruction or `gap`, not the words |
| End frame | 3 s or more | Change `tail_s` |

### 7.3 Order of cutting when over time

1. Sentences or units that do not advance the core (group A: not on any turning point; B: giving no new information; C: bringing no visible result; D: beats with no event).
2. Sentences the picture can replace (marked "change to picture" in the unit table).
3. Sentences that repeat the meaning, merged into one.
4. Adjectives, adverbs, connectors.
5. If it is still over after all the above are cut, go back to 1.5 and delete a beat, a point, a task or a few bars.

Not allowed: speeding up the TTS to fit in words; deleting the core line; in group A, deleting the sentence about the stakes; squeezing a unit that must be "understood" below 2.5 seconds.

### 7.4 Read-through report template (read-through timing)

```
[Read-through report] version ___; voice ___; date ___
Full length: measured ___ s / target ___ s / cap ___ s -> pass / cut sentences and re-read / back to 1.5
Narration: ___ words; pure reading ___ s (___ words/s); whole film ___ words/s (rate tier ___)
By beat:
  | Beat | Planned seconds | Measured seconds | Deviation |
Sentence problems (list only the sentences with problems):
  | Sentence no. | Characters | Duration | Characters/s | Problem (pronunciation / tone / rushed / tongue-twisting) | Suggestion |
Cutting suggestions (in the order of 7.3):
  | Sentence no. | Suggestion | Seconds saved | Reason |
Audio: build/voice_only.wav
```

### 7.5 Beat timing (music-driven, Composer and Sound Designer)

1. Set the BPM, beats per bar and bars per part, and write `tools/beats.json` (`tools/beats.py` does not exist yet; until then compute by hand and write it into `docs/1.7-timing.md`). 120 BPM is the most common, 1 bar = 2 seconds (form survey, section 6, item 2: 33 prompts require cuts on the beat, `twoclipping-402193` "120 BPM, 7 bars, something happens on every beat.").
2. Full length = bars x seconds per bar + end frame.
3. Every event in the beat sheet (5.4) lands on a beat; the dwell of on-screen text is not shorter than item 6 of 6.4 (a text to be understood >= 2.5 seconds = 5 beats at 120 BPM).
4. Judgment: the full length does not exceed the cap; every event lands on a beat; the reveal and the one stillness of the whole film land on the bars that are written down.

A spoken-style manifesto does not force dance-music beats and lays out cues by phrase and pause (`gdgtify-929495` "Use a cue sheet based on phrases, pauses, and emphasis."): such a film uses reading timing or read-through timing.

### 7.6 Reading timing (on-screen-text-driven, Screenwriter)

1. Dwell of each unit = only 1-2 s to be "seen"; >= 2.5 s to be "understood" (`bilimfili1-459762` "each feature stays on screen for at least 2.5 seconds"); for a long sentence count 3 words per second (minimum hold = 1 second + words / 3).
2. Add them up for the full length, then add the end frame.
3. Judgment: the full length does not exceed the cap; no unit is below 1 second; every unit that must be understood is >= 2.5 seconds.

```
[Timing report] version ___; method: read-through / beat / reading; date ___
Full length: ___ s / target ___ s / cap ___ s -> pass / recompute after cutting / back to 1.5
Beat timing: BPM ___, ___ bars x ___ s + end frame ___ s; events not on a beat: ___
Reading timing: number of units ___; below 1 s: ___; must be understood but < 2.5 s: ___
By part: | Part | Planned | Measured | Deviation |
```

## 8. Script review scoring sheet (1.8, Script Reviewer)

Score = **general items** (8 items, scored for any form) + **form items** (the "Form scoring items" of the form card, 4-6 items), all in 8.2. The form dimension of the final review (4.1) uses the same set of form items (`craft-playbook.md` section 10).

### 8.1 Review discipline

- The reviewer does not take part in the writing. They read only the audience and purpose card, the form card chosen at G0, the core card, the structure, the unit table, `script.json` and the timing report, and do not read the Screenwriter's thinking.
- Structure first, then text. The first round gives only structure comments (general items 2, 3 and 7 and all the form items); once the structure is settled it gives text comments (general items 4 and 6 and the sentence rules of section 6).
- Cutting comes first. If something can be cut, do not add; when suggesting new content, give an equal cut at the same time.
- Each comment is written as "problem + evidence (unit no. / sentence no. / second)", may come with a way to fix it, but how to fix it is decided by the Screenwriter (Pixar Braintrust).
- One row per unit: group A fills the McKee five-step record; group B fills "what this screen answers and what the new information is"; group C fills "what the result of this step is and how long it stayed"; group D fills "what the event of this beat is and how much energy".
- Precedents are compared only if the "applicable forms" include the form of this film (`knowledge/judgments/README.md`); those that do not apply are written "not applicable" and cost no points.
- Default number of rounds: 2 for structure, 1 for text; the `max_review_rounds` in the team file decides. If the same comment is still there in the second round, escalate it to a human.

### 8.2 Scoring sheet: general items + form items

**General items** (each 0 / 1 / 2 points, full score 16):

| # | Item | 2 points | 1 point | 0 points | Source | Veto |
|---|---|---|---|---|---|---|
| 1 | Core line | One sentence, within 10 words, spoken, an assertion; appears in the script (narration, on-screen text or end card), held at the end of the film | Present, but a topic, too long, or not held | None, or more than one | Stick, Duarte | Veto at 0 |
| 2 | Opening hook | Within the first 10% of the length (no later than 10 seconds) it starts from something the audience cares about, with an anomaly: a specific moment, a question, an unusual number, a picture; the first picture with content is no later than 2 seconds | The opening is right but has no anomaly; or the hook comes later than 10% | Starts from background, a team introduction, greetings or a logo sting | Duarte, Stick; form survey section 6 item 1 | |
| 3 | One thing only | One idea in the whole film; delete any one unit and the film breaks | One unit could be deleted | Two lines, or two cores | Short Film, Pixar rule 5 | |
| 4 | Concrete | Every unit has an object, action, interface or number that can be drawn; no more than 2 abstract words in the film; narration and on-screen text are spoken and free of jargon (section 6) | Some units abstract, or a few sentences bookish or too long | Abstract throughout | Stick, Short Film | |
| 5 | Credible and red lines | Numbers have a basis; synthetic cases and mock-up interfaces are labeled; no personal names, customer names or product names; AI is not the villain; no exaggeration (a plan presented as launched, a ratio claimed from too small a sample) | (This item has no 1 point) | Any one violated | Stick, J-08, J-10 to J-12 | Veto at 0 |
| 6 | Picture first / readable on mute | With the sound off, picture and on-screen text alone give the core and the main information of each part; with narration every sentence is marked as to whether the picture can replace it, and those that can have been handled | Some parts are understood only through narration; or marked but not handled | With the sound off you cannot tell what it is about; or not marked | Short Film; form survey section 6 item 8 | |
| 7 | Structure and rhythm | Part shares deviate from the form card structure by <= 20% (with a reason if more); the intensity rises and falls (by the form card curve: group A emotion, B/C attention, D energy) with no plateau longer than 15% of the length; the ending lands on the last part of the form card structure (group A new normal or invitation, B answer to the opening question, C result, D hold on the end card; with a handoff, it stops at the handoff point) | One item does not match | Two or more do not match | Stages 1.5 and 2.1; Duarte | |
| 8 | Length | Measured timing does not exceed the cap and is within 5% over the target | 5-10% over the target | Over the cap | This manual 7.2, 7.5, 7.6 | Veto if over the cap |

**Form items** (the "Form scoring items" of the form card):

- Every form card has 4-6 form scoring items, each 0 / 1 / 2 points, with at most 1 veto item. At 1.8, score item by item following the form card, and write the evidence as a unit number or a second.
- If a form card has not yet written form scoring items, say "the form card gives no scoring items" in the report, judge by the general items only, and leave it to the human at G1.
- Typical items (the form card decides): group A value change, credible turn, protagonist (reference items in 8.4); group B one new piece of information per screen, sub-questions that build on each other; group C every step shows its result clearly, the 2.5-second rule; group D every beat has an event, the four steps of the reveal, readable on mute.

**Pass line and veto**:

- **Pass**: general items >= 12 / 16, and form items >= 70% of the form-item full score (>= 7 when 5 items give 10 points), and no veto item.
- **Veto items** (if any one occurs it does not pass, regardless of the total): general item 5 "Credible and red lines" at 0; item 1 "Core line" at 0; item 8 "Length" over the cap; the item marked as veto in the form card at 0.
- When the line is not passed, 0-point items and veto items go under "Must change" and 1-point items under "May change".
- A calculation: an explainer film that is well written but has no protagonist and no value turn could get at most 19 / 28 on the 14-item sheet of v0.1 (protagonist, value change, conflict and turn, 4 items, could only get 0, and structure and rhythm at most 1), could not clear the 22-point line, and "value change per scene" at 0 was a direct veto. Under this sheet, the general items can reach the full 16, and the form items are scored on the 5 items of `concept-explainer` (one new piece of information per screen, sub-questions that build on each other, the mechanism moves by itself, example before definition, back to the opening question), so it is no longer penalized for lacking a protagonist; an Series 1-style monologue film is scored on the same general items, with the form items replaced by the 5 items of `first-person-monologue`.

### 8.3 Review report template

```
[Script review] round ___ (structure / text); reviewer did not take part in writing: yes; form: <short name>
General items: ___ / 16; form items: ___ / ___ (>= 70%: yes / no); veto: none / general item ___ / form item "___"
General items one by one:
  | # | Score | Evidence (unit no. / sentence no. / second) | Problem |
Form items one by one (following the form card):
  | Item | Score | Evidence | Problem |
Record per unit: (group A five-step record / B question and new information / C result and dwell / D event and energy, one row per unit)
Precedent comparison: list only those that apply to the form of this film; for those that do not apply write "not applicable (applicable forms: ...)"
Must change: (0-point items, veto items)
May change: (1-point items)
Cutting suggestions (by seconds saved, most first):
  | Sentence no. / unit no. | Suggestion | Seconds saved | Matching scoring item |
Conclusion: can be locked, hand to G1 / send back to the Screenwriter (structure) / send back to the Screenwriter (text) / back to 1.1 / the form does not fit, back to G0
```

### 8.4 Group A reference items (cited by the group A form cards such as `first-person-monologue`)

The items of the v0.1 sheet that rewarded only narrative were moved here. The group A form cards choose among them and rewrite them; the veto item is set by the form card (the `first-person-monologue` card makes "value change" the veto item).

| Item | 2 points | 1 point | 0 points | Source |
|---|---|---|---|---|
| Protagonist | A specific role, with a specific desire and a viewpoint | Has a protagonist but the desire is abstract or there is no viewpoint | No protagonist, or the protagonist is "our team" | Short Film, Pixar rule 13 |
| Value change per scene | The opening and closing values of each scene differ, and the turning point can be pointed to in a sentence or picture | One scene does not turn | Two or more scenes do not turn | McKee |
| Credible turn | Caused by the protagonist's choice or discovery, with setup before it | Has setup, but the turn is announced by the narration, or is close to coincidence | Relies on coincidence, a leader stepping in, or a system going live | McKee, Pixar rule 19, Stick |
| Conflict and stakes | A clear obstacle; at least two "thought ... but ..." beats that escalate; the stakes land on a person | An obstacle but no escalation, or abstract stakes | No obstacle | McKee, Pixar rule 16 |
| Last change | The last change is the biggest of the whole film and irreversible | The biggest, but reversible | The last change is not the biggest | McKee |

The "persuasive type" of group B (`before-after`) can borrow "conflict and stakes" from here and rewrite it as "the gap between what is and what could be": 2 points = what is and what could be each have a specific scene, and the gap lands on the audience personally.

## 9. How to choose when the five books disagree

| Point of conflict | One side | The other side | What we do |
|---|---|---|---|
| Fix the core first, or only know the theme after writing | Stick: find the core first | Pixar rule 3: you only see it once you write to the ending | 1.3 sets a working core line; after the first draft of 1.6 check it once, change it at most once, and report a change to the Producer |
| Every scene must turn, or breathing room is allowed | McKee: a scene that does not turn is a non-event | Short Film, and the silent moment of Series 1 (form: first-person monologue) | Group A reviews value change per scene; breathing parts are marked separately and not reviewed per scene, with the total length of breathing parts not above 10% of the film; groups B, C and D are not reviewed on value change but on form items (one new piece of information per screen, a result for every step, an event for every beat) |
| Emotional rise and fall, or information that is clear | McKee, Block: intensity must rise and fall, with a single climax | Explanation and demonstration: clarity and finishing the reading come first; keynotes: rise part by part | The curve follows the form card: group A emotion curve, B and C attention curve, D energy curve (stage 2.1); "single climax, press down before lifting" is required only in group A |
| Whether to have a protagonist | Short Film, McKee, Pixar: one protagonist carries it | Duarte: the audience is the hero | Group A uses a protagonist, who is the avatar of the audience; group B lets the audience be the hero, the narration says "you", and the focus of the film is one question or one number; the focus of group C is one task of the user; the focus of group D is one product, capability or slogan. No group lets "our team" be the hero |
| Let the audience work it out, or state the core fully | Stanton: give 2 + 2, not 4 | Stick, Duarte: the core must be explicit | Give puzzle pieces in the middle; state the core line outright once at the end (and put it in the film only once) |
| Surprise, or credibility | Stick: be unexpected | Stick: be credible; the content red lines | Surprise may come only from real facts or labeled synthetic cases; never invent numbers for surprise |
| Move people, or restraint | Stick: use emotion | Short Film: genre sets the tone; red lines of internal films | Emotion comes from the situation, not from music and adjectives; the degree of sentiment follows the genre set at 1.2 |
| Call to action last, or new bliss last | Duarte: the new bliss follows the call to action | Series 1: the new bliss comes before the call to action (form: first-person monologue) | By default follow Duarte; group A allows the order of Series 1, but the call to action must be a specific action; the ending of group D is the end card (name + one line + where to go), held long enough to read |

## 10. Common ailments and prescriptions

| Symptom | Cause | Prescription | Source |
|---|---|---|---|
| Opens with "With the development of the business ..." | Background first | Start from the inciting event or an unusual picture; put background at the moment it is needed | McKee |
| The protagonist is "our team" | A report treated as taking credit | Change the protagonist to a role, or let the audience be the hero | Duarte, Short Film |
| Five numbers on one screen | Cannot bear to cut material | At most 2-3 numbers in the whole film, each followed by one sentence of "this means" | Duarte |
| Every act has the same emotion (group A) | No value change | Mark the sign of each scene; if three scenes in a row have the same sign, change it | McKee |
| Every screen has the same density and the same entrance animation (groups B, C) | Attention plateau | Change the way it advances (one more layer on the same diagram, morph in place, zoom into one spot); delete parts longer than 15% of the film with no new information | Stage 2.1; anti-patterns of `concept-explainer` |
| The picture turns page by page, like slides (group B) | The picture is only an illustration of the narration | Let the mechanism move by itself (`astrothewizard-618782` "the random walk should be an actual random walk, not a drawing of one") | Form survey 4.5 |
| Screen-recording feel: the camera does not move, the cursor wanders, states flash by (group C) | Recorded at real speed with no designed camera | Push the camera in so each state fills the frame; states to be understood hold >= 2.5 s; steps that show only what was pressed and not what resulted get their result added | Form survey 4.10; `bilimfili1-459762` |
| A slideshow of a feature list; a 5-second logo sting (group D) | Laid out as a feature list, not as one story | The first picture with content no later than 2 seconds; each transition itself demonstrates one feature (`howdevelop-733090`); "Do not make this a list of five features." (`daniel-haida-636937`) | Form survey 4.12, section 6 item 14 |
| White flash and screen shake on every beat (group D) | The beat treated as a trigger for impact | Full-frame impacts <= 3 in the whole film; other beats move only the element layer | Aesthetic rule R4 |
| Shouting a slogan at the end | The call to action is not specific | Write the call to action as who, when, what, then follow it with the new bliss | Duarte |
| Another team or AI becomes the villain | The opposing force is placed on the wrong level | Put the opposing force on habit or institution | McKee |
| The narration reads the text on screen | Distrust of the picture | Delete the narration or the on-screen text, one of the two | Short Film |
| Three concepts explained, and the audience remembers none | Priority was not forced | Keep only the one ranked first; give the rest to the person on stage | Stick |
| The protagonist is rescued by a senior colleague (group A) | Rescue by coincidence | Let the protagonist take that action himself | Pixar rule 19 |
| The read-through is 20% over | The character budget was not made, or the wrong rate basis was used | Recompute the budget by 4.4; cut in the order of 7.3 | This manual 4.4, 7.3 |
| The audience asks "and then?" | Group A: the change at the end is reversible, with no new normal; group B: did not answer the opening question; group C: stops on the action and shows no result | Group A: add "ever since then", set against the "every day"; group B: the last screen answers the opening question; group C: the last step stops on the result | Pixar story spine, McKee; form card structure |
| The film is beautiful, but after watching nobody can say what it was about | Form overpowered information (experimental narrative, showing off motion, no common theme between segments) | Return to one core line and one main line; then return to the focus by group: group A one protagonist, B the question of the opening, C one task, D one name and one capability | Short Film; anti-patterns of `beat-montage` |

## 11. Complete example: 2-minute training film "Stuck for 24 hours"

Form: character fable (`character-fable`), third-person narration version; the structure uses template A. This example was written before the form cards, so the form items in 11.6 are scored with the group A reference items of 8.4. For the same core written as a concept explainer, see 11.7.

All the characters, plot and numbers below are fictional and only demonstrate the process. The read-through numbers are estimated from the pure reading rate of Series 1 (about 4.0 characters/s, Mandarin narration only) and are not measured.

**Mandarin worked example, English sentences.** The arithmetic of 11.3-11.5 was done on the Mandarin original, in Chinese characters at the lyrical tier of 3.3 characters/s, and those counts are marked "Mandarin original". The English sentences shown are a translation of that script, not a re-timed English script. Counted as English, v2 in 11.5 has 236 words, while the English lyrical budget for this film is (120 - 5 - 9) x 1.8 = about 191 words, so an English version has to lose about 50 words (shorter sentences or one more cut) before its read-through. The English caps per beat at 1.8 words/s are: hook 18, setup 27, conflict 85, turn 41, ending 36 (207 in total, before deducting the pure-picture segments). The core line and logline above are written to the English limits (core line <= 10 words, logline <= 25 words).

### 11.1 Audience and purpose card (1.1)

```
Title (working): Stuck for 24 hours
Occasion: opening of the first lesson of the quarterly SA training; playback: venue big screen
Before and after: after the film, the training instructor teaches the "three-line help template"
Length: target 120 seconds, hard cap 120 seconds
The one group that decides success or failure: front-line SAs (1-3 years in the job)
  - Know: when there is a problem they can ask in the team chat
  - Believe: what you can find out yourself you should not trouble others with; asking for help looks like not being capable enough
  - Care about: the customer thinking they are reliable
  - Fear / resist: "asking makes me look bad", "writing the problem clearly takes too long", "nobody in the chat will respond"
Known vocabulary: SA, customer meeting, go live, error, team chat
Words that cannot be used: internal system code names, the name of the ticket system
Journey: from "when stuck, tough it out alone" to "when stuck for 24 hours, write the problem as three lines and send it"
The one sentence to remember (draft): Stuck for 24 hours? Write three lines. Send them
The one thing to do after watching: the next time you are stuck for more than 24 hours, post three lines in the team chat: the symptom, what you tried, who you need
What this gives the viewer personally: fewer all-nighters; no more saying "almost there" in the customer meeting
Why now: last quarter several go-lives were delayed, and afterwards it turned out that someone on the team had already met the same problem (fictional); we believe that asking early is being responsible to the customer
Content red lines: no personal names, customer names or product names; the plot is labeled "synthetic case"
```

### 11.2 Core card (1.3)

- **Logline**: stuck for three days, a self-reliant SA delays a go-live, then posts three lines to the team chat and has a direction by evening. (24 words)
- **Core line**: Stuck for 24 hours? Write three lines. Send them. (9 words; 15 characters in the Mandarin original)
- **Big idea**: asking for help early when stuck is being responsible to the customer, not a lack of ability; otherwise the customer has to wait several more days to protect your face.
- **Controlling idea**: the problem moves forward (value: stuck -> moving), because the SA writes the problem clearly and sends it out within 24 hours of being stuck.
- **5 alternative hooks**: (1) a screen at 1:47 in the morning, the same error scrolling; (2) his "almost there" in the customer meeting; (3) a line typed and deleted again in the team chat input box; (4) a direct question, "When was the last time you asked for help?" (the most obvious, not chosen); (5) "Three people on the team stepped into this hole last month" (gives away the ending, not chosen). Choose (1); (3) is kept as the S.T.A.R. moment (a picture that evokes emotion).
- **Made to Stick check**: simple (one action: write three lines); concrete (the screen in the early morning, three lines of text); unexpected (the person who "can find out anything" gets stuck; asking for help gets an answer within two hours).

### 11.3 Structure (1.5)

```
Form: character-fable (third-person narration); driver: narration
Length: target 120 s / cap 120 s; template A; rate tier: lyrical 1.8 words/s (Mandarin original: 3.3 characters/s; restrained narrative, style C)
Story spine:
  Once upon a time, there was an SA whom customers saw as someone who could find out any problem himself.
  Every day, when he met a problem, he tackled it alone.
  But one day, an error stopped him for three days.
  Because of that, in the customer meeting he could only say "almost there", and the customer pushed the go-live back a week.
  Because of that, he opened the team chat, typed a line, and deleted it.
  Until finally, he wrote just three lines and sent them, and that evening someone replied.
  Ever since then, when stuck for more than 24 hours, he writes three lines and sends them out.
Main value: stuck / moving (secondary value: tough it out / ask for help)
Controlling idea: the problem moves forward, because after getting stuck he wrote it clearly and sent it out
Opposing force: inner (afraid of looking not capable enough)
Stakes: the go-live is delayed a week, and twenty people on the customer side have to change their plans
S.T.A.R. moment: about 60 s, the line typed and deleted in the team chat input box (a picture that evokes emotion); the music stops here
Silence position: after sentence 10
```

| Beat | Start-end s | Spine element | Value | What has to happen | Character cap (Mandarin original, 3.3 characters/s; English cap in words at 1.8 words/s in brackets) |
|---|---|---|---|---|---|
| Hook | 0-10 | But one day | - -> -- (already the third day) | A screen in the early morning, the same error | 33 (18) |
| Setup | 10-25 | Once upon a time, every day | + (confident) -> - (does not plan to find anyone) | His reputation; the go-live date; he does not ask anyone | 49 (27) |
| Conflict | 25-72 | Because of that x2 | - -> -- | Two "thought" beats; saying "almost there" in the meeting; a week's delay; typing and deleting | 155 (85) |
| Turn | 72-95 | Until finally | -- -> + | Write three lines and send; someone replies | 76 (41) |
| Ending | 95-115 | Ever since then | + -> ++ | The error is gone; at the next meeting he says "already solved"; core line | 66 (36) |
| End frame | 115-120 | - | - | Still frame of the core line | 0 |

### 11.4 Scene cards (1.6, group A unit table, two excerpted)

```
[Scene card] Scene 1 of 5 (matching beat: hook)
Time: 0 s - about 8 s (Mandarin original: character cap 33, actually written 20; English word cap 18)
Where: a workstation late at night, the screen the only light, cold blue
Who: the SA
Wants: to find the cause of the error
What is in the way: the error is still there
Opening value -> closing value: - (another all-nighter) -> -- (reveal: it is already the third day)
What changes: the audience learns he has been stuck for three days; by: reveal
Which part of the core it serves: setup
Picture:
  - Main picture: the same red error scrolls across the screen again and again; time 01:47 in the lower right
  - The object or action that carries the change: a sticky note with three strokes drawn on it (third day)
  - On-screen text: corner text "Plot is a synthetic case"
Narration:
  | 1 | At 1:47 in the morning, he has been looking at this error for the third day. | 16 words (Mandarin original: 20 characters) | exposition/action: action | keep (the picture could also say "third day", but the narration establishes the situation faster) |
Sound: keyboard, computer fan; no music
Emotion: tired, restrained, a little slower
Shot intent: question
```

```
[Scene card] Scene 4 of 5 (matching beat: turn)
Time: about 72 s - about 95 s (Mandarin original: character cap 76, actually written 51; English word cap 41)
Where: the same workstation, ten at night, the desk lamp on (cold blue turning warm)
Who: the SA; a colleague in the team chat (only an avatar and one reply appear)
Wants: to move the problem forward
What is in the way: fear of being thought not capable enough
Opening value -> closing value: -- -> +
What changes: he sends the three lines; within two hours someone replies. Turning point: sentence 13 and the chat picture; by: action
Which part of the core it serves: advancing the idea
Picture:
  - Main picture: the team chat window
  - The object or action that carries the change: three lines of text appear one by one, send is pressed; the time jumps from 22:00 to 23:52 and a reply appears
  - On-screen text: the three original lines "Symptom: endpoint response went from 200 ms to 3 s" "Tried: config, network, cache" "Need: a colleague who knows storage" (example)
Narration:
  | 12 | On the third night at ten, he tried something different. | 10 words (14 characters) | action | keep |
  | 13 | He wrote only three lines: what the symptom is, what he tried, who he needs. | 15 words (18 characters) | action | keep (the content of the three lines is on screen; the narration speaks only the format) |
  | 14 | Before midnight someone replied: I stepped into this hole last month too. | 12 words (19 characters) | reveal | keep |
Sound: a soft click of the desk lamp turning on; send tone; reply tone
Emotion: calm after hesitation, a slight sigh of relief in the last sentence
Shot intent: turn
```

(In the narration rows above, the counts in characters are those of the Mandarin original; the counts in words are of the English sentences shown.)

### 11.5 Script (first draft v1 -> read-through -> v2)

**v1** has 23 sentences and 376 characters (Mandarin original; 318 words in the English sentences shown). The Screenwriter wrote to the 120-second lyrical budget of 379 characters, and it looked within limits; but he did not deduct the planned pure-picture segments (about 9 seconds in total before sentences 11, 14 and 15), so by the formula of 4.4 the budget should be (120 - 5 - 9) x 3.3 = about 349 characters (English: about 191 words). Estimated at 4.0 characters/s (Mandarin original), the read-through full length is about 122 seconds, above the 120-second cap. The Voice Director, in the order of 7.3, suggested deleting 5 sentences:

| Sentence deleted from v1 | Characters | Which category of 7.3 |
|---|---|---|
| The team he is on is responsible for more than twenty customers in East China. | 17 | 1 does not advance the value (pure exposition) |
| On the third day he again thought it was the cache. He searched until dawn, and the error was still there. | 18 | 3 repeats the meaning (a third "thought" of the same intensity) |
| He remembered that when he joined, his supervisor had said to speak up promptly if there is a problem. | 17 | 1 does not advance the value, and it preaches |
| In the chat there were in fact many people who had handled similar problems. | 17 | Gives away the ending early and spoils the reveal of sentence 14 |
| He finally understood that asking for help is nothing to be ashamed of. | 13 | 2 the narration announces the conclusion, which the picture already expresses |

**v2** has 18 sentences and 294 characters (Mandarin original; 236 words in the English sentences shown), within the 349-character budget after deducting the pure-picture segments:

| Sentence | Beat | Narration | Characters (Mandarin original) |
|---|---|---|---|
| 1 | Hook | At 1:47 in the morning, he has been looking at this error for the third day. | 20 |
| 2 | Setup | In the customer's eyes, he is the SA who can find out any problem himself. | 23 |
| 3 | Setup | The customer's system goes live next Monday. | 10 |
| 4 | Setup | So this time too, he did not plan to ask anyone. | 13 |
| 5 | Conflict | On the first day he thought it was the configuration. He changed things all night, and the error was still there. | 21 |
| 6 | Conflict | On the second day he thought it was the network. He captured packets all night, and the error was still there. | 19 |
| 7 | Conflict | At the customer meeting on Wednesday he said only two words: almost there. | 17 |
| 8 | Conflict | The customer nodded and moved the go-live date back a week. | 16 |
| 9 | Conflict | Twenty people on the customer side have to change their plans. | 14 |
| 10 | Conflict | That night he opened the team chat, typed a line, and deleted it. | 19 |
| 11 | Conflict | He was afraid people would think he could not even work out something this small. | 14 |
| 12 | Turn | On the third night at ten, he tried something different. | 14 |
| 13 | Turn | He wrote only three lines: what the symptom is, what he tried, who he needs. | 18 |
| 14 | Turn | Before midnight someone replied: I stepped into this hole last month too. | 19 |
| 15 | Ending | The next morning, the error was gone. | 9 |
| 16 | Ending | At the next meeting he did not say almost there; he said already solved. | 18 |
| 17 | Ending | Stuck for 24 hours? Write three lines. Send them. | 15 |
| 18 | Ending | The customer is waiting for an answer, not for you to tough it out alone. | 15 |

Characters per beat (Mandarin original): hook 20 / 33, setup 46 / 49, conflict 120 / 155, turn 51 / 76, ending 57 / 66, all within the caps. "Almost there" in sentence 7 and "already solved" in sentence 16 form a setup and payoff; sentence 18 is the only turn to "you" in the whole film.

**v2 read-through (estimate)**: pure reading about 73.5 seconds (294 / 4.0); sentence gaps by the defaults of 6.3, plus 3 seconds before sentence 11 (the picture of typing and deleting), 4 seconds before sentence 14 (reading the three lines on screen), 2 seconds before sentence 15, about 20 seconds in total; 1 second at the start and a 4-second end frame; full length about 99 seconds. Judgment: not above the cap; shorter than the 120-second target, and by 7.2 no sentence is added: the Producer changes the target to 100 seconds, and the beat times are shortened proportionally and handed to the Director.

### 11.6 Script review (1.8, excerpt)

```
[Script review] round 1 (structure); reviewer did not take part in writing: yes; form: character-fable (third-person narration)
General items: 15 / 16; form items (8.4 group A reference items): 9 / 10 (90%, >= 70%); veto: none
General items one by one (only 1-point items listed):
  | 6 Picture first / readable on mute | 1 | sentence 15 | "The error is gone" can be shown by the picture (the log turning from red to green), so the narration can be deleted. |
Form items one by one (only 1-point items listed):
  | Credible turn | 1 | sentence 14 | The person who replies "happened to step into it last month too" is close to a rescue by coincidence (Pixar rule 19). The audience may feel it was luck. |
Precedent comparison: J-01, J-08, J-10 to J-12 are general and have been compared; J-02, J-03, J-06, J-15 apply to group A and have been compared; J-04, J-05, J-07 apply only to first-person-monologue and are not applicable.
Must change: none
May change:
  - Change sentence 14 to "Before midnight someone replied: check the storage layer first." The next day he finds the cause himself. This way the turn still depends on his sending the request for help, and the solution depends on his own action, not luck. 9 words, 3 fewer than the original sentence (Mandarin original: 16 characters, 3 fewer).
  - Delete sentence 15 and replace it with a picture: the log turns from red to green, time 09:40, using the 2 seconds of pause it had. The narration saves about 2.8 seconds (about 2.2 seconds of reading + one 0.6-second pause).
Cutting suggestions:
  | 15 | delete, change to picture | about 2.8 s | general item 6 |
Conclusion: can be locked (general 15 / 16 >= 12, form items 90% >= 70%, no veto item), hand to G1, the human listens to the read-through audio. Whether to adopt the two "May change" items is decided by the Screenwriter; if adopted, redo the whole read-through before the human listens
```

Scored with the form scoring items of the `character-fable` form card itself, the result would differ: that card is written for a fable without narration, and for the two items "the sound carries half the story" and "the ending is one picture and one line", this narrated film could get only 1 point each (the sound is only a bed; the ending is two narration sentences plus the core line). So for a narrative film with third-person narration, when choosing the form at G0, write which card is used and which items do not apply.

### 11.7 The same core as a concept explainer (60 seconds, excerpt)

Form: concept explainer (`concept-explainer`). The audience, core line and so on are the same as in 11.1 and 11.2; characters, plot and numbers are all fictional. The purpose is to show how, with the same core in a different form, the structure, unit table and scoring change.

- **Logline** (group B pattern: problem -> method -> result): stuck and toughing it out? Write the problem as three lines, post it in the team chat, and have a direction the same day. (24 words)
- **Core line**: Stuck for 24 hours? Write three lines. Send them. (9 words, the same as 11.2)
- **Structure** (following the 60-second column of the `concept-explainer` form card, narration at the explaining tier of 2.0 words/s (Mandarin original: 4.0 characters/s); planned pure-picture segment 6 seconds, word cap = (60 - 3 - 6) x 2.0 = about 102 words; Mandarin original: (60 - 3 - 6) x 4.0 = about 204 characters):

| Part | Start-end s | The sub-question this part answers | How it advances the core | Character cap (Mandarin original; English word cap in brackets) |
|---|---|---|---|---|
| Opening question | 0-8 | How long stuck before you should speak up? | Sets the question | 32 (16) |
| Point 1: why it drags | 8-24 | Why does being stuck so often last several days? (raised by the opening question) | Gives the reason: afraid of looking incapable; the answer is often already in the team | 64 (32) |
| Point 2: how to write three lines | 24-40 | So what do you write when you speak up? (so) | Gives the method: the three-line template | 40 (20; 6 seconds of the three lines of text are left to the picture) |
| Example | 40-48 | What happens after you write it? (but: does anyone really reply) | Synthetic case: sent at 22:00, a reply at 23:52 | 32 (16) |
| Answer to the opening question + core line | 48-54 | Back to the opening: 24 hours | The core line lands | 0 (the core line is large text, `nosub`) |
| Call to action | 54-57 | What to do next | The next time you are stuck for 24 hours, send three lines | 12 (6) |
| End frame | 57-60 | - | Still frame of the core line | 0 |

- **Information cards** (two excerpted, format in 5.2):

```
[Information card] 1 of 6 (matching part: opening question)
Time: 0 - 8 s
Which question this screen answers: How long stuck before you should speak up?
What new information it gives: a timer beside an error jumps from 2 hours to 24 hours and then to 72 hours
What is read on screen: "2 h" "24 h" "72 h"; it ends on the question "How long stuck before you should speak up?"
How the picture moves: the same error does not move, the timer jumps three times, and the background darkens one step with each jump
Narration: | 1 | How long would you work on one error by yourself? | - | 10 words (11 characters in the Mandarin original) | keep |
Shot intent: question

[Information card] 3 of 6 (matching part: how to write three lines)
Time: 24 - 40 s (dwell of the three lines of text 6 s)
Which question this screen answers: What do you write when you speak up? (raised by screen 2, "the answer is often already in the team": so make it easy for others to see at a glance where you are stuck)
What new information it gives: three lines are enough: symptom, what you tried, who you need
What is read on screen: three labels "Symptom" "Tried" "Need", filled in line by line with the example "response 200 ms -> 3 s" "config - network - cache" "a colleague who knows storage" (example)
How the picture moves: the same input box grows three lines in place, no whole-screen page change
Narration: | 5 | Write just three lines: what the symptom is, what you tried, who you need. | - | 14 words (16 characters in the Mandarin original) | keep (the content of the three lines is on screen; the narration speaks only the format) |
Shot intent: list
```

- **Indicative scoring** (the full script was not written; estimated from the structure and information cards only, to show how the sheet is used): of the 16 general points, core line 2, opening hook 2, one thing only 2, concrete 2, credible and red lines 2 (the synthetic case is labeled in the corner of the picture), picture first / readable on mute 2 (the three-line template and the times are all on screen), structure and rhythm 1 (part shares follow the form card, but units 1-2 hold the same attention value for 24 seconds, over the 15% plateau line, see `craft-playbook.md` 3.6), length 2, total 15. Form items on the 5 items of `concept-explainer`: one new piece of information per screen 2, sub-questions that build on each other 2 (because / so / but are all written out), the mechanism moves by itself 1 (the screen "the answer is already in the team" is a static avatar and does not move), example before definition 2, back to the opening question 2, total 9 / 10. There is no protagonist and no value turn, and it still passes the line.

## 12. Checklists before each Stage delivers (can be pasted directly into an agent task)

First go through the general checklist (12.1, any form), then the checklist of the group this film belongs to (12.2) and the "Anti-patterns" of the form card.

### 12.1 General checklist

```
[1.1 Audience and purpose card, Producer]
[ ] Only one group of "the audience that decides success or failure" was chosen, with four lines: knows / believes / cares about / fears
[ ] "The one thing to do after watching" states who, when, what, and whether it was done can be seen
[ ] "Why now" reaches the level of belief
[ ] The known vocabulary of the audience and the words that cannot be used are listed
[ ] The journey "from ___ to ___" and 2-3 audience resistances are written
[ ] Both the target length and the hard cap are written; whether there is sound (speakers / muted autoplay) is written; if there is a handoff, the handoff point is clear

[1.3 Core card, Screenwriter]
[ ] The logline is written with the "Logline pattern" of the form card chosen at G0, no more than 25 words
[ ] The core line is one sentence, within 10 words, spoken, an assertion
[ ] The big idea has a viewpoint and has stakes
[ ] 5 alternative hooks, with the most obvious marked, not chosen by default
[ ] The simple, concrete, unexpected checks are done

[1.5 Structure, Screenwriter]
[ ] The opening names the form card short name and the driver; the parts come from the form card "Structure", share deviation <= 20%, with a reason if more
[ ] Every part states "how it advances the core"
[ ] With narration: the character budget uses the whole-film basis and the rate tier is stated; without narration: BPM and number of bars, or the dwell of each part, are written
[ ] The S.T.A.R. moment is marked (at most one); music full stop or stillness 0-2 places, with reasons
[ ] The item added by group is written (12.2)

[1.6 Script, Screenwriter]
[ ] The unit table is the kind written in the form card; every unit states the new thing it gives the audience
[ ] With narration: every sentence is marked as to whether the picture can replace it, and those that can have been handled; every sentence within 18 words, one meaning, spoken, no jargon
[ ] On-screen text has no more than 4 words per line, no full stop, and the old text leaves before the new arrives (6.4)
[ ] It is understood with the sound off: looking only at picture and on-screen text you can read the core
[ ] No more than 2 abstract words in the film; no more than 3 numbers, each with a basis and a "this means"; synthetic cases and mock-up interfaces are labeled
[ ] The core line appears once or twice and is held at the end
[ ] script.json is written: with narration, lines (act, tts, sub, gap; tail_s >= 3.0); without narration, units
[ ] The self-check against the "Anti-patterns" of the form card is done
[ ] As soon as the first draft is done it goes to 1.7, with no repeated polishing of the text

[1.7 Timing, by driver]
[ ] The kind written in the "Timing" row of the form card is used (read-through / beat / reading)
[ ] Read-through: the final voice and the tone instruction of each act were synthesized in one go; the report states full length, pure reading rate, whole-film rate, deviation per part, problems per sentence; voice_only.wav has been handed to 1.8
[ ] Beat: BPM, beats per bar and number of bars are written into tools/beats.json (or docs/1.7-timing.md); every event lands on a beat
[ ] Reading: no unit below 1 second; units to be understood >= 2.5 seconds
[ ] Cutting suggestions for overtime are given in the order of 7.3, without speeding up the rate

[1.8 Script review, Script Reviewer]
[ ] The reviewer did not take part in the writing and did not read the Screenwriter's thinking
[ ] The 8 general items are scored one by one; form items are scored one by one following the form card; every 1-point and 0-point has evidence (unit no. / sentence no. / second)
[ ] The per-unit record is filled by group (8.1)
[ ] Precedents are compared only if they apply to the form of this film; those that do not apply are written "not applicable"
[ ] Cutting suggestions state the seconds saved; every addition suggested has an equal cut
[ ] The conclusion is one of five: can be locked / send back structure / send back text / back to 1.1 / back to G0
```

### 12.2 Checklists by group

```
[Group A: first-person-monologue, character-fable, dialogue-sketch, talking-head-plus]
1.3 [ ] The logline has a protagonist, a want, an obstacle, a change; the controlling idea is written as "value ___, because ___"
1.5 [ ] The story spine has 6-8 sentences, the ending written first; every "because of that" is a real cause
1.5 [ ] The opening value and the closing value of each beat differ; the last change is the biggest and irreversible
1.5 [ ] The opposing force is on the inner / relationship / institution level, not AI or some team; the stakes are written as "if he fails, ___ will happen", and land on a person
1.6 [ ] Every scene card has "what changes" and the way of turning; exposition takes no more than half of the scene
1.6 [ ] At most two characters per scene (dialogue-sketch follows the form card)
1.8 [ ] The McKee five-step record is filled for every scene

[Group B: concept-explainer, scale-journey, timeline-chronicle, data-story, before-after, list-countdown]
1.5 [ ] Every part states the sub-question it answers, and sub-questions are raised by the previous part (because / so / but)
1.5 [ ] The number of points is capped by length (explainer: 1 for 60 seconds, 2 for 2 minutes, 3 for 3-5 minutes)
1.6 [ ] Every information card answers only one question and gives one new piece of information; at most one number per screen
1.6 [ ] The picture is a mechanism that moves by itself, or one more layer on the same diagram, not page after page
1.6 [ ] Data story: every number is followed by one sentence "what this means", and the basis is on screen
1.8 [ ] Every screen records "what it answers and what the new information is"

[Group C: ui-walkthrough, screen-story]
1.5 [ ] Every task is written as goal -> action -> result
1.6 [ ] Every step of the state table stops on a visible result; states to be understood >= 2.5 seconds
1.6 [ ] The interface and data are real, or marked "mock-up interface"; the interface has no real accounts, customers or product names
1.6 [ ] The interface text is still legible in a small window 480 px wide
1.8 [ ] Every step records "what the result is and how long it stayed"

[Group D: launch-reveal, kinetic-manifesto, beat-montage, viewer-challenge]
1.5 [ ] BPM, number of bars and the energy of each part are written; in which bar the reveal comes; where the one stillness of the whole film is
1.6 [ ] Every beat of the beat sheet has an event; adjacent beats do not use the same picture
1.6 [ ] The first picture with content is no later than 2 seconds; no logo sting
1.6 [ ] No exaggeration: a candidate version is not presented as the official version, and what is planned is not presented as launched
1.6 [ ] viewer-challenge: every question leaves a pause for thinking, and the reason is given after the reveal
1.8 [ ] Every beat records "what the event is and how much energy"
```
