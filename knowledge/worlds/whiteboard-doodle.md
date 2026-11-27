---
title: "World: hand-drawn whiteboard"
date: 2026-11-01T01:39:58+08:00
lastmod: 2026-11-01T09:19:21+08:00
tags: [ai-dlc, reference]
status: draft
---

# Hand-drawn whiteboard (whiteboard-doodle)

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Removed the "default skeleton" and replaced it with "usual forms", pointing to `../forms/` |

Tokens: `kit/worlds/whiteboard-doodle.json`. Reference: a colleague's work, "Quarterly principles update". **Status: to be implemented** (the stroke-draw animation, the handwriting font, the little-person library and the metaphor-object library have not been built; they are scheduled for the asset library's P2).

**What it suits**: collaboration processes, boundaries of responsibility, handoffs, who is responsible; explaining abstract things through metaphors that can be drawn.

**Mood and pace**: friendly, relaxed; a screen holds for 10-20 seconds and things are added stroke by stroke along with the narration; Speaking speed about 2.3 words/second (Mandarin narration only: 4.7 characters/second).

**Art**: a cream paper background with a faint dot grid (`bg` `#F8F7ED`), marker lines (`ink` `#38353D`, line width 4, wobble 1.6), character bodies use the 6 pastel colors in `roles`, and emphasis uses a rose-red `#DF5970` wavy underline.

**Characters and assets**: role-icon little people (cylindrical bodies with AM/SA/TAM/CSM written on the chest), a GPU cluster drawn as a smiling cabinet; the plan for people parts is to use Open Peeps (CC0) or draw them with Rough.js.

**Composition and layout**: a handwritten title with a wavy line at the top left; a fixed corner badge at the top right; a hand-drawn bordered subtitle box at the bottom; plenty of empty space in the middle.

**Character of motion**: lines appear stroke by stroke with a stroke-draw animation, text is written out character by character; the same scene accumulates; state changes (a tick, a circle, TBD turned into a name) are made directly on the picture.

**Default camera moves**: almost no movement; the transition is "clear it and redraw".

**Score**: low-volume piano bed (about 90 BPM), no drums.

**Usual forms** (the form is chosen in 1.2; the skeleton follows the form card):
- `concept-explainer` (concept explainer): the "default skeleton" that used to be written here (case -> three causes -> the practices matched one by one with the causes -> back to the case -> call to action -> golden line) is how the colleague's work "Principles" is arranged, kept as a historical skeleton in `../shots/arcs.md` 5.2.
- `character-fable` (character fable): the best fit once the metaphor-object library and the little-person library are built (to be implemented).
- `timeline-chronicle` (timeline, line drawing with strokes added step by step), `list-countdown` (list countdown), `viewer-challenge` (viewer challenge).

**Recommended recipe cards**: to be implemented (`doodle-draw-on`, `doodle-chapter-number`, `doodle-metaphor-fence` and so on, see recipes/README.md).

**Taboos**: do not mix with realistic standing portraits; no glow, gradients or depth of field.
