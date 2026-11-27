---
title: "Recipe card · fx-06-parallax: Parallax"
date: 2026-11-01T02:00:44+08:00
lastmod: 2026-11-01T09:08:08+08:00
tags: [ai-dlc, reference]
status: draft
---

# fx-06-parallax: Parallax

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Updated for form-first v1.0: property table gets the "Applicable forms" and "Engine" rows; version table added |

| Property | Value |
|---|---|
| Name | fx-06-parallax (parallax) |
| One-liner | Far, middle and near layers follow the same "camera shift" sideways by different factors, the near layer is blurred, and the layer with text to be read does not move |
| Applicable intents | I03 entrance (adding depth to flat pictures in realistic and cinematic-narrative worlds), I16 chapter (breathing space), I01 hook (establishing the environment) |
| Applicable worlds | cinematic-story, realistic-drama (main use: background photo + cut-out figure + blurred foreground object); launch-keynote, brand-beat usable (card tour); flat-infographic, whiteboard-doodle not used (flat space has no layers, `craft-playbook.md` 5.2 item 2) |
| Applicable forms | universal |
| Engine | both (the skeleton is canvas-kit; layout, timing and parameters can be copied as they are; a HyperFrames-native film rewrites it in the sub-composition with HTML/CSS + GSAP from the parameter table) |
| Duration | Sideways shift 2–6 s, hold ≥0.5 s at the end point (the truck in `camera-moves.md`) |
| Energy | Low–Medium |
| Status | Sample-verified |
| Reference implementation | `sample-gallery/index.html` → `demos` segment 6 (comment `// 06 parallax`, the card uses `darkCard` from the same file); `video-dlc/kit/kit.js` → `K.fx.parallax`, `K.photo` (for a sideways shift of a realistic background use `dx`) |
| Borrowed from | video-shotcraft `shots/camera/depth-layer-moves.md` (factors 0.35 / 0.7 / 1.4 plus a 0x text layer; layers must differ by a factor of ≥2 to be told apart; ≤4 layers; blurring a whole layer is expensive; a constant-speed sideways shift with no end point reads as a screensaver) (Apache-2.0) |

## Composition

Four layers, far to near:

| Layer | Content | Factor | Treatment |
|---|---|---|---|
| Far | Light spots, sky, background photo (RD uses `K.photo`) | 0.35 | Can be desaturated and lightly blurred |
| Middle | Subject: cards, cut-out figure, people | 0.7 | Sharp; this is the layer the viewer watches |
| Near | Blurred foreground objects: labels, desk edge, plant silhouette | 1.4 | Blur 4–6px, occupying only the lower edge or one side of the picture |
| Text layer | Text to be read, subtitles | 0 | Does not follow the camera |

The focus is the subject on the middle layer; at the end of the shift the subject lands on a thirds line (x = 640 or 1280).

## Timeline

| Time | What happens |
|---|---|
| S(1) − 0.4 | Shot fades in, the three layers already at their start positions |
| S(1) → E(2) − 0.5 | `drive` goes from +200 to −360 (`eIOC`), the three layers shift sideways by their factors |
| S(1) + 0.2 | The title on the text layer fades in and does not move afterwards |
| E(2) − 0.5 → end of shot | The end composition stays still for ≥0.5 s (1 s recommended) before the cut |

## Parameters

| Parameter | Default | How it feels when adjusted |
|---|---|---|
| `drive` start and end | +200 → −360 (total travel 560px) | Work the travel out on the middle layer: the distance the middle layer has to move ÷ 0.7 |
| Factors `factors` | `[0.35, 0.7, 1.4]` (kit default) | If adjacent layers differ by <2x the layers cannot be told apart; `craft-playbook.md` defaults: far 0.2–0.35, middle 0.5–0.7, near 1.0, blurred foreground objects 1.2–1.5 |
| Easing | `K.ease.eIOC` | Not constant speed (R2); the kit does not handle easing, so compute `drive` yourself |
| Near-layer blur | 5px (`ctx.filter`) | Apply only to small elements on the near layer, not to the whole layer (known pitfall 4) |
| Upper limit of sideways speed | When there is text to be read on screen, middle layer ≤320px/s | `craft-playbook.md` section 2 |
| RD background scale `s` | ≥ 1 + 2 × abs(max dx) ÷ 1920 | See known pitfall 5 |

## Known pitfalls

1. **The kit only multiplies.** `K.fx.parallax(drive, factors)` returns an array of `drive × factor`; there is no easing, no boundary, no end point. Compute `drive` yourself with `K.lerp` + `K.ease.eIOC`, and work the end point backwards so that the subject lands in place (shotcraft: a constant-speed shift with no end point reads as a screensaver).
2. **The near layer is the fastest.** In the sample, with a drive of 560px over 3 seconds, the near layer moves 784px in total, and the peak speed in the middle of `eIOC` is 1.5 times the average, about 390px/s, which exceeds "sideways shift ≤320px/s when there is text on screen". The sample's near layer holds only blurred labels, so it was acceptable; when the near layer holds sharp text, lower the near factor to 1.0 or shorten the travel.
3. **Text on a blurred layer is still logged in the frame log.** The sample's near layer wraps `K.ui.chip` in `ctx.filter = "blur(5px)"`; the chip logs sharp text at opacity 1 and 34px, and the check cannot tell it is blurred. Draw blurred decorative text with `K.text(…, { role: "texture" })` (the checks skip it); `K.ui.chip` has no `role` parameter, so the near-layer labels are assembled by hand from `K.rr` + `K.text` (the skeleton does this). The price is that the forbidden-word check does not look at `texture` text either, so put no sensitive words in blurred labels.
4. **Blurring a whole layer every frame is expensive.** shotcraft's depth-layer-moves measured that a full-screen blur on a whole layer that changes every frame can make render time more than 3 times longer. Put the blur on a few small elements of the near layer; for the RD background photo use a fixed `blur` (`photo.bg_blur` in the tokens, 6px) and do not change it frame by frame (suggested, to be measured).
5. **A sideways shift of a realistic background shows the edge.** `K.photo` covers the whole frame: a 1344×768 background scaled to 1920×1080 is exactly 1920 wide, so any `dx` shows an edge. The margin on each side = 960 × (s − 1); to shift ±50px you need `s ≥ 1.052`; scaling the background up makes it blurrier (this batch of backgrounds is only 1344 wide to begin with). `K.photo` has no `dy`; for vertical parallax wrap it in `K.cam`.
6. **The text layer's factor is 0**: text to be read and subtitles do not follow `drive` (`craft-playbook.md` 5.2 item 3); otherwise at the settle moment text height and position do not match the contract.
7. There is only one main motion at a time: while the parallax shift runs, no element in the picture plays an entrance animation (5.2 item 7).

## Shot contract example

```json
{
  "id": "S02",
  "lines": [3, 4],
  "owner": "motion-designer",
  "intent": "hook",
  "recipe": "fx-06-parallax",
  "fallback_recipes": ["fx-16-easing"],
  "camera": {"move": "parallax", "s": [1.0, 1.0], "focus": [960, 540], "ease": "eIOC"},
  "transition_out": "cross-dissolve",
  "energy": [1, 2],
  "must_show": [
    {"text": "Five steps, one pipeline", "at_line": 3, "frac": 0.3, "within_s": 0.6, "min_px": 40}
  ],
  "hold_after_s": 1.0,
  "max_focus": 1,
  "rubric": ["Can the three layers be told apart front to back", "Does the subject land on a thirds line when the shift ends", "Does the near layer steal the scene"]
}
```

## Implementation skeleton

```js
// fx-06 parallax: far (light spots), middle (cards) and near (blurred labels) layers shift sideways, the text layer stays still. Change L1, L2 to the line ids of this shot's narration
const L1 = 3, L2 = 4;
const PX = { from: 200, to: -360, factors: [0.35, 0.7, 1.4], title: "Five steps, one pipeline" };

SHOTS.push({
  id: "S02", s: S(L1) - 0.4, e: E(L2) + 0.8, fi: 0.5, fo: 0.4,
  draw: (t, a) => K.alpha(a, () => {
    K.vgrad([K.col("bg0", C.bg), C.bg, K.col("bg2", C.bg)]);
    const drive = K.lerp(PX.from, PX.to, K.ease.eIOC(K.inv(S(L1), E(L2) - 0.5, t)));
    const [far, mid, near] = K.fx.parallax(drive, PX.factors);
    // far: light spots. For realistic-drama use K.photo("bg.lib.office_nebula", { s: 1.08, dx: far, blur: 6, dim: 0.18 }) instead
    for (let k = 0; k < 6; k++) K.radial(300 + k * 360 + far, 420 + (k % 2) * 160, 220, "rgba(200,204,214,0.10)", 1);
    // middle: subject layer
    ["Brief", "Design", "Build", "Evaluate", "Ship"].forEach((s, k) => {
      const x = 240 + k * 420 + mid;
      K.ui.card(x, 420, 340, 220, { shadow: 0.8 });
      K.text(s, x + 36, 486, { size: 40, weight: 900, color: C.ink, align: "left" });
      K.rr(x + 36, 580, 220, 12, 6, C.line);
    });
    // near: blurred foreground, text only as texture (the checks skip texture)
    ctx.save(); ctx.filter = "blur(5px)";
    ["SA", "PM", "QA", "Ops", "Dev", "UX"].forEach((s, k) => {
      const x = 120 + k * 380 + near, y = 800 + (k % 2) * 40;
      K.rr(x, y - 30, 120, 60, 30, "rgba(228,197,138,0.28)");
      K.text(s, x + 60, y + 1, { size: 34, weight: 700, color: C.ink, role: "texture" });
    });
    ctx.restore();
    // text layer: factor 0
    K.text(PX.title, 1760, 300, { size: 44, weight: 700, color: C.ink, align: "right", alpha: Math.min(1, K.fx.enter(t, S(L1) + 0.2)) });
  }),
});
```
