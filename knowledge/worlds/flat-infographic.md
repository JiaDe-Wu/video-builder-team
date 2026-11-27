---
title: "World: flat infographic"
date: 2026-11-01T01:39:57+08:00
lastmod: 2026-11-01T09:19:21+08:00
tags: [ai-dlc, reference]
status: draft
---

# Flat infographic (flat-infographic)

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Removed the "default skeleton" (eight-question structure) and replaced it with "usual forms", pointing to `../forms/`; "what it suits" is no longer tied to the eight questions of team showcase |

Tokens: `kit/worlds/flat-infographic.json`. Reference: a colleague's work, the film "Adoption - habitual hands-on".

**What it suits**: films whose picture must be crisp and professional: root causes, frameworks, plans, numbers, one screen answering one question; the audience should be persuaded. Which form arranges it is chosen separately in 1.2 (see "Usual forms" below).

**Mood and pace**: crisp; a new screen every 6-7 seconds, with 2-4 elements per screen popping up in turn; the speaking speed can be fast (with subtitles). From 2.6 words/second (Mandarin narration only: from 5.5 characters/second).

**Art**: light gray-blue background with a dot grid (`bg` `#E7EDEF`), white cards with a soft drop shadow, only one accent color, orange-red `#FC5835`; people's clothes use blue `#3778C7`.

**Characters and assets**: round-headed flat half-length avatars; the AI is a dark chip block (`K.ui.aiTile`); icons are linear icons with a uniform stroke width (to be added to the asset library: a Lucide / Tabler subset); metaphor objects use the Fluent Emoji flat style (to be added to the library).

**Composition and layout**: a progress bar at the top (`K.ui.topProgress`), a breadcrumb at the top left (`K.ui.breadcrumb`), a numbered title (`K.ui.numberedTitle`), a theme tag at the top right; the body is a grid of cards.

**Character of motion**: elements slide in from below with a rebound (`eOB`), cards staggered by 0.35 seconds; a stamp is "pressed" on; numbers roll; a strikethrough comparison.

**Default camera moves**: mostly fixed; several cards of one topic shift sideways as a whole (like flipping slides).

**Transitions**: a whole-screen horizontal push or a white cut; between chapters a big number card (x10) can serve as a breathing space.

**Score**: a light groove around 110 BPM (marimba, shaker, bass), fine if the voice covers it; it comes out at the end.

**Narration and subtitles**: an explanatory tone, speaking speed can be 1.2-1.5 times; subtitles sit in a white subtitle card (`subtitle.card`).

**Usual forms** (the form is chosen in 1.2; the skeleton follows the form card):
- `concept-explainer` (concept explainer): one screen, one question. The "default skeleton" of eight questions that used to be written here (problem -> root causes one and two -> solution -> why it works -> framework -> 30 days -> division of work -> scale it up tenfold -> golden line) is one arrangement from team showcase, kept as a historical skeleton in `../shots/arcs.md` section 5.
- `data-story` (data story): big numbers, curves, with the sourcing marked in the corner.
- `before-after` (before and after): strikethroughs on cards, two states in the same composition.
- `list-countdown` (list countdown), `timeline-chronicle` (timeline, W1-W4 timeline cards), `viewer-challenge` (viewer challenge).
- `talking-head-plus` (talking head plus visuals): the picture cards use this style.
- `first-person-monologue` (first-person monologue): `vdlc-hf-flat` is in progress (the same monologue script with this picture).

**Recommended recipe cards**: `flat-chrome`, `root-cause-grid`, `checklist-verdicts`, `doc-card-stamp`, `fx-11-digit-roll`, `fx-14-stagger`, `fx-04-scroll-story`.

**Taboos**: no more than one accent color on one screen; numbers must have the sourcing marked in a corner of the picture; no dark scenes and no glow effects.
