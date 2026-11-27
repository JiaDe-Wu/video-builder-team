---
title: "Recipe card · fx-10-shimmer: Shimmer"
date: 2026-11-01T01:53:29+08:00
lastmod: 2026-11-01T09:08:08+08:00
tags: [ai-dlc, reference]
status: draft
---

# fx-10-shimmer: Shimmer

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Updated for form-first v1.0: property table gets the "Applicable forms" and "Engine" rows; version table added |

| Property | Value |
|---|---|
| Name | fx-10-shimmer (Shimmer) |
| One-liner | A diagonal band of white light sweeps across a rounded area, clipped to the corners; on a skeleton screen it sweeps twice to mean "getting ready", then the real content replaces the skeleton |
| Applicable intents | I08 timeline (loading -> ready; main), I07 number (the result card lights up once after it settles) |
| Applicable worlds | launch-keynote, brand-beat (main use; clearest on dark scenes or dark cards); flat-infographic (usable, but visible only on the gray skeleton bars, see known pitfall 1); cinematic-story, realistic-drama, whiteboard-doodle not used |
| Applicable forms | ui-walkthrough (group C), launch-reveal (group D) |
| Engine | both (the skeleton is canvas-kit; layout, timing and parameters can be copied as they are; a HyperFrames-native film rewrites it in the sub-composition with HTML/CSS + GSAP from the parameter table) |
| Duration | one sweep 0.9 s; the whole "skeleton -> ready" segment 2.5–3.5 s, plus a hold of >=1 s after it settles |
| Energy | Low |
| Status | Sample-verified |
| Reference implementation | `sample-gallery/index.html` → `demos` segment 10 (comment `// 10 shimmer`); `video-dlc/kit/kit.js` → `K.fx.shimmer` |
| Borrowed from | video-shotcraft `shots/effects/light-play-moves.md` style B sheen (a single point sweeps once and is removed after sweeping), `references/aesthetic-rules.md` Q4 (a light effect once per shot, only for the lead, clipped to the rounded corners) (Apache-2.0) |

## Composition

- Far: the world background. LK uses a graphite gradient + top light; BB uses a cream background.
- Middle: three skeleton cards of the same size side by side, each 400×420, x = 330 + k × 440, y = 340 (sample-film coordinates; the group is horizontally centered). Skeleton inside a card: a placeholder block 340×180 at the top (30 from the card edge), then three skeleton bars of width 300 / 240 / 280, height 22, row spacing 44.
- Near: the shimmer, clipped to each card's rounded corners, sweeping diagonally from left to right.
- After ready: the placeholder block is replaced by a pale accent-color fill; below it a title (44px, 900) and the status text "Ready" (32px, 500; the sample film uses 30px, raised one step to 32px for Q11 secondary text >=32px).
- Focus: whichever card is being swept; once all three are ready, focus returns to the whole group.

## Timeline

| Time | What happens |
|---|---|
| S(1) − 0.15 | The shot fades in |
| S(1) + 0.1 | The three skeleton cards fade in together (`K.fx.enter`) |
| S(1) + 0.4 + k × 0.25 | Card k gets its first sweep (k = 0, 1, 2) |
| S(1) + 1.3 + k × 0.25 | Card k gets its second sweep |
| S(1) + 2.1 + k × 0.12 | Card k changes from skeleton to real content within 0.4 s (cross-fade) |
| S(1) + 2.74 | The third card is ready, all three settled |
| >=1.0 s after settling | Hold still (R1); say words like "it's ready" in the narration during this stretch |

In a real film, align the moment of "ready" with the word in the narration that means done, and work the sweeps backwards from it.

## Parameters

| Parameter | Default | How it feels when adjusted |
|---|---|---|
| `dur` (one sweep) | 0.9 (kit default) | only the middle part is actually visible (known pitfall 3); to make the sweep readable, raise it to 1.2–1.5 |
| `width` (band width = card width × width) | 0.28 | for wide, short strips (>1000×<150) lower it to 0.12–0.15, otherwise the band is more conspicuous than the card |
| `alpha` | 0.55 (kit default, for light gray skeleton bars); 0.18 on dark scenes with dark cards (sample-film value) | above 0.3 on a dark scene it is a glaring white bar |
| `angle` | −0.35 rad (about −20°) | 0 is a vertical band and reads as a scan line; an absolute value >0.6 makes the band too slanted, like a scratch |
| Number of sweeps | 2 for loading semantics; 1 elsewhere | 3 or more reads as stuck |
| Stagger between cards | 0.25 s | 0 sweeps all three at once, like the whole screen flashing; >0.4 and the later cards wait too long |
| Ready cross-fade | 0.4 s, 0.12 s stagger between cards | a hard switch of content reads as a dropped frame |

## Known pitfalls

1. **The light color is hard-coded white; there is no `color` parameter.** The gradient of `K.fx.shimmer` is `rgba(255,255,255,0)`→`rgba(255,255,255,alpha)`→`rgba(255,255,255,0)`. On the FI card face `#F5F7FA` and the BB card face `#FFFFFF`, white light sweeping over a white card is invisible; it can be seen only when it passes over the gray skeleton bars. In light worlds, let it sweep only the skeleton screen; to "light up" a white card use fx-01 edge glow or fx-15 lift; for colored light, file a component request with the coordinator to add a `color` parameter.
2. The default `alpha` 0.55 is too bright on dark scenes. The sample film uses 0.18 on the LK graphite card (`#16171A`); in the frame at 33.8 s the band is already very clear.
3. **The visible sweep takes only 36%–60% of `dur`, and it is fastest in the middle.** The band center goes from 0.4 card widths outside the card's left edge to 0.4 card widths outside its right edge with `eIOC`; both ends are off the card and clipped away. Intersecting the card's four corners with the rotated band gives: a 400×420 card is visible for p = 0.20–0.80 (60%), a 600×380 card for 0.27–0.73 (47%), and a 1200×120 strip only 0.32–0.68 (36%). With `dur` 0.9 s the light on the strip flashes for only 0.3 s. To make the direction of the sweep clear on a strip, raise `dur` to about 1.4.
4. One per shot (Q4). Two sweeps in a row on a skeleton screen is the convention for "loading" and is the only exception; after sweeping it must be replaced by real content, otherwise the viewer thinks it is stuck.
5. The sweep writes no frame log (it is not text), so the checks cannot see it. In the contract you can write `must_show` only for the text after ready.
6. Two calls on the same card must start at least `dur` apart, otherwise the two bands overlap and read as one wider band.
7. Call it after the card and its contents are drawn; if the card is inside a `K.scaled` or `K.fx.lift` transform, call the shimmer inside the same transform, otherwise the light and the card are misaligned.

## Shot contract example

```json
{
  "id": "S04",
  "lines": [6],
  "owner": "motion-designer",
  "intent": "timeline",
  "recipe": "fx-10-shimmer",
  "fallback_recipes": ["fx-14-stagger"],
  "camera": {"move": "static"},
  "transition_out": "hard-cut",
  "energy": [1, 2],
  "must_show": [
    {"text": "Film", "at_line": 6, "frac": 0.85, "within_s": 0.6, "min_px": 40},
    {"text": "Ready", "at_line": 6, "frac": 0.85, "within_s": 0.6, "min_px": 32}
  ],
  "hold_after_s": 1.0,
  "max_focus": 1,
  "rubric": ["Can you tell the sweep goes from left to right?", "Can the viewer follow the order in which the three cards become ready?"]
}
```

The sample moment is 85% into line 6 plus 0.6 s. With a 3-second line that is about S(1) + 3.15, later than S(1) + 2.74 when the third card settles. "Ready" is secondary text, so `min_px` is 32 per Q11.

## Implementation skeleton

```js
// fx-10 shimmer: three skeleton cards sweep twice, then become ready. Change L1 to the line id of this shot's narration in timeline.json
const L1 = 6;
const SH = {
  names: ["Script", "Storyboard", "Film"], w: 400, h: 420, gap: 40, y: 340,
  dur: 0.9, alpha: 0.18, passes: [0.4, 1.3], stagger: 0.25, ready: 2.1,
};

SHOTS.push({
  id: "S04", s: S(L1) - 0.15, e: E(L1) + 1.4, fi: 0.3, fo: 0.3,
  draw: (t, a) => K.alpha(a, () => {
    K.vgrad([K.col("bg0", C.bg), C.bg, K.col("bg2", C.bg)]);
    K.vignette(0.4);
    const t0 = S(L1), r = K.T.radius || 22, n = SH.names.length;
    const x0 = 960 - (n * SH.w + (n - 1) * SH.gap) / 2;
    const ghost = K.col("surface2", C.bg2), tint = K.col("accent2", C.accent);
    const shAlpha = C.surface && C.surface.startsWith("#F") ? 0.55 : SH.alpha;   // light card faces use the kit default
    SH.names.forEach((name, k) => {
      const x = x0 + k * (SH.w + SH.gap), y = SH.y;
      const ca = Math.min(1, K.fx.enter(t, t0 + 0.1));
      const done = K.ease.eOC(K.inv(t0 + SH.ready + k * 0.12, t0 + SH.ready + k * 0.12 + 0.4, t));
      K.rr(x, y, SH.w, SH.h, r, C.surface, { alpha: ca, shadow: 1 });
      K.alpha(ca * (1 - done), () => {                       // skeleton
        K.rr(x + 30, y + 30, SH.w - 60, 180, 14, ghost);
        [300, 240, 280].forEach((bw, j) => K.rr(x + 30, y + 240 + j * 44, bw, 22, 11, ghost));
      });
      K.alpha(ca * done, () => {                             // real content
        K.alpha(0.22, () => K.rr(x + 30, y + 30, SH.w - 60, 180, 14, tint));
        K.text(name, x + 30, y + 266, { size: 44, weight: 900, color: C.ink, align: "left" });
        K.text("Ready", x + 30, y + 330, { size: 32, weight: 500, color: C.ink2, align: "left" });
      });
      SH.passes.forEach(p0 => K.fx.shimmer(x, y, SH.w, SH.h, r, t, t0 + p0 + k * SH.stagger, { dur: SH.dur, alpha: shAlpha }));
    });
  }),
});
```
