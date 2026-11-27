---
title: "Recipe card · sprite-entrance-nameplate: Realistic character sprite entrance with a nameplate"
date: 2026-11-01T02:04:07+08:00
lastmod: 2026-11-01T09:08:08+08:00
tags: [ai-dlc, reference]
status: draft
---

# sprite-entrance-nameplate: Realistic character sprite entrance with a nameplate

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Updated for form-first v1.0: added the "Applicable forms" and "Engine" rows to the property table; added the version table |

| Property | Value |
|---|---|
| Name | sprite-entrance-nameplate (realistic character sprite entrance with a nameplate) |
| One-liner | In front of a blurred, dimmed realistic office background, a realistic character sprite fades in and rises into place, and a nameplate slides out from the left giving the role and the (fictional) company; the whole shot pushes in very slowly by 5% |
| Applicable intents | I03 entrance, character entrance (primary); I09 roles, division of work and roles (two or three people enter in turn, each with a nameplate) |
| Applicable worlds | realistic-drama (only this one world; the `photo` field of `kit/worlds/realistic-drama.json` gives the default values for blur, dimming and grain) |
| Applicable forms | Group A: dialogue-sketch, talking-head-plus, first-person-monologue |
| Engine | canvas-kit (per-pixel effects: glow, particles, gradient light, characters drawn on canvas; a HyperFrames-native film puts it into a sub-composition as one canvas layer) |
| Duration | 1-2 narration lines, 4-7 s; after the sprite is in place and before the character "speaks", hold at least 1.5 s |
| Energy | Low to Medium |
| Status | Verified (`sample-e2e-opener` S01) |
| Reference implementation | `video-dlc/kit/kit.js` -> `photo`, `sprite` (`headPx`, `data-bbox`, `data-head`), `ui.nameplate`, `grain`; preload assets with `python3 tools/assets.py use` (`video-dlc/tools/assets.py`) |
| Borrowed from | No direct matching card; the shot grammar comes from the "character entrance" and "emotional reaction" rows of `knowledge/books/craft-playbook.md` 4.1 and the sprite enlargement limit in its section 2 |

## Composition

From far to near:

1. Background photo: `K.photo("bg.lib.office_nebula", …)` filling the frame (cover), blurred 6px and dimmed 18% (tokens `photo.bg_blur`, `photo.bg_dim`). The background is only environment, not information.
2. Character sprite: `K.sprite("char.lib.an.normal", …)`, standing on the right third line (x = 1280), medium shot: head to waist visible, legs hidden below the frame (the bottom edge baseY is set off screen). The eyes are at about y = 360 (near the upper third line). When the character faces left, leave 55-65% of the frame on the left for the nameplate and the eyeline.
3. Nameplate: `K.ui.nameplate`, left edge x = 180, top edge y = 740, dark translucent base + a 6px orange bar on the left; first line the role (52px/700 white), second line the company (32px/500 light gray).
4. Grain 0.035 + a light vignette 0.35, to unify the texture of the photo and the sprite.
5. Subtitles are at y = 990; the bottom edge of the nameplate (about 860) does not enter the subtitle area.

Focus: the character's face -> the nameplate. Only this one person is on screen.

## Timeline

Not yet implemented; the values below are suggestions.

| Moment | What happens |
|---|---|
| S(1) − 0.8 | The shot fades in (0.6 s): the background is already blurred and dimmed, and the slow push starts from this moment |
| S(1) − 0.5 | The sprite fades in and rises 30px into place, 0.7 s `eOC` (`craft-playbook.md` 4.1: 0.6-0.8 s, 20-40px) |
| S(1) + 0.3 | The nameplate slides out from the left: 0.5 s (built into the kit: moves 40px from the left back into place + the base bar widens) |
| S(1) + 0.3 -> S(1) + 1.8 | Hold (>= 1.5 s). During this time the character does not "speak"; the narration is introducing them |
| S(2) + D(2) × 0.3 (optional) | Change expression: the same person normal -> happy cross-fade 0.33 s (8-12 frames), only for people whose pose barely changes (see pitfall 9) |
| Whole shot | Slow push: character layer 1.00 -> 1.05, background layer 1.00 -> 1.02 (layered push, `craft-playbook.md` 5.2 rule 2), linear, scale center on the eyes |

## Parameters

| Parameter | Default | Feel when adjusting |
|---|---|---|
| Background blur / dim | 6px / 18% (tokens `photo`) | Blur < 4px and the background steals the scene; > 10px reads as a cut-out stuck on fog |
| Sprite size | `headPx: 240` (head width 240px; the native head width of `char.lib.an` is 247, scaled 0.97×) | Do not enlarge beyond 1.2× native (`craft-playbook.md` section 2); a 768×1344 sprite can only reach a medium shot at closest |
| Sprite position | x = 1280, eyes y ≈ 360, baseY ≈ 1505 (off screen) | Eye y = sprite top + 0.58 × headPx (suggested value, to be tested); the eyes and the background horizon differ by <= 54px |
| Entrance | 0.7 s `eOC`, rises 30px | Do not slide in from off screen; a realistic person who "walks" in needs legs |
| Nameplate font size | `size: 52` (second line = 52 × 0.62 ≈ 32px) | The kit default is 34, which makes the second line only 21px, see pitfall 5 |
| Slow push | Character 5%, background 2%, linear over the whole shot | A push that is felt but not seen as a push is right; > 8% reads as an emphasis push |
| Pause | >= 1.5 s after the sprite is in place before any line | If the character speaks the moment they are in place, the viewer has not yet seen who it is |
| Grain / vignette | 0.035 / 0.35 | The photo and the sprite differ in sharpness; grain pulls them together |

## Known pitfalls

1. **The opacity in the asset log is not multiplied by the outer `K.alpha`.** The `alpha` that `K.sprite` and `K.photo` write into the frame log is only their own `alpha` parameter. While the shot fades in or out and the outer `K.alpha(a, …)` is only 0.3, the log still says 1 and `must_show_asset` passes anyway. To make the check agree with the picture, put the entrance opacity into the `alpha` parameter of `sprite` (the skeleton does this) rather than relying on the outer fade.
2. If the image is not preloaded, `K.photo` / `K.sprite` draw nothing and report no error; there is no record in the log, and `must_show_asset` reports "not on screen". First run `python3 tools/assets.py use <project dir> bg.lib.office_nebula char.lib.an.normal` to copy the assets into the project and write them into the `ASSETS` preload area of `index.html` (this brings `data-bbox` and `data-head`).
3. **Everything in the asset library is draft right now**: `assets/manifest.json` has 667 entries, 665 draft and 2 deprecated (`bg.lib.proto_room`, `bg.lib.proto_skyline`), and not one accepted. In the animatic stage write `"assets": {"allow_draft": true}` in `film.json`; before sign-off every ID used must be accepted by a person, or the `assetsAccepted` check fails.
4. There is no meeting-room background: `bg.lib.proto_room` is deprecated. The realistic backgrounds usable now are 12 company offices (`bg.lib.office_*`), `bg.lib.reception` and `bg.lib.park`. The source backgrounds are 1344×768, so filling 1080p means enlarging 1.43×, and the blur hides the softness; for a main shot without blur, a high-resolution version has to be regenerated first.
5. The second-line font size of `K.ui.nameplate` = `size × 0.62`. With the default `size` 34 the second line is 21px, below the 32px minimum for secondary text (Q11), and `text_min_px: 32` sends it back. Pass `size: 52`. The base color is `rgba(10,14,20,0.78)` and the text colors are hard-coded as white and `#C9D1DB`, which only suits dark backgrounds.
6. The nameplate has no exit parameter and stays once it appears. To remove it, wrap it in `K.alpha`. It slides in from the left with a 40px offset in total, so leave that margin in `x` and do not sit against the safe area.
7. **Content red line**: the nameplate gives only the role ("Ops lead", "SA") and a fictional company (12 fictional customers of CDE, for example Nebula), never a real person's name. Any pinyin name in an asset ID is only a material number and must not go on screen.
8. When the sprite's bottom edge is off screen, the sprite's ground shadow is off screen too: set `shadow: 0`; use the shadow only when the full body is in frame (feet visible), and check the perspective between the soles and the background floor.
9. Changing expression: in the asset library, of 208 people measured, about 88 have almost the same pose in all three expressions (`tags.pose_iou_min` high) and 66 have clearly different poses (`tags.expr_pose_distinct: true`). The first kind can be cross-faded; for the second kind a cross-fade shows two figures overlapping, so use a hard cut on a line boundary. The framing size differs between expressions of the same person; align by head width with `headPx` (needs `data-head`).
10. The sprite does not move its mouth. When the character has lines, deliver them by off-screen voice or narration, with the speaker named in the subtitle; do not have the narration imitate the character at length while the sprite stays still.
11. The `light` parameter of `sprite` overlays a warm glow at the sprite's upper left; if the background light comes from the right, remove it or draw your own `K.radial`, with the light direction matching the background.
12. Before publishing externally, check the model output terms again for assets generated with Bedrock. Internal training films can use them.
13. When the 4th parameter of `K.sprite` is 0 and the image has no `data-head`, the computed width and height are both 0 and nothing is on screen, but the frame log still records an asset entry, so `must_show_asset` wrongly judges it "present". Always pass the real visible height, and confirm on a key-frame screenshot that the person is there.

## Shot contract example

```json
{
  "id": "S02",
  "lines": [3, 4],
  "owner": "motion-designer",
  "intent": "entrance",
  "recipe": "sprite-entrance-nameplate",
  "fallback_recipes": ["fx-06-parallax"],
  "camera": {"move": "slow-push", "s": [1.0, 1.05], "focus": [1280, 360], "ease": "linear"},
  "transition_out": "hard-cut",
  "energy": [2, 3],
  "must_show_asset": [
    {"id": "bg.lib.office_nebula", "at_line": 3, "frac": 0, "within_s": 0.2},
    {"id": "char.lib.an.normal", "at_line": 3, "frac": 0, "within_s": 0.8}
  ],
  "must_show": [
    {"text": "Ops lead", "at_line": 3, "frac": 0, "within_s": 1.2, "min_px": 48}
  ],
  "hold_after_s": 1.5,
  "max_focus": 1,
  "rubric": ["After the character is in place, is there enough time to see who they are?", "Do the sprite and the background agree on light direction and perspective?"]
}
```

Sampling: the background at the start of line 3 + 0.2 s (the shot fades in from S(3) − 0.8, already full); the sprite at + 0.8 s (entrance from S(3) − 0.5, in place at S(3) + 0.2); the nameplate at + 1.2 s (starting at S(3) + 0.3, done in 0.5 s); the hold check at + 2.7 s. During the animatic, `film.json` must have `"assets": {"allow_draft": true}`.

## Implementation skeleton

```js
// sprite-entrance-nameplate: L1 is the line where the character enters, L2 is the next line (optional expression change)
const L1 = 3, L2 = 4;
const SE = {
  bg: "bg.lib.office_nebula", who: "char.lib.an", expr: ["normal", "happy"], switchAt: 0.3,
  x: 1280, eyeY: 360, headPx: 240, flip: false,
  name: "Ops lead", org: "Nebula (fictional company) · Client side", plateX: 180, plateY: 740, plateSize: 52,
  push: 0.05, bgPush: 0.02,
};
const PH = K.T.photo || { bg_blur: 6, bg_dim: 0.18, grain: 0.035 };

SHOTS.push({
  id: "S02", s: S(L1) - 0.8, e: E(L2) + 0.6, fi: 0.6, fo: 0.45,
  draw: (t, a) => K.alpha(a, () => {
    const s0 = S(L1) - 0.8, p = K.inv(s0, E(L2) + 0.6, t);                  // progress over the whole shot, used by the slow push
    K.fill(C.bg);
    K.photo(SE.bg, { blur: PH.bg_blur, dim: PH.bg_dim, s: 1 + SE.bgPush * p });
    // Character layer: scale center on the eyes, push in 5%
    const top = SE.eyeY - 0.58 * SE.headPx;                                    // suggested value, to be tested
    const en = K.ease.eOC(K.inv(S(L1) - 0.5, S(L1) + 0.2, t));
    const sw = K.ease.eIOC(K.inv(S(L2) + D(L2) * SE.switchAt, S(L2) + D(L2) * SE.switchAt + 0.33, t));
    const hVis = 1322 * (SE.headPx / 247);                                    // 1322 = visible height of the bbox, 247 = native head width (change both when you change the person)
    K.cam({ s: 1 + SE.push * p, fx: SE.x, fy: SE.eyeY }, () => {
      const baseY = top + hVis + (1 - en) * 30;
      K.sprite(`${SE.who}.${SE.expr[0]}`, SE.x, baseY, hVis, { headPx: SE.headPx, alpha: en * (1 - sw), shadow: 0, flip: SE.flip });
      if (sw > 0) K.sprite(`${SE.who}.${SE.expr[1]}`, SE.x, baseY, hVis, { headPx: SE.headPx, alpha: en * sw, shadow: 0, flip: SE.flip });
    });
    // Nameplate: does not follow the camera push
    K.ui.nameplate(SE.plateX, SE.plateY, SE.name, SE.org, t, S(L1) + 0.3, { accent: C.accent, size: SE.plateSize });
    K.vignette(0.35);
    K.grain(PH.grain, t);
  }),
});
```

When `K.sprite` is given `headPx` and the image has `data-head`, the size is computed from the head width and the 4th parameter (visible height) has no effect; without `data-head` the size is computed from the 4th parameter. So give both correctly, see pitfall 13.

## Test log

- 2026-11-01, `sample-e2e-opener` S01: two people on screen at the same time, each with a nameplate appearing once (Client CTO · stellar (fictional company), Me · Solutions Architect SA), in the lower third at y 790, entering in 0.5 s, held 3 s, retracting in 0.5 s (retraction is done by wrapping in `K.alpha`: `ui.nameplate` has no exit parameter).
- Font size 44 (second line about 27px, which passes `text_min_px: 26`); the vertical bar of the nameplate was changed to a neutral white `rgba(244,246,248,0.7)`, leaving the accent color for the question and the answer.
- Both characters use a head width of 170px, so the size does not jump when the expression changes; the normal and happy poses of `sa` differ (in normal they hold a document), and a 0.5 s cross-fade is acceptable.
