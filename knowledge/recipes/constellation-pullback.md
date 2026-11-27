---
title: "Recipe card · constellation-pullback: pull back to a screen full of desks"
date: 2026-11-01T02:02:15+08:00
lastmod: 2026-11-01T09:26:48+08:00
tags: [ai-dlc, reference]
status: draft
---

# constellation-pullback: pull back to a screen full of desks

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Updated for form-first v1.0: property table gets the "Applicable forms" and "Engine" rows; version table added; intensity converted to the 0–5 scale (`craft-playbook.md` 3.0) |

| Property | Value |
|---|---|
| Name | constellation-pullback (pull back to a screen full of desks) |
| One-liner | Pull back from a close-up of one desk to dozens of desks filling the screen, each with two points of light (a person and an AI) that come on in rings from near to far; two lines of large text stay still outside the camera |
| Applicable intents | I14 quote (from "I" to "we", main), I15 cta (handoff: scale one person's story up to everyone) |
| Applicable worlds | cinematic-story (main use, daybreak tones); launch-keynote (usable: switch to a dark stage, the points of light look like a starry sky, and the accent color becomes `accent2`) |
| Applicable forms | Group A: first-person-monologue, character-fable; scale-journey can borrow the pull-back |
| Engine | canvas-kit (per-pixel effects: glow, particles, gradient light, characters drawn on canvas; a HyperFrames-native film puts it into a sub-composition as one canvas layer) |
| Duration | 2 lines (lines 19–20 of the original film, about 3.4 seconds of narration in total); shot 106.3–111.4 seconds, about 5.1 seconds, of which the pull-back is 3.8 seconds |
| Energy | High (lift, intensity 4; 0–5 scale, v0.2 labeled it 8) |
| Status | Verified |
| Reference implementation | `series1-story-v2/index.html` → `scene8` (constant `DESKS`), background `dawnSky` |
| Borrowed from | video-shotcraft `shots/camera/tension-camera-moves.md` style B pull-back (we use it the other way round: the pull-back is not "only it is left" but "it is everywhere"; borrowed: "change in order of distance from near to far, a random order reads as a glitch" and "the opening subject fills the frame, no extra hold needed"), `shots/opening/crane-rise-reveal.md` (from detail to the whole, non-subjects dim first), Apache-2.0 |

## Composition

- Far: `dawnSky(lift = 1)`, the same sun position as at the end of the previous shot, dawn-statement. The launch-keynote version uses a graphite dark stage `K.vgrad` + top light.
- Middle (inside `K.cam`): 4 rows × 11 columns of desks. Desk c of row r is at x = 160 + 160c + 80 (when r is odd), y = 640 + 105r. Each desk = a 92px desktop line + on the left a small `ink` dot (radius 9, the person) + on the right an `accent` point of light (radius 7, the AI). A staggered layout looks more like "a crowd of people" than an aligned grid.
- Camera: `K.cam` centered on (960, 745), pulling from 1.7× to 1.0×. At 1.7× only two or three desks in the middle are in the picture; the nearest to the center is the middle one of row 3 (960, 850).
- Near (outside `K.cam`, not scaled): two lines of large text, serif 900, 96px: "It is my best teacher," at y = 270 and "and my best partner." at y = 420; "teacher" and "partner" use `accent`.
- Focus: first line of large text → points of light turning on from the center outward into a field → second line of large text. Lines 19 and 20 have no subtitles (`NOSUB`).
- The last row of desks is at y = 955, inside the subtitle area (y >= 900), so this card can only be used on lines without subtitles.

## Timeline

Lines 1 and 2 of this shot = lines 19 and 20 of the original film.

| Time | What happens |
|---|---|
| S(1) − 0.8 | Fade in over 0.7 seconds, crossing with dawn-statement; the pull-back starts at the same time |
| S(1) − 0.4 + 0.22d → + 0.6 | The AI point of light of each desk comes on (d = grid distance from this desk to the center, 0.8–6.0); the person dot goes 35% → 100% and the desktop line 50% → 100%; rings come on from near to far, the farthest is done at about S(1) + 1.5 |
| S(1) − 0.05 → + 0.6 | The first line of large text goes from faint to solid (blur 10px → 0, eOC) |
| S(2) − 0.05 → + 0.6 | The second line of large text |
| S(2) + 1.2 | The pull-back ends (3.8 seconds, eIOC) and holds on the wide view |
| S of next line − 1.0 → − 0.2 | Fade out over 0.8 seconds while the next shot, final-two-dots-card, fades in. In the original the time from the end of the pull-back (110.1 seconds) to the start of the fade-out (110.6 seconds) is only 0.5 seconds, the lower limit of "hold >=0.5 seconds after the camera move ends" |

## Parameters

| Parameter | Default | How it feels when adjusted |
|---|---|---|
| Start and end scale | 1.7 → 1.0 | `craft-playbook.md`: a reveal pulls 1.6–1.8 → 1.0; >2.0 and the starting picture is a single dot, and you cannot tell it is a desk |
| Pull-back duration | 3.8 seconds, eIOC | <2 seconds reads as "thrown away"; >4.5 seconds and the camera is still moving too long when the second line comes out |
| Zoom center | (960, 745) | Put it in the middle of the desk array; the starting picture must hold a complete desk |
| Grid | 4 × 11, spacing 160 × 105, odd rows shifted right by 80 | Going above 5 rows puts more of it into the subtitle area |
| Light-up wave | 0.22 seconds per unit of grid distance, 0.6 seconds each with eOC | In order from near to far; a random order reads as a glitch (tension-camera-moves) |
| Unlit state | person dot 35%, desktop line 50%, AI dot 0 | If everything is dark, the pull-back shows an empty picture |
| Large text | 96px serif 900, y 270 / 420, blur 10 → 0, 0.65 seconds | The text is outside the camera: the text height does not change during the pull-back |

## Known pitfalls

1. **The large text must be drawn outside `K.cam`** (as in the original). Text inside cam is scaled with it, and the frame log records the height as "font size × scale": inside cam, 96px text is logged as 163px at 1.7× and returns to 96px only at 1.0×, so the `min_px` and `max_focus` samples change with the camera.
2. **`K.runs` logs one record per segment**: the two lines split into "It is my best / teacher / ," and "and my best / partner / .", so at the midpoint of line 2 there are 6 pieces of text >=64px on screen. The contract's `max_focus` has to be 6 (this counts segments, not 6 focus points); write `must_show` by segment.
3. **The hold is squeezed by the next shot**: the second line settles at 109.5 seconds and this shot starts fading at 110.6 seconds. `hold_after_s` of 1.5 would sample opacity 0.5 at 111.0 seconds and fail; write 1.0 in the contract. For a longer hold, lengthen the gap before line 21 (about 1.06 seconds in the original).
4. Each frame has 44 desks × 2 `K.glowDot` = 88 radial gradients, and at 1.7× the radii are also scaled up, so this shot renders more slowly than the others; do not add `ctx.filter` on top.
5. The glow of `K.glowDot` is hard-coded warm orange `rgba(255,200,120,0.55)`: in the launch-keynote dark-stage version the outer ring of the dots is still warm orange, which looks warm on a cool stage.
6. The last row is in the subtitle area: for films that show subtitles, shift the whole grid up 60px or delete the last row.
7. The `accent` of launch-keynote is pure white `#FFFFFF`, almost the same as `ink` (`#F4F4F2`), so the emphasis on "teacher" and "partner" disappears; the LK version uses `accent2` (champagne gold) for emphasis. The desktop line also has to change to a light `rgba(255,255,255,0.16)`; the dark line of the original is invisible on a dark stage.
8. Both shots use `dawnSky`: in the original this shot hard-codes `lift = 1`, while the previous shot's lift is about 0.93–0.98 as it fades out, so during the 0.7-second crossing the sun differs by about 8px, which cannot be seen; if the previous shot's lift curve is changed, this one has to follow it.
9. Porting from the finished film: `cam(zoom, 960, 745, fn)` → `K.cam({ s: zoom, fx: 960, fy: 745 }, fn)`; `runs(parts, x, y, common)` → `K.runs(parts, x, y, common)` (README section 4).

## Shot contract example

```json
{
  "id": "S08",
  "lines": [19, 20],
  "owner": "motion-designer",
  "intent": "quote",
  "recipe": "constellation-pullback",
  "fallback_recipes": ["dawn-statement"],
  "camera": {"move": "reveal-pull", "s": [1.7, 1.0], "focus": [960, 745], "ease": "eIOC"},
  "transition_out": "cross-dissolve",
  "energy": [4, 5],
  "must_show": [
    {"text": "It is my best", "at_line": 19, "frac": 0, "within_s": 0.6, "min_px": 90},
    {"text": "teacher", "at_line": 19, "frac": 0, "within_s": 0.6, "min_px": 90},
    {"text": "and my best", "at_line": 20, "frac": 0, "within_s": 0.6, "min_px": 90},
    {"text": "partner", "at_line": 20, "frac": 0, "within_s": 0.6, "min_px": 90}
  ],
  "hold_after_s": 1.0,
  "max_focus": 6,
  "rubric": ["During the pull-back, do the lights come on in rings from near to far, rather than all at once", "At the wide view, is there a feeling of \"not just me\"", "While the camera moves, does the large text grow or shrink with it"]
}
```

Sample moments: first line 107.1 + 0.6 = 107.7 seconds (the faint-to-solid change from 107.05 → 107.7 has just finished); second line 108.9 + 0.6 = 109.5 seconds. After `hold_after_s` 1.0 these are 108.7 seconds and 110.5 seconds, both before this shot starts fading at 110.6 seconds. Lines 19 and 20 are in `subtitle.nosub` of film.json.

## Implementation skeleton

```js
// constellation-pullback: pull back from one desk to a screen full of desks, the large text outside the camera
// Change L1, L2 to the ids of the two lines of this shot (19, 20 in the original); NEXT is the first line of the next shot (21 in the original)
const L1 = 19, L2 = 20, NEXT = 21;
const CP = {
  s0: 1.7, focus: [960, 745], pull: [-0.8, 1.2],      // pull-back: S(L1) − 0.8 to S(L2) + 1.2
  rows: 4, cols: 11, gx: 160, gy: 105, x0: 160, y0: 640, wave: 0.22,
  lines: [[{ s: "It is my best " }, { s: "teacher", hl: true }, { s: "," }],
          [{ s: "and my best " }, { s: "partner", hl: true }, { s: "." }]],
  ys: [270, 420],
};
const DESKS = (() => {
  const out = [];
  for (let r = 0; r < CP.rows; r++) for (let c = 0; c < CP.cols; c++) out.push({
    x: CP.x0 + c * CP.gx + (r % 2) * CP.gx / 2, y: CP.y0 + r * CP.gy,
    d: Math.hypot(c - (CP.cols - 1) / 2 + (r % 2) * 0.5, (r - (CP.rows - 1) / 2) * 1.6),
  });
  return out;
})();
const night = K.T.id === "launch-keynote";
const fam = K.T.weights && K.T.weights.serif && K.T.weights.serif.length ? "serif" : "sans";
const HL = night ? K.col("accent2", C.accent) : C.accent;

function sky() {
  if (night) { K.vgrad([K.col("bg0", C.bg), C.bg, K.col("bg2", C.bg)]); K.radial(960, -200, 1300, "rgba(200,204,214,0.10)", 1); return; }
  K.vgrad([[0, K.col("dawn0", "#F4D3B4")], [0.55, K.col("dawn1", "#F7E9DA")], [1, K.col("cream", "#F7F3E8")]]);
  K.radial(960, 700, 700, "rgba(255,206,150,0.75)", 1);
  K.alpha(0.9, () => { ctx.fillStyle = "#FFE6C4"; ctx.beginPath(); ctx.arc(960, 720, 120, 0, K.TAU); ctx.fill(); });
  ctx.fillStyle = K.col("cream", "#F7F3E8"); ctx.fillRect(0, 800, K.W, K.H - 800);
  K.seg(0, 800, K.W, 800, "rgba(28,43,58,0.10)", 2);
}

SHOTS.push({
  id: "S08", s: S(L1) - 0.8, e: S(NEXT) - 0.2, fi: 0.7, fo: 0.8,
  draw: (t, a) => K.alpha(a, () => {
    sky();
    const zoom = K.lerp(CP.s0, 1.0, K.ease.eIOC(K.inv(S(L1) + CP.pull[0], S(L2) + CP.pull[1], t)));
    const deskLine = night ? "rgba(255,255,255,0.16)" : "rgba(28,43,58,0.35)";
    K.cam({ s: zoom, fx: CP.focus[0], fy: CP.focus[1] }, () => {
      DESKS.forEach(dk => {
        const on = K.ease.eOC(K.inv(S(L1) - 0.4 + dk.d * CP.wave, S(L1) + 0.2 + dk.d * CP.wave, t));
        K.seg(dk.x - 46, dk.y + 22, dk.x + 46, dk.y + 22, deskLine, 4, 0.5 + 0.5 * on);
        K.glowDot(dk.x - 16, dk.y, 9, 0.35 + 0.65 * on, C.ink, 1.4);
        K.glowDot(dk.x + 16, dk.y + 2, 7, on, HL, 3);
      });
    });
    // the large text is outside the camera: it does not scale with the pull-back, the text height stays 96px
    [L1, L2].forEach((id, k) => {
      const p = K.ease.eOC(K.inv(S(id) - 0.05, S(id) + 0.6, t));
      K.runs(CP.lines[k].map(q => ({ s: q.s, color: q.hl ? HL : C.ink })), 960, CP.ys[k],
        { size: 96, weight: 900, family: fam, alpha: p, blur: (1 - p) * 10 });
    });
  }),
});
// subtitles: add L1, L2 to the nosub of K.subtitles
```
