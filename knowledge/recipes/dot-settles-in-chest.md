---
title: "Recipe card · dot-settles-in-chest: The point of light settles in the chest"
date: 2026-11-01T01:59:16+08:00
lastmod: 2026-11-01T09:26:48+08:00
tags: [ai-dlc, reference]
status: draft
---

# dot-settles-in-chest: The point of light settles in the chest

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Updated for form-first v1.0: property table gets the "Applicable forms" and "Engine" rows; version table added; intensity converted to the 0–5 scale (`craft-playbook.md` 3.0) |

| Property | Value |
|---|---|
| Name | dot-settles-in-chest (the point of light settles in the chest) |
| One-liner | A point of light flies slowly along an arc from its source (the AI, a screen, someone's hand) to the person's chest, stops, and turns into a ring of warm glow; from then on, every time this person appears, the chest keeps that light |
| Applicable intents | I13 turn (main), I12 metaphor ("the answer stays with me") |
| Applicable worlds | cinematic-story (main use); flat-infographic, brand-beat (usable: the flat figure of `K.personFront` works just as well on a light background, and the chest glow is visible on dark clothes, but the point of light in flight looks dim on a light background, see known pitfall 2) |
| Applicable forms | Group A: first-person-monologue, character-fable |
| Engine | canvas-kit (per-pixel effects: glow, particles, gradient light, characters drawn on canvas; a HyperFrames-native film puts it into a sub-composition as one canvas layer) |
| Duration | The action takes 2.0 seconds (flight 1.3 seconds; the chest glow goes from settle + 0.7 to + 2.0 until full); hold >=1.5 seconds after settling. Hung on a keyword of one narration line (80% of line 13 in the original film) |
| Energy | Medium (one of the landing points in the film where things turn from negative to positive, intensity 3; 0–5 scale, marked 6 in v0.2) |
| Status | Verified |
| Reference implementation | `series1-story-v2/index.html` → `scene4` (the "answer stays" segment after `settle`), the `glow` parameter of `personFront`; later use in `scene5` (glow 0.8) and `scene6` (glow 1); kit version of the figure: `video-dlc/kit/kit.js` → `personFront` |
| Borrowed from | video-shotcraft `shots/effects/glow-flyline-moves.md` style B (the bright head appears only during flight; one pulse at the landing point, then residual brightness remains), Apache-2.0; the optional settling ring comes from our own film `sample-agent-30s`, `scDefine` (the gold dot's forming pulse) |

## Composition

- The person: `K.personFront` front-facing half-length (original film (900, 690), s 1.12). Chest position = (x, y + 120 × s); the `glow` of `personFront` is drawn here, which in the original film is (900, 824).
- The source: the flight starts at the center of the source object offset by (−60, +20), leaving from its lower-left edge (in the original film the AI tile (1380, 500) → start (1320, 520), moving along with the tile's drift).
- The point of light: `K.glowDot` radius 13, `accent` color (`#D97A1C` in cinematic-story), with an outer warm halo. Flight path = linear interpolation lifted by `sin(πp) × 80px`. The distance is about 520px and the arc height about 15%, which is within `craft-playbook.md` 7.4, "for a displacement over 200px use an arc, with an arc height of 10–20% of the distance".
- The chest glow (`personFront` glow 0 → 1): a warm glow `rgba(255,190,110,0.55)` of radius `240s × (0.6 + 0.4 × glow)`, with a small point of light in the center of radius `13s × (0.6 + 0.4 × glow)`.
- Focus: during the flight this is the only thing moving on screen. Other elements leave at the same time (in the original film, the bubble and source card of ai-companion-dialogue fade out at settle ± 0.3 seconds).

## Timeline

Line 1 of this shot = line 13 of the original film ("… the answer will stay with me?").

| Time | What happens |
|---|---|
| settle = S(1) + D(1)×0.8 | Take-off; other elements start to fade out at the same time (± 0.3 seconds). 73.9 seconds in the original film, the narration is at the word "answer" |
| settle → + 1.3 | The point flies to the chest along the arc, decelerating with eOC, clearly slowing before it lands |
| settle + 0.7 → + 2.0 | Chest glow goes 0 → 1 (eOC). It starts 0.6 seconds before the point arrives: at + 1.14 seconds the small center point is fully lit (glow × 1.4 >= 1), and the flying point disappears at + 1.3 seconds, so the two overlap for 0.16 seconds and the handover is not visible |
| settle + 1.3 (optional) | Settling ring: radius 16 → 90, 0.6 seconds (not in the original film; suggested, to be measured) |
| After settle + 2.0 | Still; hold >=1.5 seconds before cutting. In the original film only 0.5 seconds pass between settling (75.2 seconds) and the shot starting to fade out (75.7 seconds); it is carried by the chest still glowing in the next shot |
| Every shot after that | While this person is on screen, glow stays at 0.8 (calm, `scene5` of the original film) to 1.0 (growth, `scene6` of the original film); the chest light becomes a motif running through the film |

## Parameters

| Parameter | Default | How it feels when adjusted |
|---|---|---|
| Start point | source center + (−60, +20) | Coming out through the middle of the source reads as "fired"; coming from the edge reads as "handed over" |
| End point | (px, py + 120 × s) | Must use the same expression as the chest glow of `personFront`; a few pixels of offset and the point and the chest glow do not match |
| Flight | 1.3 seconds, eOC | <0.8 seconds reads as "hit"; >2 seconds drags |
| Arc height | 80px (about 15% of the distance) | 0, a straight line, reads as mechanical; >25% looks like a thrown parabola |
| Point radius | 13 | Close to the size of the chest center point at landing (`13s × 0.6`–`13s`), so the handover is smooth |
| Chest glow brightening | settle + 0.7 → + 2.0, eOC | If it starts only after the point has arrived, you see "point gone, a gap, then light" |
| Continuation | glow 0.8–1.0 in later shots | If a later shot forgets to turn glow on, the motif breaks; put it on the 3.6 consistency check list |
| Settling ring (optional) | r 16 → 90, 0.6 seconds, 2.5px, opacity 0.6 → 0 | Suggested, to be measured; leave it out in a narrative film that should stay restrained |

## Known pitfalls

1. Neither the point of light nor the chest glow is written to the frame log: `K.glowDot` and `K.radial` do not call `K.rec`. The checks can only confirm that the person is on screen (`personFront` writes one asset record, default ID `char.flat`, which you can rename with the `id` parameter; the asset check skips IDs that start with `char.flat`). Whether the light really lands in the chest is checked by the director on key frames, and the rubric must carry this item.
2. The outer halo color of `K.glowDot` is hard-coded `rgba(255,200,120,0.55)`; the `color` passed in changes only the solid center circle. It looks warm in the cool tone of launch-keynote; on the cream background of flat-infographic and brand-beat the warm halo in flight is almost invisible and only a small solid point remains. For light-background versions set the point radius to 16; the chest glow is drawn on dark clothes and is not affected.
3. The chest glow of `personFront` is hard-coded as `K.radial(…, "rgba(255,190,110,0.55)")`; when you draw another halo yourself, also pass an `rgba()` string. `K.radial` uses a regular expression to replace the last opacity with 0 to get a same-color transparent end; a hex value does not work and draws a solid square.
4. The camera does not move during the flight: only one main motion at a time (`craft-playbook.md` 5.2 item 7). In the original film the camera is completely still here.
5. In the original film the shot fades out only 0.5 seconds after settling. As a shot of its own it must hold long enough: the shot's `e` must reach at least take-off + 2.0 + 1.5 seconds.
6. The point must be drawn after `personFront` (in front of the person); the chest glow of `personFront` is multiplied by the figure's opacity, so when the person fades in or out the light fades with it, with nothing extra to compute.

## Shot contract example

In the original film this beat sits in the same shot as ai-companion-dialogue (S04). The following is how to write it as a shot of its own: assume line 9 of a 60-second brand-beat film, "This time, the answer stayed with me." (about 2.6 seconds), carries only this beat, and the point takes off halfway through the line.

```json
{
  "id": "S06",
  "lines": [9],
  "owner": "motion-designer",
  "intent": "turn",
  "recipe": "dot-settles-in-chest",
  "fallback_recipes": ["network-growth"],
  "camera": {"move": "static"},
  "transition_out": "cross-dissolve",
  "energy": [3, 4],
  "must_show_asset": [
    {"id": "char.flat.hero", "at_line": 9, "frac": 0.5, "within_s": 2.0}
  ],
  "max_focus": 1,
  "rubric": ["Do the eyes follow the point of light all the way into the chest, rather than losing it halfway", "After settling, is the chest light the brightest thing on screen at that moment", "When this person appears in the next shot, is the chest still glowing"]
}
```

Sample moment: S(9) + 0.5 × 2.6 + 2.0 = S(9) + 3.3 seconds, which is 0.7 seconds after the end of the line and is when the chest glow has just become full, so the shot's `e` must reach at least E(9) + 1.5. This shot has no on-screen text: `hold_after_s` applies only to `must_show` text (`mustShowText` in `lib.mjs`) and would not be checked even if written, so it is left out and the hold is left to the review; `max_focus: 1` stops anyone adding large text to this shot.

## Implementation skeleton

```js
// dot-settles-in-chest: the point of light flies from the source to the chest, stops, and turns into the chest light
// Change L1 to the id of this line in timeline.json
const L1 = 9;
const DS = {
  px: 820, py: 690, ps: 1.12,     // the person
  src: [1380, 500],               // source center (an AI tile here)
  at: 0.5,                        // where in the line it takes off (0.8 in the original film, at the word "answer")
  fly: 1.3, arc: 80, ring: false, // ring: settling ring, suggested value, to be measured
};

// Chest glow: starts 0.7 seconds after take-off, full at 2.0 seconds
const glowAt = (t, t0) => K.ease.eOC(K.inv(t0 + 0.7, t0 + 2.0, t));

// Call after personFront, so the point is drawn in front of the person
function settleBeat(t, t0, o, src) {
  const chest = [o.px, o.py + 120 * o.ps], from = [src[0] - 60, src[1] + 20];
  const r = K.T.id === "cinematic-story" ? 13 : 16;
  const p = K.ease.eOC(K.inv(t0, t0 + o.fly, t));
  if (t >= t0 && p < 1) K.glowDot(K.lerp(from[0], chest[0], p), K.lerp(from[1], chest[1], p) - Math.sin(p * Math.PI) * o.arc, r, 1, C.accent);
  const rp = K.inv(t0 + o.fly, t0 + o.fly + 0.6, t);
  if (o.ring && rp > 0 && rp < 1) {
    ctx.save(); ctx.globalAlpha *= 0.6 * (1 - rp); ctx.strokeStyle = C.accent; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(chest[0], chest[1], K.lerp(16, 90, K.ease.eOC(rp)), 0, K.TAU); ctx.stroke(); ctx.restore();
  }
}

SHOTS.push({
  id: "S06", s: S(L1) - 0.6, e: E(L1) + 1.8, fi: 0.6, fo: 0.6,
  draw: (t, a) => K.alpha(a, () => {
    const dark = K.T.id === "cinematic-story";
    if (dark) { K.vgrad([[0, "#1F1914"], [1, "#15110D"]]); K.radial(DS.src[0], DS.src[1], 900, "rgba(242,182,107,0.30)", 1); }
    else K.fill(C.bg);
    const t0 = S(L1) + D(L1) * DS.at, src = [DS.src[0], DS.src[1] + Math.sin(t * 1.3) * 6];
    K.personFront(DS.px, DS.py, DS.ps, {
      skin: "#E6C7A6", hair: "#2E2219", body: "#5A4535", mouth: 0.3, ldx: 7, ldy: 1, brow: -0.2,
      glow: glowAt(t, t0), id: "char.flat.hero",
    });
    K.ui.aiTile(src[0], src[1], 1, Math.min(1, K.fx.enter(t, S(L1) - 0.4)));
    settleBeat(t, t0, DS, src);
    K.vignette(dark ? 0.5 : 0.06);
  }),
});
// When this person appears in later shots: K.personFront(x, y, s, { …, glow: 0.8 })
```
