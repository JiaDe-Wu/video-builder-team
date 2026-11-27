---
title: "World: realistic drama"
date: 2026-11-01T01:39:57+08:00
lastmod: 2026-11-01T09:19:21+08:00
tags: [ai-dlc, reference]
status: draft
---

# Realistic drama (realistic-drama)

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Removed the "default skeleton" (a realistic version of the Series 1 structure) and replaced it with "usual forms", pointing to `../forms/`; in the score entry, the writing that belongs to the Series 1 arrangement is marked with its source; the recommended recipe cards note that they come from Series 1; the sample film is now `sample-e2e-opener` |

Tokens: `kit/worlds/realistic-drama.json`. The material is expected in the asset library (`char.lib.*`, `bg.lib.*`, `logo.lib.*`). This app ships none of it, so this world needs portraits and backgrounds you add yourself; without them use another world.

**What it suits**: films whose picture must be a work scene the audience knows: a customer meeting, a plan presentation, a review, a handoff dispute. The audience should step into "this is me last week". Which form arranges it is chosen separately in 1.2 (see "Usual forms" below).

**Mood and pace**: held down in the first part (tense, awkward), one release in the middle; a cut every 5-12 seconds, mostly slow push-ins, no fast cutting. The speaking speed of the whole film is about 2.0 words/second (Mandarin narration only: 4.2 characters/second).

**Art**
- Realistic backgrounds (the deep-blue meeting rooms, campus aerial view and reception desks of 12 made-up companies), overall leaning cold blue; the interface layer is a dark semi-transparent panel `surface`, white text `ink`, an orange accent `accent` (only for the key question and key numbers), and a blue secondary `accent2`.
- Backgrounds are lightly blurred by default (`photo.bg_blur` 6px) and darkened by 18% so that people and text stand out; a very light grain (0.035) unifies the texture.

**Characters and assets**
- Use as main characters only those in the asset library whose `framing` is consistent and whose `expr_pose_distinct` is true (64 people); when the same person switches expression, align by head width with `K.sprite(..., {headPx})`.
- When a character belongs to a made-up company (`tags.company`), use the meeting room of the same company for the background and the logo of the same company.
- At most 2 people in one shot: one speaking, one reacting.
- The bottom edge of a person sits on the bottom of the frame or on the table line; eye height roughly aligned with the horizon of the background (the default of craft-playbook).

**Composition and layout**: people on the thirds lines, the question bubble on the speaker's side with its tail pointing to the mouth; the name plate at the bottom left (`K.ui.nameplate`), used only the first time a person appears.

**Character of motion**: restrained. Entrances decelerate over 0.6 seconds, exits take 0.45 seconds; the bubble rebound is very light; no effects with a strong web feel such as edge glow, marquee or magnet.

**Default camera moves**: a slow push-in (1.0 -> 1.05-1.08) running through a sentence; when the key question lands, push in on the speaker or the reacting person; pull back when "seeing the whole picture" is needed.

**Transitions**: cross-dissolve within the same scene; to change scene use "dim and come back up"; from reality into the inner world use "background blur deepens + a point of light" leading into a cinematic-story segment.

**Score**: around 76 BPM, piano + strings as a bed; when the music pulls out completely only air-conditioner room tone is left (write it into `music_cuts`). Where it pulls out is decided by the form card's "music role" (for the first-person monologue it is the moment of being put on the spot, see `../forms/first-person-monologue.md`).

**Narration and subtitles**: first person or an observer; a warm male voice or an intellectual female voice (English: Matthew or Joanna, see `knowledge/voices.md`; Mandarin narration only: the Volcano Engine voice register is in the asset library `shared/voices.json`, to be built); subtitles 48px, white text with a shadow.

**Usual forms** (the form is chosen in 1.2; the skeleton follows the form card):
- `dialogue-sketch` (multi-character scene): two or three people going back and forth in a meeting room, with the 64 characters in the asset library available; the evidence is insufficient, and there is no sample film.
- `first-person-monologue` (first-person monologue): sample film `sample-e2e-opener` (G3 waiting to be signed). The "default skeleton" that used to be written here (cold open (the question lands) -> flashback -> consequence -> turn -> the same scene again -> end on one line) is the realistic version of its Series 1 sub-type and has been moved to `../forms/first-person-monologue.md`.
- `viewer-challenge` (viewer challenge): scene pictures for scenario questions such as "what do you reply at this moment?" (judgment, no sample film).

**Recommended recipe cards**: `meeting-question-bubbles`, `screen-to-dot`, `strike-swap`, `doc-card-stamp`, `dawn-statement`. All 5 come from the two Series 1 films and are recipes of the first-person monologue; for a person's entrance use `sprite-entrance-nameplate` (to be implemented); for other forms, look first at the "recipe table" of the corresponding form card.

**Taboos**: do not put a person whose cutout edge looks white on a bright background; do not pair an illustrated-style background with realistic people (the anime-style backgrounds in the asset library do not belong in this world); no real company or customer names.

**Sample films and references**: `sample-e2e-opener` (63.6 seconds, first-person monologue, G3 waiting to be signed); asset contact sheets are in `assets/previews/realistic-drama-*.png`.
