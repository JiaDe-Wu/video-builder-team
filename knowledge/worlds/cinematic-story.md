---
title: "World: cinematic story"
date: 2026-11-01T01:39:57+08:00
lastmod: 2026-11-01T09:19:21+08:00
tags: [ai-dlc, reference]
status: draft
---

# Cinematic story (cinematic-story)

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Removed the "default skeleton" (Series 1 five acts) and replaced it with "usual forms", pointing to `../forms/`; a world governs only the picture, and the arrangement is chosen in 1.2 by the form card; in the score and narration entries, the writing that belongs to the Series 1 arrangement is marked with its source; the recommended recipe cards note that they come from Series 1 |

Tokens: `kit/worlds/cinematic-story.json`. Sample film: `series1-story-v2` (Series 1 sincere-narrative version, 116 seconds).

**What it suits**: films whose picture must be from the heart, restrained and lingering: about attitude, culture and values, where the audience should be moved and willing to remember one line. Which form arranges it is chosen separately in 1.2 (see "Usual forms" below).

**Mood and pace**: light is the emotional line (cold -> deep night -> warm light -> daybreak). Each act is 15-35 seconds, with slow push-ins; hold 1-4 seconds after a key line. The speaking speed of the whole film is about 1.8 words/second (Mandarin narration only: 3.3 characters/second).

**Art**: night scenes in deep blue (`bg` `#0B1218`, `night`), warm orange light (`accent`, `accent2`), daybreak uses the `dawn0`/`dawn1` gradient. Large type in a serif face (the world's `fonts.serif`, Noto Serif SC, which includes Latin letters), subtitles in a sans face (`fonts.sans`).

**Characters and assets**: flat people (`K.personFront` / `K.personBack`) with expression parameters; the image that runs through the film is an orange point of light (`K.glowDot`), standing for "the answer" or "understanding".

**Composition and layout**: lots of empty space, only one focus at a time; text is written inside the scene (on rain-streaked window glass, on the sky at daybreak), not pasted onto the screen.

**Character of motion**: slow and soft; entrances 0.6 seconds; text on the glass appears left to right (`reveal`) with a glow.

**Default camera moves**: one slow push-in per act (amplitude <= 1.16); push in on the person at the emotional low; pull back for the uplift segment.

**Transitions**: the projection screen closing into a point of light; the point of light passing through a person; the lamp "click" and then an aperture opening (`K.iris`); the same composition with the light changed (cold -> warm); the white wash of daybreak.

**Score**: 72 BPM piano + strings; at the turn, minor to major and the strings enter; resolution at the end. Where the full stop goes is decided by the form card's "music role" (in the sample film `series1-story-v2` the music pulls out completely when the person is put on the spot, leaving only a heartbeat, see `../forms/first-person-monologue.md`).

**Narration and subtitles**: with narration, use an English Polly voice (Matthew by default; Ruth for a softer reading), with the tone carried by punctuation, short sentences and `gap` (Mandarin narration only: Volcano Engine Warm Ahu + one tone instruction per act; the sample film is a Mandarin first-person monologue); make key sentences into large type on the picture, and do not subtitle them again.

**Usual forms** (the form is chosen in 1.2; the skeleton follows the form card):
- `first-person-monologue` (first-person monologue): sample film `series1-story-v2`. The "default skeleton" of five acts that used to be written here (the moment -> passing through -> "I kept thinking" -> "could it be that" -> uplift) is the Series 1 sub-type of this form and has been moved to `../forms/first-person-monologue.md`.
- `concept-explainer` (concept explainer): an explanation can also use cinematic pictures; no sample film.
- `character-fable` (character fable): a fable without dialogue that tells emotion through light can be tried (judgment, no sample film).

**Recommended recipe cards**: `screen-to-dot`, `dot-pass-through`, `glass-writing`, `strike-swap`, `lamp-iris`, `ai-companion-dialogue`, `dot-settles-in-chest`, `network-growth`, `dawn-statement`, `constellation-pullback`, `final-two-dots-card`. All 11 come from `series1-story-v2` and are recipes of the first-person monologue; for other forms, look first at the "recipe table" of the corresponding form card.

**Taboos**: do not use the cards and stamps of flat infographic; orange goes only to the point of light and key words (in Series 1 the calendar page header and the "AI generated" label also used orange, which is a deviation, see craft-playbook); do not stuff numbers into the uplift segment.
