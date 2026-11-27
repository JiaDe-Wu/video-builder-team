---
title: "Precedents: how the video-shotcraft aesthetic rules were adopted"
date: 2026-11-01T01:41:29+08:00
lastmod: 2026-11-01T09:04:08+08:00
tags: [ai-dlc, reference]
status: draft
---

# video-shotcraft aesthetic rules: what was adopted and what differs

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Changed for form-first v1.0: added an "Applies to forms" column; filled in the 27 rules of the original (added Q2, Q7-Q10, S4, S5, C2, C3, P3; the original table had only 17, and the Final Review must go through 27 one by one); Q1 drops the premise "most of ours are not product films"; S3's "sound effects hang on the sentence" became hang on the anchor |

Original: `references/aesthetic-rules.md` of the video-shotcraft project (Apache-2.0; the precedents come from the rework its author did on web product promo films). Its setting is web product promo films; ours are short films for enterprises, so each rule is judged one by one. It is closest to our C group (UI walkthrough) and D group (launch reveal).

| ID | Rule (paraphrased) | Ours | Applies to forms | Notes |
|---|---|---|---|---|
| R1 | Hold still for >= 1 second once the key information has landed | Adopted | General | Written into the contract as `hold_after_s`; default 1.0 |
| R2 | The sense of speed comes from acceleration; a batch entrance gets faster and faster and stops for 0.5 seconds at the end | Adopted | General | `K.fx.stagger(accel)` |
| R3 | Better slow than fast; the first version is slowed down one notch by default; interaction demos run at the speed of a real person's operation | Adopted | General | Read together with J-13. Especially for operation segments in C group: the audience must be able to follow along and do it once |
| R4 | At most 3 full-frame impacts in the whole film; by default only move the element layer | Adopted | General | D group beat-matched cuts exceed it most easily; HyperFrames shader transitions count toward these 3 |
| Q1 | A replica of a real page must be a screenshot; a hand-built UI must be publication quality; data follows the risk-based sourcing | Adopted | General (any shot where an interface appears) | Most used in C and D groups. Accounts, customers and notification content on an interface are made up or masked per J-12 |
| Q2 | A UI texture under 3D perspective is rasterized at 2-4 times native size and then scaled down; for blurry text, check the texture resolution chain first | Adopted | General (when a 3D shot has an interface or text) | Before using HyperFrames native 3D blocks (`ui-3d-reveal`, `vfx-iphone-device` and so on), crop frame by frame and look at the text edges |
| Q3 | No handheld shake on bright scenes | Adopted | General | |
| Q4 | Do not use shimmer sweeps in bulk, at most once per shot, clipped inside the rounded corners | Adopted | General | `K.fx.shimmer` clips inside the rounded corners by default |
| Q5 | Open with only one main subject | Adopted | General | Means the visual subject (one element, one question, one person), not the protagonist of the plot |
| Q6 | Face information-dense shots straight on; check a stylized tilt shot by shot | Adopted | General | `K.fx.tilt`: cards with text <= 12 degrees |
| Q7 | The four-piece close-up of an object: side tilt, a perceptible height, an orbit, a contrasting dark material background | Partly adopted | launch-reveal, ui-walkthrough | Used only in product or object close-ups; other forms have no such class of shot as an "object close-up" |
| Q8 | Make the ending a "launch group photo": the elements already shown fly in and surround the wordmark, with the energy at the peak of the film | Partly adopted | launch-reveal | Applies only to the closing card of a launch reveal. A group ends on an invitation or a quiet frame, B group answers the opening question, and neither requires an energy peak |
| Q9 | The endpoint of a flying-in element is a real slot in the page layout, not floating | Adopted | General | Most common in C group interface films; also applies to card assembly in flat infographics |
| Q10 | A document-type mock must be publication quality: native typography, text filling the page, the full layout in frame | Adopted | General (when a document or interface mock appears) | Content follows J-10 and J-12: numbers have sources, names are made up |
| Q11 | Effective subtitle text height >= 56px (small phone window) | Changed to >= 44px | General | We mostly project in meeting rooms; `subtitle.min_px` in `spec/film.json` is adjusted to the occasion |
| S1 | Sound effects use a film vocabulary, not game timbres; for BGM choose an electronic bed with a strong kick | Partly adopted | Sound-effect vocabulary: General; music genre: launch-reveal, ui-walkthrough | "No game timbres, but Foley is allowed" is General; the music genre follows the form card's "music role" and the world, and A group is mostly a piano bed |
| S2 | Sound effects are managed by pinning them to frames, and repeated hits must vary | Adopted | General | `build/cues.json` |
| S3 | Do the sound after the picture is locked; re-pin when the timeline changes | Adopted | General | Our sound effects hang on anchors (sentence, beat, unit, marker), and follow automatically when an anchor changes; the check chain currently supports only sentence anchors |
| S4 | Foley before decorative sound; cut the audio to the same length as the action | Adopted | General | Typing, clicking and alert sounds in C group need it most |
| S5 | Picture-sound alignment adds two offsets: the output audio-track offset measured on the render pipeline, and the lag of the source's peak measured per file | Adopted | General | Measure the HyperFrames native and canvas render pipelines separately; do not carry constants from one to the other |
| C1 | Rewrite the copy shot by shot after the picture is locked; give even pure-animation segments commentary | Partly adopted | General | After the 3.4 edit, look back at the subtitles and the on-screen text. "Commentary on pure-animation segments" is not mandatory: D group and films without narration rely on on-screen text, and must be understandable on mute |
| C2 | Write a slogan as "team + feature name + concrete benefit", and make abstract metaphor words concrete | Partly adopted | General | Write concrete features and benefits; do not use real product names (J-12), use made-up names or feature descriptions. Slogans and taglines in D group need it most |
| C3 | Annotation text in a 3D shot goes into the same 3D space | Adopted | General (when a 3D shot has annotations) | Often used in B group scale-journey and D group 3D reveal shots |
| P1 | Before delivery, capture frames yourself and check them one by one | Adopted | General | Probe key frames + contact sheet |
| P2 | Break a reference film into a list of techniques first, then judge shot by shot | Adopted | General | The style handbook was made this way |
| P3 | For feedback whose reference is vague, confirm the object first; if you changed the wrong thing, roll back the whole version instead of patching the wrong one | Adopted | General | We roll back by round files (`build/rounds.json`) and the `docs/` version log |
| P4 | A technique is the star only once in the whole film | Adopted | General | An item in the Final Review score sheet |

Distribution: of the 27 rules, 24 are General (Q2, Q10 and C3 carry the condition "when an interface / 3D appears"), 2 hold only in a few forms (Q7, Q8), and 1 is half general and half limited (S1).
