---
title: "Recipe card · meeting-question-bubbles: Meeting-room question bubbles"
date: 2026-11-01T01:57:58+08:00
lastmod: 2026-11-01T09:25:48+08:00
tags: [ai-dlc, reference]
status: draft
---

# meeting-question-bubbles: Meeting-room question bubbles

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Changed for form-first v1.0: added the "Applicable forms" and "Engine" rows to the property table; added the version table |

| Property | Value |
|---|---|
| Name | meeting-question-bubbles (meeting-room question bubbles) |
| One-liner | In a meeting room the customer's questions pop up as one bubble per sentence; our side is left with only an ellipsis (or cannot speak), and the picture sinks |
| Applicable intents | I01 hook, the cold open and hook question (primary), I10 silence, pauses and silence (the seconds of being stumped) |
| Applicable worlds | cinematic-story (verified, `series1-story-v2`); flat-infographic, brand-beat (verified, the off-white-background version of `series1-verify-60s`); realistic-drama (verified, `sample-e2e-opener` S02) |
| Applicable forms | Group A: first-person-monologue, dialogue-sketch |
| Engine | canvas-kit (per-pixel effects: glow, particles, gradient light, characters drawn on canvas; a native HyperFrames film puts it into a sub-composition as one canvas layer) |
| Duration | The cinematic-story version covers 2–3 lines, 12–20 seconds (original film 0–20.9 s); the flat version covers 2 lines, about 7.5 seconds (original film 15.3–23.35 s) |
| Energy | Medium (a hook when the questions land, low after the dim) |
| Status | Verified (three versions) |
| Reference implementation | `series1-story-v2/index.html` → `scene1`, `meetingRoom`, `bubble`, `slide`; `series1-verify-60s/index.html` → `sceneMeet`, `stamp`; realistic version `sample-e2e-opener/index.html` → `meeting`, `qBubble`, `chipRow` |
| Borrowed from | video-shotcraft `shots/camera/tension-camera-moves.md` ("the camera feels for the viewer rather than watching": push in + the world darkens when stumped), `shots/effects/slam-entrance-moves.md` ("an ease-out landing is setting down, only an ease-in reads as a slam"; used for the stamp) (Apache-2.0) |

## Composition

**Cinematic-story version** (cold meeting room, over-the-shoulder shot)
- Far: meeting-room base color, vertical gradient `#1B2633 → #10171F`, a floor color band below y ≥ 720; a patch of cool light at the center of the projection screen (`K.radial` 900px, `rgba(170,200,235,0.16)`).
- Middle: the proposal slide on the projection screen at the upper left (x 300, y 150, 780×440), a small "AI-made" capsule at the top right of the slide, three architecture blocks at the bottom; the slanted surface of the meeting table on the right. The customer, front, half body, at (1500, 640), scale 0.85, cool gray skin tone, looking down-left at "me".
- Near: the back of "me" (`K.personBack`, (760, 960), scale 1.8, blue-gray rim light), covering the lower-left third of the frame to form the over-the-shoulder view.
- Bubbles: two, tails pointing at the customer's head (x ≈ 1480), stacked from top to bottom. Bubble text 44px, weight 900.
- Focus: first on the customer's question; after being stumped the whole screen dims and the focus becomes the silence of "me".

**Flat / brand version** (off-white background, facing each other left and right)
- Left: a simple customer figure (head + shoulders, r 62) at (330, 640), labeled "Client" at 32px below; right: the "Us" figure, in the `faint` color.
- Bubbles: the customer's two sentences pop up one after another from the upper left (470, 230) and (470, 400), text 48px; on our side at the right one empty bubble (1330, 360) with three dots jumping in turn inside.
- Lower middle: the stamp "Redo" at 76px, rotated slightly counter-clockwise by 0.08 rad, stamped down at (960, 700).

**Realistic-drama version** (not yet implemented)
- Far: a realistic office background photo, blurred 6px and dimmed 18% (world `photo.bg_blur`, `photo.bg_dim`), slow push 1.00→1.05.
- Middle: the customer sprite at (1380, bottom edge 1080), visible height 860px; when stumped the expression can switch from normal to angry.
- Near: the back of our side; for now use the flat silhouette `K.personBack` with a 10px blur as a foreground out-of-focus object (replace it when the asset library has a back-view sprite).
- The bubbles move to the left of the customer, tails toward the customer's head; grain `K.grain(0.035)`.

## Timeline

Cinematic-story version (the line numbers in parentheses are those of the original film `series1-story-v2`):

| Moment | What happens |
|---|---|
| S(1) − 1.2 (original film second 0) | The shot starts, the camera breathes in from 1.00 to 1.04 at constant speed (until S(3) − 0.2) |
| S(1) + 2.0 | The first bubble, "Why this design?", pops up (`K.pop`, 0.5 s, scale 0.75→1 with a rebound) |
| S(1) + 4.0 | The second bubble, "What does that mean for us?", pops up |
| S(2) + 0.6 → + 1.1 | The "AI-made" capsule at the top right of the slide fades in (narration: "AI wrote it for me") |
| S(2) + 2.4 → + 3.6 | The three architecture blocks at the bottom of the slide grow one after another ("the structure is complete, and the diagram looks great") |
| S(3) − 0.2 → E(3) + 0.7 | Emphasis push 1.04→1.16, scale center (760, 700), eIOC |
| S(3) + 0.4 → + 2.0 | The whole screen dims to 42%, the vignette goes from 0.55 to 0.80 ("I couldn't say a single word") |
| From S(3) + 2.4, once per second, 4 times | Heartbeat: the camera additionally enlarges by 0.8% (exponential decay, time constant 0.22 s) and the vignette deepens by 0.18; the score drops out completely here, only the heartbeat is left |
| E(3) + 1.6 (original film S(4) + 0.3) | The shot ends; when followed by screen-to-dot, that card takes over the last 1.7 seconds |

Flat version (lines 8 and 9 of the original film `series1-verify-60s`):

| Moment | What happens |
|---|---|
| S(1) − 0.45 | The scene pushes in from the right (the verify version's `win` dx 150px; with `K.run` change it to a fade-in and put the push-in in the transition) |
| S(1) + 0.75 | The first bubble pops up (0.38 s, scale 0.6→1) |
| S(1) + 2.05 | The second bubble pops up |
| E(1) − 0.3 | Our empty bubble pops up, the three dots jump in turn at 2.2 times per second |
| S(2) + 1.05 | The stamp "Redo" is stamped down (0.22 s, from 1.9 times to 1 time the size) |
| E(2) + 0.65 | The shot ends |

## Parameters

| Parameter | Default | Feel when adjusting |
|---|---|---|
| Bubble pop interval | Cinematic version 2.0 s, flat version 1.3 s | Follows the position of the two questions in the narration; an interval <0.8 s does not leave time to read the first sentence |
| Bubble pop | `K.pop(t, t0, 0.5)` (flat version `K.pop(t, t0, 0.38, 0.6)`) | In the cinematic version do not make it bouncier; in the flat version a start of 0.6 feels more like "popping out" |
| Bubble position (cinematic version) | (1060, 250, 560×104), (990, 392, 680×104), tail x = 1480 | The original film used 1180 / 1120; pushed to 1.16 times the right edge reaches x ≈ 1890, outside the safe area (see pitfall 1) |
| Breathing push | 1.00→1.04, from the shot start to S(3) − 0.2, constant speed | A push too slow to notice may be constant speed (`craft-playbook.md` section 2) |
| Emphasis push | 1.04→1.16, S(3) − 0.2 → E(3) + 0.7, eIOC, center (760, 700) | Put the center between the back of "me" and the screen; centered on the customer it pushes the customer out of the frame |
| Dim | Black overlay 42%, 1.6 s eOC | <30% does not read as "sinking"; >55% the bubble text has too little contrast |
| Heartbeat | 4 beats, 1 s apart, camera +0.8%, vignette +0.18 | A camera pulse >1.5% reads as a screen shake; use it once only (R4 beat pump ≤1 per film) |
| Ellipsis (flat version) | 3 dots, r 11, spacing 45, phase offset 0.25, jump height 8px | Too fast reads as "loading" |
| Stamp (flat version) | 76px, rotated −0.08 rad, at S(2) + 1.05 | Stamp 0.2–0.5 s after "Redo" has been said |
| Realistic background | `bg.lib.office_nebula`, blur 6px, dim 0.18, push 1.00→1.05 | The source background is 1344×768; at 1080p it has to be enlarged 1.43 times, and a blur ≥5px hides the softness |
| Realistic sprite | `char.lib.an.normal`, visible height 860px, bottom edge 1080 | Do not enlarge more than 1.2 times the original; the original visible height is 1322px, and 860px is 0.65 times |

## Known pitfalls

1. **The push moves the bubbles out of the safe area.** In the original film the bubble right edges are at 1740 / 1800; after a push to 1.16 times centered on (760, 700) they reach 1897 / 1966. A frame pulled from the original film at 18.6 s: both bubbles' right edges are at x ≈ 1890, beyond the safe area (1824), and the tail of the second bubble touches the picture frame. Before pushing, work backward from the final multiple: right edge ≤ 760 + (1824 − 760) / 1.16 ≈ 1677.
2. **Bubbles are inside `K.cam`, so text height is recorded after scaling.** 44px text pushed to 1.16 times is recorded as 51px; write the contract's `min_px` with the value before the push starts (44 × 1.0) so it is not sent back by mistake; conversely text in a pull-back shot is recorded smaller.
3. **The dim overlay does not enter the frame log.** The black overlay drawn with `K.fill` only changes pixels; in the log the bubble text opacity is still 1. The check thinks the text is perfectly clear while the actual contrast may be too low; this has to be judged in review.
4. **The "AI-made" tag on the slide was 18px in the original film** and would be sent back in a film with `text_min_px: 22` (round 1 of `sample-gallery` was sent back for a 22px capsule). The skeleton raises it to 30px; it is story information and cannot be treated as texture text.
5. **The verify version assigns `ctx.globalAlpha =` directly in two places** (the ellipsis in `sceneMeet`, the light dot in `scenePass`), which overrides the outer shot opacity, so these dots do not fade out with the scene when it is pushed out. The skeleton always nests `K.alpha`.
6. **The shadow of the kit's `K.ui.bubble` is hard-coded `rgba(0,0,0,0.3)`, blur 36**, much heavier than the verify version (0.10), and looks dirty on an off-white background. Accept it for now; for a light shadow file a component request. The tail is a downward triangle, not the kind that slants out from the lower left like the verify version; use `tail` to give the x coordinate of the tip.
7. **The stamp uses eOC (decelerating settle)**, which reads as "pressed on". The shotcraft precedent is that only an ease-in reads as a "slam". For a slam feel, draw it yourself with `K.scaled` + `K.ease.eIC`, suggested value, to be tested.
8. The parameter order differs when porting code from the final films: `bubble(…, text, alpha, sc, { tx })` must become `K.ui.bubble(…, s, { tail, alpha, sc })`; the t and t0 of `stamp(text, x, y, t0, t, …)` are reversed in the kit; `cam(sc, fx, fy, fn)` becomes `K.cam({ s, fx, fy }, fn)`. See README section 4.
9. Realistic version: the library has no meeting-room background yet (`bg.lib.proto_room` is deprecated), so use the office background for now; all `char.lib.*` and `bg.lib.*` are currently draft, `spec/film.json` must contain `"assets": {"allow_draft": true}`, and they must be accepted before sign-off.
10. Expression switching in the realistic version: the three expression poses of the character `an` are basically the same (`expr_pose_distinct: false` in the manifest, `pose_iou_min: 0.808`), so a cross-fade in place works. In the cross-fade draw normal fully first, then overlay angry on top; do not make both semi-transparent, otherwise the background shows through the person in the middle frames.
11. The opacity in the asset log records only the `alpha` option of `K.sprite` / `K.photo` and is not multiplied by the outer `K.alpha`. During the 0.6 s of shot fade-in the check thinks the sprite is fully visible; put the sampling moment of `must_show_asset` after the fade-in has finished.
12. The radial light `K.radial` only accepts `rgba(…)` strings (the end stop uses the same color at zero alpha); with `#RRGGBB` the end-stop replacement does not take effect and a solid square is drawn.

## Shot contract example

Cinematic-story version (Series 1 sincere-narrative version, lines 1–3):

```json
{
  "id": "S01",
  "lines": [1, 2, 3],
  "owner": "motion-designer",
  "intent": "hook",
  "recipe": "meeting-question-bubbles",
  "fallback_recipes": ["fx-02-spotlight"],
  "camera": {"move": "push", "s": [1.0, 1.16], "focus": [760, 700], "ease": "eIOC"},
  "transition_out": "match-cut",
  "energy": [2, 4],
  "must_show": [
    {"text": "Why this design?", "at_line": 1, "frac": 0.3, "within_s": 0.6, "min_px": 40},
    {"text": "What does that mean for us?", "at_line": 1, "frac": 0.7, "within_s": 0.2, "min_px": 40}
  ],
  "hold_after_s": 1.5,
  "max_focus": 2,
  "rubric": ["During the seconds of being stumped, does the viewer feel embarrassed for \"me\"?", "Did any bubble leave the safe area or get pushed out of the frame?"]
}
```

Sampling moments: 1.2 + 0.3 × 6.538 + 0.6 = 3.76 s (the bubble pops up at 3.2 s, settles at 3.7 s); 1.2 + 0.7 × 6.538 + 0.2 = 5.98 s (pops up at 5.2 s, settles at 5.7 s); after adding the 1.5 s hold both bubbles are still there. The stop of the whole score during the heartbeat goes into `music_cuts` of `spec/film.json`, for example `{"from_line": 3, "from_frac": 0.5, "to_line": 4, "to_frac": 0}` (suggested value, to be tested).

Flat version (Series 1 60-second light version, lines 8 and 9):

```json
{
  "id": "S03",
  "lines": [8, 9],
  "owner": "motion-designer",
  "intent": "hook",
  "recipe": "meeting-question-bubbles",
  "camera": {"move": "static"},
  "transition_out": "push-slide",
  "energy": [3, 4],
  "must_show": [
    {"text": "Why this design?", "at_line": 8, "frac": 0.2, "within_s": 0.4, "min_px": 44},
    {"text": "What does that mean for us?", "at_line": 8, "frac": 0.55, "within_s": 0.2, "min_px": 44},
    {"text": "Redo", "at_line": 9, "frac": 0.5, "within_s": 0.4, "min_px": 60}
  ],
  "hold_after_s": 0.9,
  "max_focus": 2,
  "rubric": ["Does the jumping of the ellipsis read as \"cannot answer\"?"]
}
```

Sampling moments: 15.75 + 0.2 × 3.995 + 0.4 = 16.95 s; 15.75 + 0.55 × 3.995 + 0.2 = 18.15 s; 20.5 + 0.5 × 2.198 + 0.4 = 22.0 s (the stamp comes down at 21.55 s and is in place at 21.77 s); adding 0.9 s gives 22.9 s, and the shot starts to fade out only at 22.97 s.

Realistic-drama version (not yet implemented, all assets are draft):

```json
{
  "id": "S01",
  "lines": [1, 2, 3],
  "owner": "motion-designer",
  "intent": "hook",
  "recipe": "meeting-question-bubbles",
  "camera": {"move": "slow-push", "s": [1.0, 1.05], "focus": [1300, 420], "ease": "eIOC"},
  "transition_out": "dip-to-dark",
  "energy": [2, 4],
  "must_show": [
    {"text": "Why this design?", "at_line": 1, "frac": 0.3, "within_s": 0.6, "min_px": 40}
  ],
  "must_show_asset": [
    {"id": "char.lib.an.normal", "at_line": 1, "frac": 0.1, "within_s": 0.5},
    {"id": "bg.lib.office_nebula", "at_line": 1, "frac": 0.1, "within_s": 0.5}
  ],
  "hold_after_s": 1.5,
  "max_focus": 2,
  "rubric": ["Are the light direction and perspective of the sprite and the background consistent (eye height differs from the background horizon by ≤54px)?"]
}
```

Sampling moment: 1.2 + 0.1 × 6.538 + 0.5 = 2.35 s, after the shot fade-in (0.6 s) has finished.

## Implementation skeleton

```js
// Meeting-room question bubbles. VARIANT: "cinematic" cinematic-story / "flat" flat and brand-beat / "realistic" realistic-drama (not yet implemented)
const VARIANT = "cinematic";
const LN = VARIANT === "flat" ? [8, 9] : [1, 2, 3];   // line ids of this shot; change to the real values in timeline.json when starting work
const L1 = LN[0], L2 = LN[1], L3 = LN[2] || LN[1];
const MQ = {
  q: ["Why this design?", "What does that mean for us?"],
  scr: { x: 300, y: 150, w: 780, h: 440 }, focus: [760, 700], push0: 1.04, push1: 1.16,
  bg: "bg.lib.office_nebula", who: "char.lib.an", exprSwitch: false,
};

function mqRoom() {
  K.vgrad(["#1B2633", "#10171F"]);
  ctx.fillStyle = "rgba(30,42,56,0.6)"; ctx.fillRect(0, 720, K.W, K.H - 720);
  K.radial(MQ.scr.x + MQ.scr.w / 2, MQ.scr.y + MQ.scr.h / 2, 900, "rgba(170,200,235,0.16)", 1);
  ctx.save(); ctx.fillStyle = "#1F2B38";
  ctx.beginPath(); ctx.moveTo(1050, 790); ctx.lineTo(1920, 740); ctx.lineTo(1920, 900); ctx.lineTo(990, 930); ctx.closePath(); ctx.fill();
  ctx.restore();
  K.seg(1050, 790, 1920, 740, "rgba(180,205,230,0.18)", 3);
}
// Proposal slide on the projection screen: title bar / body bars / three architecture blocks; aiTag and boxes are 0–1 progress values
function mqSlide(x, y, w, h, o = {}) {
  const { aiTag = 0, boxes = 1, light = "#E8EDF2", ink = "#3A4A5C", bar = "#C9D2DC" } = o;
  K.rr(x, y, w, h, 6, light);
  K.rr(x + 40, y + 36, w * 0.38, 26, 6, ink);
  for (let i = 0; i < 3; i++) K.rr(x + 40, y + 90 + i * 30, w * (0.55 - i * 0.08), 12, 6, bar);
  if (aiTag > 0) {
    K.rr(x + w - 180, y + 26, 144, 48, 24, "rgba(217,122,28,0.18)", { alpha: aiTag });
    K.text("AI-made", x + w - 108, y + 51, { size: 30, weight: 700, color: K.col("accent", "#D97A1C"), alpha: aiTag });
  }
  const by = y + h - 120, bw = 120, gap = (w - 80 - bw * 3) / 2;
  for (let i = 0; i < 3; i++) {
    const p = K.clamp(boxes * 3 - i, 0, 1); if (p <= 0) continue;
    const bx = x + 40 + i * (bw + gap);
    K.rr(bx, by, bw, 70, 10, "#FFFFFF", { alpha: p, stroke: bar, lw: 2 });
    K.rr(bx + 20, by + 28, bw - 40, 12, 6, bar, { alpha: p });
    if (i < 2) K.seg(bx + bw + 8, by + 35, bx + bw + gap - 10, by + 35, ink, 3, p * 0.6);
  }
}
function mqHeartbeat(t) {
  let beat = 0;
  for (let k = 0; k < 4; k++) { const tk = S(L3) + 2.4 + k; if (t >= tk) beat = Math.max(beat, Math.exp(-(t - tk) / 0.22)); }
  return beat;
}
function mqCinematic(t) {
  const push = S(L3) - 0.2;
  const sc = t < push ? K.lerp(1, MQ.push0, K.inv(S(L1) - 1.2, push, t))
                      : K.lerp(MQ.push0, MQ.push1, K.ease.eIOC(K.inv(push, E(L3) + 0.7, t)));
  const beat = mqHeartbeat(t);
  K.cam({ s: sc * (1 + 0.008 * beat), fx: MQ.focus[0], fy: MQ.focus[1] }, () => {
    mqRoom();
    mqSlide(MQ.scr.x, MQ.scr.y, MQ.scr.w, MQ.scr.h, {
      aiTag: K.ease.eOC(K.inv(S(L2) + 0.6, S(L2) + 1.1, t)),
      boxes: K.lerp(0.34, 1, K.inv(S(L2) + 2.4, S(L2) + 3.6, t)),
    });
    K.personFront(1500, 640, 0.85, { skin: "#9EA6B0", hair: "#1E2731", body: "#2E3A48", ldx: -7, ldy: 2, brow: 0.6 });
    K.personBack(760, 960, 1.8, { col: "#070C12", rim: "#5D7C9C", rimA: 0.5 });
    const b1 = K.pop(t, S(L1) + 2.0), b2 = K.pop(t, S(L1) + 4.0);
    K.ui.bubble(1060, 250, 560, 104, MQ.q[0], { tail: 1480, alpha: b1.a, sc: b1.s, size: 44, color: "#1C2B3A" });
    K.ui.bubble(990, 392, 680, 104, MQ.q[1], { tail: 1480, alpha: b2.a, sc: b2.s, size: 44, color: "#1C2B3A" });
  });
  const dim = K.ease.eOC(K.inv(S(L3) + 0.4, S(L3) + 2.0, t));
  K.fill(`rgba(4,8,12,${(0.42 * dim).toFixed(3)})`);
  K.vignette(0.55 + 0.25 * dim + 0.18 * beat);
}
// Simple figure for the flat version: head + shoulders (no text, drawn directly with ctx)
function mqAvatar(x, y, r, color) {
  ctx.save(); ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y - r * 0.95, r, 0, K.TAU); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - r * 1.8, y + r * 2.0);
  ctx.quadraticCurveTo(x - r * 1.8, y + r * 0.3, x, y + r * 0.3);
  ctx.quadraticCurveTo(x + r * 1.8, y + r * 0.3, x + r * 1.8, y + r * 2.0); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function mqFlat(t) {
  K.fill(C.bg);
  mqAvatar(330, 640, 62, C.ink); K.text("Client", 330, 820, { size: 32, weight: 700, color: C.sub });
  mqAvatar(1600, 640, 62, C.faint); K.text("Us", 1600, 820, { size: 32, weight: 700, color: C.sub });
  const b1 = K.pop(t, S(L1) + 0.75, 0.38, 0.6), b2 = K.pop(t, S(L1) + 2.05, 0.38, 0.6);
  const fill = K.col("surface", "#FFFFFF");
  K.ui.bubble(470, 230, 620, 120, MQ.q[0], { tail: 540, alpha: b1.a, sc: b1.s, size: 48, fill });
  K.ui.bubble(470, 400, 760, 120, MQ.q[1], { tail: 540, alpha: b2.a, sc: b2.s, size: 48, fill });
  const b3 = K.pop(t, E(L1) - 0.3, 0.38, 0.6);
  if (b3.a > 0) {
    K.ui.bubble(1330, 360, 240, 110, "", { tail: 1500, alpha: b3.a, sc: b3.s, fill });
    for (let k = 0; k < 3; k++) {
      const ph = ((t - E(L1)) * 2.2 - k * 0.25) % 1, up = ph > 0 && ph < 0.5 ? Math.sin(ph * 2 * Math.PI) : 0;
      K.alpha(b3.a * (0.35 + 0.65 * up), () => { ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(1405 + k * 45, 415 - up * 8, 11, 0, K.TAU); ctx.fill(); });
    }
  }
  K.ui.stamp("Redo", 960, 700, t, S(L2) + 1.05, { size: 76, rot: -0.08 });
}
function mqRealistic(t) {
  const ph = K.T.photo || {};
  const push = K.lerp(1.0, 1.05, K.ease.eIOC(K.inv(S(L1) - 1.2, E(L3) + 0.7, t)));
  K.photo(MQ.bg, { blur: ph.bg_blur || 6, dim: ph.bg_dim || 0.18, s: push, fx: 1300, fy: 420 });
  K.sprite(`${MQ.who}.normal`, 1380, 1080, 860, { light: 0.3, shadow: 0 });
  const x = MQ.exprSwitch ? K.ease.eOC(K.inv(S(L3) + 0.4, S(L3) + 0.8, t)) : 0;   // draw normal fully first, then overlay angry
  if (x > 0) K.sprite(`${MQ.who}.angry`, 1380, 1080, 860, { alpha: x, light: 0.3, shadow: 0 });
  ctx.save(); ctx.filter = "blur(10px)"; K.personBack(560, 1010, 1.9, { col: "#06090D" }); ctx.restore();
  const b1 = K.pop(t, S(L1) + 2.0), b2 = K.pop(t, S(L1) + 4.0), bf = "rgba(244,246,248,0.96)";
  K.ui.bubble(700, 200, 560, 104, MQ.q[0], { tail: 1200, alpha: b1.a, sc: b1.s, size: 44, fill: bf, color: "#0E1218" });
  K.ui.bubble(640, 342, 680, 104, MQ.q[1], { tail: 1220, alpha: b2.a, sc: b2.s, size: 44, fill: bf, color: "#0E1218" });
  const dim = K.ease.eOC(K.inv(S(L3) + 0.4, S(L3) + 2.0, t));
  K.fill(`rgba(4,8,12,${(0.36 * dim).toFixed(3)})`);
  K.grain(ph.grain || 0.035, t);
  K.vignette(0.45 + 0.25 * dim);
}

const MQ_WIN = VARIANT === "flat" ? { s: S(L1) - 0.45, e: E(L2) + 0.65, fi: 0.42, fo: 0.38 }
                                  : { s: S(L1) - 1.2, e: E(L3) + 1.6, fi: 0.6, fo: 0.3 };
SHOTS.push({
  id: VARIANT === "flat" ? "S03" : "S01", ...MQ_WIN,
  draw: (t, a) => K.alpha(a, () => (VARIANT === "flat" ? mqFlat : VARIANT === "realistic" ? mqRealistic : mqCinematic)(t)),
});
```

## Test log

- 2026-11-01, `sample-e2e-opener` S02 (realistic-drama): background `bg.lib.office_stellar`, the CTO `cto` on the left and the SA `sa` on the right, pushing in on the CTO (1.04→1.11, center 520,520), then pushing toward the SA during the silence. The bubbles are placed at (560,230) and (560,372) and do not leave the safe area at the end of the push.
- In the realistic version **our side does not use a bubble** (the script review pointed out that bubbles look like a comic in a realistic film): our answer is drawn as a dashed "+ New feature" tag attached after the capability tags, and this row of tags dims when the customer's second question lands.
- When the film hands over, it appears a second time (S05): the two questions return at 42% opacity and are not written into the contract (the check only accepts ≥ 0.85).
- The contract check passes S02 completely (3 `must_show`, 2 `must_show_asset`, hold 1.0 s, `max_focus` 2).
