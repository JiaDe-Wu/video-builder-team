---
title: "L0 form cards: what this layer covers, how it relates to world / shots / recipes, card format, how status is upgraded"
date: 2026-11-01T09:22:35+08:00
lastmod: 2026-11-01T09:22:35+08:00
tags: [ai-dlc, reference]
status: draft
---

# L0 form cards

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: 16 form cards + router; card format and fixed slot names; status upgraded by the portfolio list |

## 1. What this layer covers

A film is decided by three things, chosen separately (stage definitions, chapter 0, section 2):

| Layer | What it decides | Where it is chosen | Files |
|---|---|---|---|
| **L0 form** (orchestration) | What moves the information forward, what the viewer follows, how the script is written, what the timing is based on, how it is scored | 1.2 Form proposal; a person decides at G0 | This directory: 16 cards + `_router.md` |
| L1 world (visual) | Color, type, texture, assets, how motion feels | 2.2 | `../worlds/` |
| Engine (implementation) | What it is made with: HyperFrames native (default), the canvas component library `kit/kit.js` (makes one layer of a composition), generated video clips | Written at the 1.2 proposal, decided at 2.2 | Stage definitions, chapter 0, section 5 |

**The form decides orchestration, the world decides the look, the engine decides the implementation.** The three are not bundled: the picture of a realistic sketch is not tied to one structure; an explainer can also use a world with a cinematic texture. "Usual worlds and engines" in a form card only lists common pairings; 2.2 can change them.

The two layers below are used according to the form:

- **L2 shots** (`../shots/`): shot intents, camera moves, transitions. At 2.5, read the form card's recipe table first, then go to `../shots/_router.md` and choose a way to shoot by intent. The 7 whole-film structures in `../shots/arcs.md` are an index of historical structures; the structure on the form card is the one that counts.
- **L3 recipes** (`../recipes/`): how one shot is built. The recipe table in a form card maps the shot intents this form commonly uses to existing recipe cards and to HyperFrames registry blocks / components; entries written "Missing:" do not exist yet.

## 2. Directory

| Group | Cards |
|---|---|
| A follows the person | `first-person-monologue.md`, `character-fable.md`, `dialogue-sketch.md`, `talking-head-plus.md` |
| B follows the content | `concept-explainer.md`, `scale-journey.md`, `timeline-chronicle.md`, `data-story.md`, `before-after.md`, `list-countdown.md` |
| C follows the interface | `ui-walkthrough.md`, `screen-story.md` |
| D follows the rhythm | `launch-reveal.md`, `kinetic-manifesto.md`, `beat-montage.md`, `viewer-challenge.md` |

`_router.md`: the table of all 16, a lookup by enterprise scenario, how 1.2 uses it, and 14 general orchestration techniques. Portfolio list: `../portfolio.md`.

**Sources**: the structure, staging notes, examples from the data and anti-patterns of each card come from the form survey (475 open-source prompts, each read one by one); the remaining rows of the slot table were written from the group typical values in the stage definitions (chapter 0, section 3), sample-film measurements and common sense. Except for the first-person monologue, none of them has been verified in a finished film. The 7 cards marked [weak evidence] (multi-character sketch, talking head plus graphics, data story, before and after, list countdown, story in the interface, viewer challenge) say at the top which parts were filled in.

**Series 1 material lives in one card only**: how Series 1 is written (five acts, the light-emotion line, the light point, the full heartbeat stop), the 16 recipe cards extracted from the two Series 1 films, and the precedents that apply only to narrative or to Series 1 are written only in `first-person-monologue.md`. The other cards mention it only in the last section, "Difference from first-person monologue".

## 3. Card format

Every card has the same headings in the same order; agents fetch sections by heading:

1. Frontmatter (`title`, `date`, `lastmod`, `tags: [ai-dlc, reference]`, `status: draft`) + version table
2. **Properties**: name, group, one line (what the viewer sees), fits (enterprise scenarios), does not fit, evidence (strong / some / weak, citing the survey counts), status (verified / has sample film / card only), sample films in this system
3. **Stage slots**: one table with columns "Slot | Used in | This form"; the row names and their order are fixed (see the table below). Two sub-sections follow: "Structure" (three columns: 30 s / 60 s / 120–180 s) and "Form scoring items" (what 0 / 1 / 2 points look like for each item, and whether it is a veto)
4. **Staging notes**: first 2 seconds, middle progression, climax, ending, transitions and pace
5. **Recipe table**: shot intent -> recipe card -> HyperFrames (block / component) -> notes; where nothing exists, write "Missing: ..."
6. **Usual worlds and engines**
7. **Examples from the data**: the survey slug + the original text
8. **Anti-patterns**: for the Screenwriter's self-check at 1.6 and the Script Reviewer's comparison at 1.8
9. **Difference from first-person monologue**: one sentence

**Slot row names are never changed by a single word.** The stage definitions, the agent definitions and the scoring sheets all refer to slots by these names. They have the same names in the same order as the slot table in the stage definitions (chapter 0, section 3):

| # | Slot | Used in | What to write |
|---|---|---|---|
| 1 | Driver | 1.7, the time base of the whole film | Primary and secondary driver; which kind of anchor it maps to (sentence / beat / unit / marker) |
| 2 | Basic unit | 1.6 | Act, scene, screen, layer, node, data point, state, message, beat, phrase, question... |
| 3 | Logline pattern | 1.3 | How the logline is filled in for this form, with one example |
| 4 | Structure | 1.5 | Order of the sections; seconds are in the "Structure" sub-section, three columns: 30 s / 60 s / 120–180 s |
| 5 | Unit table | 1.6 | One of: scene card / information card / state table / beat table, with the fields every unit must fill |
| 6 | Timing | 1.7 | Read-through / beat / reading time, and which one leads |
| 7 | Form scoring items | 1.8, 4.1 | 4–6 items, at most 1 veto item; details in the "Form scoring items" sub-section |
| 8 | Curve | 2.1 | Emotion / attention / energy, and this form's rules |
| 9 | Music role | 2.3 | Bed / main axis; how many full stops, and where |
| 10 | Intent and recipes | 2.5 | Points to this card's "Recipe table" |
| 11 | Edit priority | 3.4 | Example: emotion > story > rhythm |
| 12 | Screening follow-ups | 4.2 | One question |

**Division of work with the general items**: the 1.8 and 4.1 score = the general items (`../books/short-script-playbook.md`, section 8: core line, opening hook, say only one thing, concrete, credible and red lines, picture first / understandable on mute, structure and rhythm, duration) + this card's form scoring items. Form scoring items do not repeat the general items; whether a number is true or made up belongs to the general item "credible and red lines".

**HyperFrames names**: the block / component names in the recipe tables are taken from the registry list (`npx hyperframes catalog`, exported 2026-11-01: 448 entries, 210 blocks and 238 components). A name with no mark is a block; "(component)" marks a component.

## 4. How status is upgraded

Status is set only by the portfolio list `../portfolio.md`, not by how detailed the card is:

| Status | Condition |
|---|---|
| Card only | The portfolio list has no film of this form |
| Has sample film | The portfolio list has at least one film of this form with status "sample film" (including in progress and awaiting G3 sign-off) |
| Verified | The portfolio list has at least one film of this form with status "signed off" |

- At 4.5 Retrospective, the Line Producer first registers the film in the portfolio list, then changes the card's "Status" and "Sample films in this system" according to the table above, and adds a row to the card's version table.
- Shots that worked well go into the card's "Examples from the data" (write the film name and shot number); repeated failures go into "Anti-patterns".
- After a card with weak evidence gets a signed-off film, the "which parts were filled in" note at the top of the card is corrected against what was measured: where the measurement and the filled-in text disagree, the measurement wins; state the source.
- Current status (2026-11-01): first-person monologue is verified; launch reveal has a sample film (`sample-agent-30s`, to be checked); the other 14 are card only.

## 5. Adding or splitting a form

- A new form first gets a row in section 1 of `_router.md` (write the group, driver, basic unit, evidence), then a card in the format of section 3. The short name is lowercase English with hyphens; once it is written into `form` in `project.json`, it is not renamed.
- A sub-type inside one form (for example the Series 1 "stopped by a question -> self-reflection" inside the first-person monologue) is written in that card and does not become its own card. Consider splitting only when the same sub-type shows up 3 or more times in the portfolio list and is written so differently from the parent card that the slot table has to be written again.
