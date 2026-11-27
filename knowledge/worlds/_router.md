---
title: "L1 world router: once the form is chosen, pick the art, score and feel of the whole film from the form card's usual worlds and the occasion"
date: 2026-11-01T01:39:57+08:00
lastmod: 2026-11-01T09:19:21+08:00
tags: [ai-dlc, reference]
status: draft
---

# L1 world router

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: 6 worlds, the selection table, the mixing rules |
| v0.2 | 2026-11-01 | Removed "answer two questions first" (choosing a world by content, such as "the protagonist is a specific person -> realistic drama or cinematic story") and changed it to "choose the form in 1.2 first, then choose by the form card's usual worlds and the occasion"; added the "form -> usual worlds" table; the selection table's "viewpoint type" column became "what the picture suits", with a "usual forms" column added, and sample films brought up to 2026-11-01; in the file structure "default skeleton" became "usual forms" |

Used in 1.2 (the Director writes a world and engine for every form candidate in the form proposal) and 2.2 (the Art Director finalizes). A film has only one main world; mixing follows the rules below only, and must be written into `docs/2.2-world.md`.

**A world governs only the picture** (color, type, texture, assets, feel of motion) and does not decide the arrangement. The form (L0, `../forms/`) decides how information advances, how the script is written and how timing is done; the engine decides what it is built with. The three are chosen separately.

## Choose the form first, then the world

1. **Choose the form first in 1.2**: use the scene lookup in `../forms/_router.md` to propose 2-3 form candidates (from at least two different groups), and a person decides at G0. Do not infer the world directly from content: "the protagonist is a specific person" does not mean realistic drama or cinematic story; the story of the same person can be a character fable, a multi-character scene or a talking head plus visuals, or be told with flat-infographic pictures.
2. **Then choose by the form card's "usual worlds and engines"**: each form card lists its usual worlds (summarized in the table below). Pick from those, or explain why you use one outside the table.
3. **Trade off by the occasion** (judgment, not measured):
   - Meeting-room projection with bright lights: a light background (flat infographic, brand beat, hand-drawn whiteboard) is steadier; dark scenes (cinematic story, launch keynote, realistic drama) go gray in a bright room, so check the actual effect before projecting.
   - Vertical phone screens and muted autoplay: type must be large and the background simple; the approach of writing text inside the scene (cinematic story) tends to make the text too small.
   - Whether the assets are enough: realistic drama needs accepted characters from the asset library; the outline and little-person library of the hand-drawn whiteboard has not been built (to be implemented).
   - It must fit the colors of the deck before and after it and of the presenter (example: the end of `series1-verify-60s` uses the same navy background as the deck cover).
4. **Check against the portfolio** (`../portfolio.md`): worlds have no guardrail, but changing the world of the same form does not count as changing the form (`vdlc-hf-flat`, `vdlc-hf-keynote` and `sample-e2e-opener` are the same first-person-monologue script).

### Form -> usual worlds

Taken from the "usual worlds and engines" section of each form card; "-" means none of the six existing worlds fits, so one must be borrowed or a new one built.

| Form | Usual worlds | Sample films of this system |
|---|---|---|
| `first-person-monologue` First-person monologue | Cinematic story, realistic drama, brand beat; flat infographic and launch keynote are being tried | `series1-story-v2` (cinematic story), `series1-verify-60s` (brand beat), `sample-e2e-opener` (realistic drama); `vdlc-hf-flat`, `vdlc-hf-keynote` in progress |
| `character-fable` Character fable | Hand-drawn whiteboard (to be implemented); cinematic story can be tried | none |
| `dialogue-sketch` Multi-character scene | Realistic drama; flat infographic (flat characters) | none |
| `talking-head-plus` Talking head plus visuals | Live-action footage + the picture cards of flat infographic | none |
| `concept-explainer` Concept explainer | Flat infographic, hand-drawn whiteboard; cinematic story also works | none |
| `scale-journey` Scale journey | - (borrow the dark scene of the launch keynote) | none |
| `timeline-chronicle` Timeline | Flat infographic, brand beat, hand-drawn whiteboard | none |
| `data-story` Data story | Flat infographic, launch keynote | none |
| `before-after` Before and after | Flat infographic, launch keynote | none |
| `list-countdown` List countdown | Flat infographic, brand beat, hand-drawn whiteboard | none |
| `ui-walkthrough` UI walkthrough | - (borrow some recipes from the launch keynote and flat infographic) | none |
| `screen-story` Story inside a screen | - (borrow the dark scene of the launch keynote for the terminal segment) | none |
| `launch-reveal` Launch reveal | Launch keynote, brand beat | `sample-agent-30s` (brand beat) |
| `kinetic-manifesto` Manifesto / kinetic type | Brand beat, launch keynote | none |
| `beat-montage` Beat montage | Brand beat | none |
| `viewer-challenge` Viewer challenge | Flat infographic, hand-drawn whiteboard; realistic drama for scenario questions; for security topics borrow the dark scene of the launch keynote | none |

## Selection table

| World | File | What the picture suits | Mood | Usual forms | Typical length | Sample films |
|---|---|---|---|---|---|---|
| Realistic drama | `realistic-drama.md` | A customer or work scene the audience knows, to step into "this is me" | Tense, awkward, relieved | Multi-character scene, first-person monologue, viewer challenge | 60-120 s | `sample-e2e-opener` (first-person monologue, G3 waiting to be signed) |
| Cinematic story | `cinematic-story.md` | From the heart, restrained, lingering; about attitude and culture | From the heart, restrained, lingering | First-person monologue, concept explainer, character fable | 90-120 s | `series1-story-v2` (first-person monologue) |
| Flat infographic | `flat-infographic.md` | Root causes, frameworks, plans, numbers; one screen answers one question | Crisp, professional | Concept explainer, data story, before and after, list countdown, timeline, viewer challenge, the picture cards of talking head plus visuals | 60-180 s | A colleague's work "Adoption"; `vdlc-hf-flat` (in progress, first-person monologue) |
| Hand-drawn whiteboard | `whiteboard-doodle.md` | Collaboration processes, boundaries of responsibility, handoffs; explaining abstract things through metaphor | Friendly, relaxed | Concept explainer, character fable, timeline, list countdown, viewer challenge | 120-300 s | A colleague's work "Principles" (to be implemented by us) |
| Brand beat | `brand-beat.md` | One name, one set of steps; cut on the beat | Forceful, bright | Launch reveal, manifesto, beat montage, list countdown, timeline | 30-60 s | `sample-agent-30s` (launch reveal), `series1-verify-60s` (first-person monologue, classification to be checked) |
| Launch keynote | `launch-keynote.md` | Launch or reveal of a product or capability | Grand, premium | Launch reveal, manifesto, data story, before and after; borrowed by scale journey and the interface forms | 30-90 s | `sample-gallery` (motion sample collection); `vdlc-hf-keynote` (in progress, first-person monologue) |

## Mixing rules

- **Opening narrative + explanatory body**: for the first 20-40 seconds use the pictures of realistic drama or cinematic story to set up the question, then cut to flat infographic to explain the plan (the form of each part is written separately into 1.5). The switch point must be a designed transition (for example "dim and come back up"), and the two parts share the same accent color.
- **Putting a person into an explanation**: a flat infographic may hold a realistic standing portrait as a "person card", but only inside a card frame, never standing directly on the infographic background.
- **Do not mix**: hand-drawn whiteboard and realistic standing portraits are not mixed; the dark scenes of the launch keynote and the light background of flat infographic are not switched back and forth within one segment.

## Structure of each world file

Version table -> what it suits (picture) -> mood and pace -> art (color values refer to `kit/worlds/<id>.json`) -> characters and assets -> composition and layout -> character of motion -> default camera moves -> transitions -> score -> narration and subtitles -> usual forms (pointing to `../forms/`, no skeleton written; the skeleton follows the form card) -> recommended recipe cards -> taboos -> sample films and references.
