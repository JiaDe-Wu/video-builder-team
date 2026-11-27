---
title: "Preferences: global"
date: 2026-11-03
lastmod: 2026-11-27
tags: [video-builder, preferences]
status: active
---

# Preferences: global

Editing this file is editing the preferences: change the text of a "Requirement" or delete a whole card. A "Trial" card that is used in two finished runs and is not overturned is promoted to "Stable".

Applies to every film. It starts with the cards below, learned from the owner's feedback while the two sample films (AI-DLC 101 and Agent-DLC 101) were made; edit or delete any that do not fit your films. New cards are added when the owner ticks a piece of feedback at a Watch the film gate (see `tools/prefs.py` for the card format: a heading line with the id, status and a one-line requirement, then Requirement, Source and Confirmed lines).

## P-001 [Stable] Judge a film by how it feels, not by compliance
- Requirement: When reviewing and polishing a film, judge the story, empathy, narration, sound and animation. Do not check or report compliance, code quality or who may write which file as if that were the deliverable.
- Source: 2026-11-03, sample films AI-DLC 101 and Agent-DLC 101 (shipped with the app; the count is from those runs)
- Confirmed: 10 times

## P-002 [Stable] Narration is on unless the requirement says silent
- Requirement: Unless the requirement asks for a silent film, the film has narration, with subtitles in sync so it also works with the sound off.
- Source: 2026-11-03, sample films AI-DLC 101 and Agent-DLC 101 (shipped with the app; the count is from those runs)
- Confirmed: 10 times

## P-003 [Stable] Spell out what text-to-speech misreads
- Requirement: When a line has acronyms, numbers, product names or homographs that the voice may misread, write the spoken form in `tts` and keep the real text in `sub` (for example `sub` "16/17 = 94%", `tts` "sixteen of seventeen, ninety-four percent"), and list those lines in your reply for a person to listen to.
- Source: 2026-11-03, sample films AI-DLC 101 and Agent-DLC 101 (shipped with the app; the count is from those runs)
- Confirmed: 9 times

## P-004 [Stable] Voice and sound are "waiting for a listener" until a person has heard them
- Requirement: Do not describe the narration, sound effects or music as finished until a person has listened; say "waiting for a listener" in your reply.
- Source: 2026-11-03, sample films AI-DLC 101 and Agent-DLC 101 (shipped with the app; the count is from those runs)
- Confirmed: 9 times
