---
title: "Process precedents: pitfalls hit in end-to-end trial runs"
date: 2026-11-01T03:42:53+08:00
lastmod: 2026-11-01T11:14:19+08:00
tags: [ai-dlc, reference]
status: draft
---

# Process precedents

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: 7 process precedents from the first end-to-end test film (`sample-e2e-opener`) |
| v0.2 | 2026-11-01 | Added P-08 (compare faces across expression variants of the same character) |
| v0.3 | 2026-11-01 | Added P-09 (choose a form; do not default to Series 1) |
| v0.4 | 2026-11-01 | Added P-10 (isolating the route-makers is not enough; build a difference matrix) |
| v0.4 | 2026-11-01 | Changed for form-first v1.0: every entry gets an "Applies to forms" (all 9 are General); P-09's "17 cards" was checked file by file and corrected to 16, and the rule gets the v1.0 wording (16 forms, at least two groups, a person chooses at G0); P-01's gate file name follows v1.0 |

Unlike `user-taste.md`, these are not a person's aesthetic corrections but lessons the process produced by itself. The format is the same as the README: number | title - occasion; what happened; rule; self-check question; applies to forms; applicable Stage and roles. Process precedents are about the process itself and have nothing to do with the form of the film, so all 9 are "General".

## P-01 | Do not enter pre-production before G1

- Occasion: the first draft of the test film's script was written and voiced; without waiting for the script review and G1, the Line Producer did 2.1-2.5 and the first composition.
- What happened: round 1 of the script review scored 15 / 28 with a veto and sent back 13 items; the emotion curve, music, 6-shot contract and composition of the pre-production stage were all scrapped and redone.
- Rule: until 1.8 gives "ready to lock" and G1 has decided, do not write `docs/2.*`, `spec/shots.json` or `index.html`.
- Self-check: does `docs/gates/G1-script-lock.md` exist? Is its conclusion "passed"?
- Applies to forms: General.
- Applies to: Line Producer (scheduling), Director, Motion Designer.

## P-02 | The hold time in a contract must count the next shot

- Occasion: two versions of the contract of the same film each went wrong once: SCR-1 (the hold of 1 second on "Agent-DLC" ran into the transition) and SCR-2 (the hold of 2 seconds on "one piece of evidence" ran into the end card).
- Rule: when writing `hold_after_s`, compute "check time = start of the line + frac x duration + 0.8 seconds of grace", add the hold time, and the result must be earlier than the start of this shot's transition-out; a shot-level `hold_after_s` applies to all `must_show` of the shot, and the last one most easily overruns.
- Self-check: for every `must_show`, is "check time + hold" less than the start of the next shot minus the transition duration?
- Applies to forms: General.
- Applies to: Director (2.5).

## P-03 | Write the standard into data, not only in the body text

- Occasion: the body of the script said "line 9 has no subtitle", but there was no marker in `script.json`, and `timeline.json` still produced a 31-character subtitle (pointed out in round 2 of the script review).
- Rule: every decision that downstream must follow (no subtitle, how to read, pauses) is written into a field of `tools/script.json` / `spec/*.json`; the body text only explains the reason.
- Self-check: delete all of docs and look only at the JSON: could downstream still do it right?
- Applies to forms: General.
- Applies to: Screenwriter, Voice Director, Director. Related: J-18.

## P-04 | Sourcing must agree with the tools

- Occasion: in 1.3 the self-reported core sentence had 11 characters (with punctuation) while tts.py counts 9; in 1.7 the speaking speed was computed as "from first word to last word" at 3.4 characters/second, while the manual's method (total characters / full length) gives 3.0 characters/second (a Mandarin film; the lesson holds for words in English), and the first falls within +/-20% while the second does not.
- Rule: always compute numbers with the tool's algorithm, and state the method in the document. Count as tts.py does: it prints words and characters (characters: each letter and digit counts 1; punctuation and spaces do not count; Mandarin narration only: each Chinese character counts 1); speed of the whole film = total words / full length of the final film.
- Self-check: can every number in the document be recomputed with one command?
- Applies to forms: General.
- Applies to: Screenwriter, Voice Director.

## P-05 | Timestamps come from the system clock

- Occasion: in the 80 documents written in one evening, the date / lastmod in the frontmatter was estimated and mostly later than the real time (by up to 13 hours), and one batch of E2E documents had the date a day too late.
- Rule: before writing frontmatter and version tables, run `date '+%Y-%m-%dT%H:%M:%S+08:00'`; do not estimate.
- Self-check: is the time in the frontmatter later than the file's modification time?
- Applies to forms: General.
- Applies to: all roles.

## P-06 | Look at the disk before rendering

- Occasion: during the trial run the system disk filled up (ENOSPC), no command could start, the writes of three sub-agents failed, and the conclusion of round 2 of the script review could only be written afterwards.
- Rule: before rendering and batch image generation, run `df -h`; if the free space is below 3 GB, stop and tell the person; do not delete things yourself to make room.
- Self-check: what is the free value of `df -h /System/Volumes/Data`?
- Applies to forms: General.
- Applies to: Line Producer, Editor, QA.

## P-07 | Do not put a trailing comment in the middle of an expression

- Occasion: when adding a trailing comment to `ui.nameplate(...)`, the replacement changed only the inside of the parentheses, the comment swallowed the following `));`, and the HyperFrames check reported a syntax error.
- Rule: when replacing code mechanically, the replacement range includes the whole statement; after the change run `npm run check` first, then the contract check.
- Applies to forms: General.
- Applies to: Motion Designer.

## P-08 | Compare faces across expression variants of the same character

- Occasion: the SA changed from `char.lib.sa.happy` to `char.lib.sa.normal`; the 3.6 consistency check compared only the character ID; in the 4.2 screening 3 of 4 viewers thought "I" had been replaced by another person. Side by side, the two were different people (different age, face shape, shirt and waistcoat).
- Rule: the expression variants of library material packaged per character are **not guaranteed to be the same person**. If one film changes the expression of the same character, first render several standing portraits side by side and compare the faces; if they do not match, use only one picture for the whole film. At asset acceptance, put the expression variants of the same character in one picture and compare them.
- Self-check: did you look at them side by side with `ffmpeg ... hstack`?
- Applies to forms: General.
- Applies to: Art Director (2.2, 3.6), asset acceptance (a person).

## P-09 | Choose a form; do not default back to Series 1

- Occasion: at the acceptance of the test film the user asked: "This sample has the same style as Series 1, will it be this style from now on?". Checking: the script skeleton is almost isomorphic to lines 1-9 of the Series 1 `series1-story-v2` (the customer asks -> cannot answer -> reflection -> "not A, but B" -> handoff); 1.2 gave only one world, and the skeleton used the "sincere narrative" in `arcs.md` that was extracted from Series 1; 1.5 did not write a template. The root cause is not a single choice by the Director: of the 37 recipe cards, 16 have a reference implementation from Series 1 (v0.3 wrote 17 by mistake; counting with `grep -l l15 knowledge/recipes/*.md`, removing the README and checking file by file gives 16), and in the realistic world the recommended cards for hook, silence, self-question, golden line and handoff are all Series 1's; all 18 user precedents also come from Series 1.
- Rule: 1.2 gives at least two forms, one of which is not "put on the spot -> reflection -> golden line"; a person chooses the form. The wording from v1.0 (the form proposal in 1.2): the form is chosen from the 16 in `knowledge/forms/`, and the candidates come from at least two groups; the new gate G0 Kickoff has a person choose the form and cannot be approved on their behalf. To see the same script in another form, use the HyperFrames native sample films `vdlc-hf-flat/` and `vdlc-hf-keynote/` as references.
- Self-check: do the candidates in `docs/1.2-form-proposal.md` come from at least two groups? Does the G0 file record a person choosing the form?
- Applies to forms: General.
- Applies to: Line Producer (1.2), Screenwriter (1.5), a person (G1).

## P-10 | Isolating the route-makers is not enough; build a difference matrix

- Applies to forms: General
- Occasion: 1.2 of the verification film: 3 sub-agents in clean contexts each produced 2 routes for the angles "misdirect and reversal", "analogy and fable" and "viewer presence / object point of view", unable to see each other and without reading old scripts.
- What happened: of the 6 routes, 3 had the same structure (the audience grades the agent's paper -> the standard is blank); 2 had the same insight (the demo question being reused throughout); 4 ended on a blank card or a blank column. The prompts for the three angles differed, yet the model still drifted to the same idea.
- Rule: after 1.2 collects the routes, always build a difference matrix (angle, form, point of view, hook type, payoff type), keep only one of those that collide; any two selected routes differ in at least three of the five. In the next round of route-making, write the motif that collided in the last round (for example "ending on a blank card") into the avoid list.
- Self-check: does `docs/1.2-creative-proposal.md` have a difference matrix and a "collision" column?
- Applies to: Director (1.2).

## P-11 | Do not hand-draw in code the people, animals and landscapes the asset library does not have

- Applies to forms: mainly A group (follows a person); also B group where real objects are drawn
- Occasion: verification run r1101ed44, the shepherd fable (`character-fable` x `cinematic-story`); 2.2 wrote "all characters drawn natively", and the asset library has no shepherd, dog or sheep.
- What happened: the 2.6 storyboard drew the shepherd, dog and flock stroke by stroke in SVG; 30 minutes and 110 tool calls did not finish, and what came out were stick figures; draft and font files were also counted as out-of-scope changes.
- Rule: 2.2 sets `visuals` (`library` / `native` / `generated`, see `knowledge/generative/README.md`). `native` draws only geometry, text, charts and interfaces; when people, animals or real scenes are needed and there are no assets, either attach the generative module or change to a world and form that do not need them, and say so at G0 / 2.2.
- Self-check: does `docs/2.2` write `visuals` and the reason? When the asset list is empty, where do the characters that must appear in the picture come from?
- Applies to: Director (mark the modules needed when proposing routes in 1.2), Art Director (2.2).
