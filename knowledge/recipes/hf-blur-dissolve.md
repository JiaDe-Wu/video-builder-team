---
title: "Recipe card · hf-blur-dissolve: Scene handoff with blur"
date: 2026-11-01T20:30:00+08:00
lastmod: 2026-11-01T21:30:00+08:00
tags: [ai-dlc, reference]
status: draft
---

# hf-blur-dissolve: Scene handoff with blur

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: `kit/hf/components/blur-dissolve` (`HF.dissolve`); verified with three handoffs in `sample-hf-kit-demo` |

| Property | Value |
|---|---|
| Name | hf-blur-dissolve (scene handoff with blur) |
| One-liner | The outgoing scene fades out with a little blur and shrinks slightly; the incoming scene fades in with blur, scaling from slightly larger to its normal size; the incoming scene is already moving before the handoff |
| Applicable intents | Transition; I16 chapter, breathing space |
| Applicable worlds | All; for cinematic-story and realistic-drama, double the durations and halve the blur |
| Applicable forms | Group A (wherever a dissolve fits the emotional function); timeline-chronicle (passage of time); can be borrowed in Group C for a "title -> UI" handoff (the explainer-default approach); give a reason when borrowing |
| Engine | hyperframes (`kit/hf/components/blur-dissolve`); similar HyperFrames blocks: `transitions-blur`, `transitions-dissolve` |
| Duration | Exit 0.35 s, entrance 0.4 s, entrance starts 0.05 s later |
| Energy | Low |
| Status | Sample-verified (`sample-hf-kit-demo`: s1 -> s2 UI fades in at 4.75 s, s2 -> s3 at 12.1 s, s3 -> s4 at 20.2 s) |
| Reference implementation | `video-dlc/kit/hf/components/blur-dissolve/blur-dissolve.js`; `HF.dissolve` in the three sample sub-compositions |
| Borrowed from | motion-graphics `skills/explainer-default/SKILL.md` "between scenes the outgoing layer dissolves with a short blur (0.3–0.4 s) into the next one, which is already moving"; motion-broll `M.vis` (exit blur = 0.8 of the entrance blur, exit faster than entrance) (MIT) |

## Composition

- Two full-screen layers: the outgoing scene's wrapper and the incoming scene's wrapper (do not apply this directly to the camera world or to a layer whose transform is driven by something else; add a wrapper).
- Exit: opacity 1 -> 0, blur 0 -> 9.6 px, scale 1 -> 0.98, easeIn.
- Entrance: opacity 0 -> 1, blur 12 -> 0 px, scale 1.02 -> 1, easeOut.
- The protagonist (a through-line element) does not fade with the scene: put it outside the wrapper, or have it leave the frame at the handoff point and enter again in the next scene (see `hf-traveler` pitfall 4).

## Timeline

| Moment | What happens |
|---|---|
| M(handoff) | The outgoing scene starts to leave |
| M(handoff) + 0.05 | The incoming scene starts to enter |
| M(handoff) + 0.35 | The outgoing scene is gone |
| M(handoff) + 0.45 | The incoming scene is fully in; its own motion started before this ("already moving") |

When the scenes are in different sub-compositions, each does half: in the outgoing sub-composition `HF.dissolve(tl, wrapper, null, time)`, in the incoming one `HF.dissolve(tl, null, wrapper, time)`.

## Parameters

| Parameter | Default | Feel when adjusting |
|---|---|---|
| `dur` | 0.35 | Exit; 0.3-0.4 (explainer-default) |
| `inDur` | 0.4 | Entrance |
| `inDelay` | 0.05 | Negative = a true crossfade; positive and above 0.3 leaves a gap in the middle |
| `blur` | 12 | 8-12 on a light background; > 16 makes screenshots noticeably slower |
| `scaleOut` / `scaleIn` | 0.98 / 1.02 | 1 / 1 = a pure crossfade |

## Known pitfalls

1. **Conflicts with "old text leaves first, new text comes after".** In a true crossfade (both scenes half transparent at once), the old scene's text and the new scene's text overlap; the HyperFrames check reports `content_overlap` (the s3 -> s4 handoff in the sample film has 6 warnings). Our rule wins: when both scenes have text in the same place, let the exit finish most of the way first (`inDelay` >= 0.1) and let the scene with less text enter first; in the sample film the exit is at 20.2 s, the entrance at 20.3 s, and the first line of the closing text appears at 20.55 s.
2. **The same wrapper goes in first and out later**: the exit tween must have `immediateRender: false` (the component already does this). The first version did not, and the s2 UI was already fully visible before the handoff.
3. **Transition types**: apart from hard cuts, one film uses <= 3-4 types (`craft-playbook.md` 6.2); the sample film used three: blur-dissolve, the dot's flying handoff (grow-from style), and a hard cut on the beat.
4. **It is not the first choice for Group C**: in `transitions.md` 1.1 the dissolve is "use sparingly" for Group C, and the first choice is `grow-from` (one shape that is never cut). Use it only where the kind of thing on screen changes, such as "title -> UI" or "UI -> end card", and write the reason.
5. Full-screen blur makes screenshots slow: blur only during the 0.4 s handoff, never permanently.

## Shot contract example

```json
{
  "id": "S07",
  "lines": [],
  "owner": "motion-designer",
  "intent": "number",
  "recipe": "hf-roll-number",
  "camera": {"move": "static"},
  "transition_out": "cross-dissolve",
  "energy": [3, 4],
  "rubric": ["Does the text of the two scenes overlap during the handoff?", "Is the incoming scene already moving when it comes in?"]
}
```

## Implementation skeleton

```js
// Outgoing scene (s3): the wrapper #s3-fade wraps the camera view (the view's transform belongs to the traveler)
HF.dissolve(tl, $("s3-fade"), null, L("end-in"), { dur: 0.3 });
// Incoming scene (s4): the wrapper #s4-fade
HF.dissolve(tl, null, $("s4-fade"), L("end-in") + 0.1, { inDelay: 0, inDur: 0.4 });
```
