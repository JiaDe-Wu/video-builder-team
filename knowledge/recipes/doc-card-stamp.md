---
title: "Recipe card · doc-card-stamp: plan card and stamp"
date: 2026-11-01T01:54:33+08:00
lastmod: 2026-11-01T09:08:08+08:00
tags: [ai-dlc, reference]
status: draft
---

# doc-card-stamp: plan card and stamp

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Updated for form-first v1.0: property table gets the "Applicable forms" and "Engine" rows; version table added |

| Property | Value |
|---|---|
| Name | doc-card-stamp (plan card and stamp) |
| One-liner | A plan card pops up, several roles and an AI hand their drafts in, the body grows line by line, an "AI draft" badge is attached, and finally a stamp "ADOPTED" comes down |
| Applicable intents | I01 hook (cold open: open with one concrete case, main), I02 thesis ("the problem is at this step") |
| Applicable worlds | flat-infographic, brand-beat (main use; the verified one is cream background + navy text + orange accent); whiteboard-doodle can change it into a tracking sheet on a clipboard (to implement, see doodle-draw-on); cinematic-story, launch-keynote not used |
| Applicable forms | Group B: concept-explainer, before-after; screen-story can borrow |
| Engine | both (the skeleton is canvas-kit; layout, timing and parameters can be copied as they are; a HyperFrames-native film rewrites it in the sub-composition with HTML/CSS + GSAP from the parameter table) |
| Duration | Covers 3–4 narration lines, about 8–10 seconds; after the stamp settles, hold >=0.8 seconds before handing over to the next shot |
| Energy | Medium |
| Status | Verified |
| Reference implementation | `series1-verify-60s/index.html` → `sceneDoc` (plan card, role arrows, `DOC_BARS`, the two pills "due in 2 weeks" and "AI draft"), `stamp`, `avatar`; `video-dlc/kit/kit.js` → `ui.stamp`, `ui.card` |
| Borrowed from | video-shotcraft `shots/effects/slam-entrance-moves.md` ("ease-in is a slam, ease-out is setting something down"), `shots/ui-entrance/list-reveal.md` (the ratio of item-by-item entrance stagger to the window of a single item) (Apache-2.0) |

## Composition

- Far: cream background (`C.bg`), optionally a very faint vignette. No camera motion.
- Top left: section label "Customer plan case" + a 56px orange short line (x = 160, y = 110 / 140). It changes once per section of the film and works like the breadcrumb of a flat infographic.
- Middle: plan card 520×640, corner radius 20, white with a soft shadow, top edge y = 165, horizontally centered at the start (card center x = 960). Inside the card from top to bottom: title "Cloud plan" 44px/900; small text "Client" + a placeholder bar (no client name written); a divider; 10 body bars, in three groups of 4, 4, 2.
- Top right of the card: an orange pill "Due in 2 weeks", rotated 0.06 rad, lying over the card edge; at the right end of the title row inside the card: a light-orange pill "AI draft".
- Left: three roles (Sales, SA, Ops), simple portrait + name, stacked vertically at x = 300, y = 340 / 490 / 640, each with a gray arrow pointing at the left edge of the card.
- Right: the AI as a dark square (in the style of `ui.aiTile`, 140×140), with one orange arrow pointing at the right edge of the card.
- Near: the stamp "ADOPTED" comes down on the lower half of the card (card center x, y = 565).
- Focus order: card → three roles → AI → body growing → stamp. Only one thing moves at a time.

## Timeline

The numbers in brackets are the line numbers of the original film `series1-verify-60s`.

| Time | What happens |
|---|---|
| Shot start (within 0.75 seconds before the first line) | The section label fades in, the short line is drawn in 0.5 seconds |
| S(1) + 0.05 (original line 1) | The plan card pops up: 0.45 seconds, scale 0.6→1 with a rebound |
| S(1) + 0.9 | The "Due in 2 weeks" pill pops up |
| S(2) + k × 0.35 (original line 2, k = 0, 1, 2) | The three roles pop up in turn; each one's arrow grows to the card edge in 0.5 seconds starting at S(2) + 0.2 + k × 0.35 |
| S(2) + 1.3 | The AI square pops up; the orange arrow grows from S(2) + 1.5 to 1.9 |
| S(2) + 1.8 + i × 0.11 (i = 0…9) | The body bars grow one by one, 0.28 seconds each (the last one finishes at about S(2) + 3.1) |
| E(2) − 0.1 | The "AI draft" badge pops up |
| S(3) − 0.1 → S(3) + 0.35 (original line 3, "What next?") | Roles, arrows and AI fade out together, leaving only the card |
| S(4) + 0.1 (original line 4, "Adopted as-is.") | The stamp comes down: 0.22 seconds, scale 1.9→1; the sound-effect peak aligns with S(4) + 0.32 |
| S(5) − 0.45 → S(5) + 0.15 (first line of the next shot) | The card together with the stamp moves from the center to the left (card center x 960→590), making room for checklist-verdicts |

## Parameters

| Parameter | Default | How it feels when adjusted |
|---|---|---|
| Card size | 520×640, corner radius 20 | With width <440 the title and the badge crowd one line; with height >700 it hits the subtitle area (y >= 900) |
| Card pop-up | 0.45 seconds, popping from 0.6× to 1 (rebound coefficient of `pop` in the finished film is 1.7) | `K.pop` of the kit by default pops from 0.75 with a rebound of 1.4, which is steadier; for a flat style that should "bounce" more, pass `from: 0.6` |
| Body bars | 10 bars, row spacing 38, an extra 22 gap after bars 4 and 8; width 0.78–1.0 (last bar of each group 0.45–0.65), seed 7 | Bars of equal width read as a progress bar; without grouping they read as one gray block |
| Body growth | Interval 0.11 seconds, 0.28 seconds each, `eOC` | An interval >0.2 seconds drags; <0.06 seconds and "line by line" cannot be seen |
| Role stagger | 0.35 seconds | The roles are supporting actors, with a stagger twice as slow as the body, reading as "several people handing in drafts one after another" |
| Stamp | Size 64, rotation −0.12, 0.22 seconds from 1.9× down to 1 | Rotation >0.2 reads as crooked; a duration >0.35 seconds has no force of "stamping" |
| Make-room shift | Card center x 960→590, 0.6 seconds `eIOC` | Make room first, then let the checklist come out; do not do both at once |
| Auxiliary small text | 32px (24px in the finished film) | See known pitfall 3 |

## Known pitfalls

1. **`K.ui.stamp` and the `stamp` of the finished film have opposite parameter orders**: the kit has `(s, x, y, t, t0, o)`, the film has `(text, x, y, t0, t, size, rot)`. If t and t0 are swapped when porting, the stamp is already stamped at the very start of the shot.
2. `K.ui.stamp` only appears, it has no exit; once stamped it stays. To make it fade out with the card, wrap it in `K.alpha`; to make it move left with the card, use the card's center x for the stamp's x, do not hard-code it.
3. In the finished film the section label, "Client" and "AI draft" are all 24px, below the auxiliary-text minimum of >=32px in section 2 of `craft-playbook.md` (Q11). With `text_min_px` set to 32 in `film.json` they get sent back. The skeleton uses 32px; for text that really should not be read (for example small text next to the placeholder bar after "Client") use `role: "texture"`.
4. The text height the frame log records for the stamp's text is 64 × cos(0.12) ≈ 63.5px, so a `min_px` of 64 would fail; write 56 or 60. For the same reason it does not count toward `max_focus` (the threshold is >=64px).
5. The stamp scale uses a decelerating curve (`eOC`), which feels like "setting down" rather than "slamming" (a precedent of the shotcraft slam card). For more weight, rely on the sound effect (a stamp sound, peak aligned with the contact frame, 0–1 frames late) and on pressing the card down 2–3px on the contact frame; do not turn it into a whole-screen shake (R4: at most 3 per film).
6. The body bars are illustrative, not readable text. This shot says "there is such a draft", so bars are fine; if the narration has to say what is written in the draft, replace them with content at a real font size (Q10, publication-grade mock), otherwise viewers will try to read it.
7. Between scenes, the finished film uses a short push, "push in 150px from the right, push out to the left", and the card moving left is a motion inside the shot, so two motions overlap around line 5. Do not put contract sample moments between S(5) − 0.45 and S(5) + 0.15; the text is moving and may be judged as failing.
8. Several colors in the finished film are hard-coded and not in the world (body bars `#E6E0D4`, `#D3CCBE`, light orange `#F6E3CD`). The skeleton reads them with `K.col("bar", …)` and a default; when switching worlds the Art Director adds them to the tokens.
9. Content red line: write only generic labels like "Cloud plan" and "Client" on the card, use a placeholder bar for the client name, and never write a real company name.

## Shot contract example

```json
{
  "id": "S01",
  "lines": [1, 2, 3, 4],
  "owner": "motion-designer",
  "intent": "hook",
  "recipe": "doc-card-stamp",
  "fallback_recipes": ["fx-14-stagger"],
  "camera": {"move": "static"},
  "transition_out": "in-shot",
  "energy": [2, 3],
  "must_show": [
    {"text": "Cloud plan", "at_line": 1, "frac": 0, "within_s": 0.8, "min_px": 40},
    {"text": "AI draft", "at_line": 2, "frac": 1, "within_s": 0.4, "min_px": 32},
    {"text": "ADOPTED", "at_line": 4, "frac": 0, "within_s": 0.5, "min_px": 56}
  ],
  "hold_after_s": 0.8,
  "max_focus": 2,
  "rubric": ["Within the first 3 seconds, can you see that this is a plan written by an AI", "Does the moment the stamp comes down have weight"]
}
```

Sample moments on the original timeline: "Cloud plan" 0.75 + 0 + 0.8 = 1.55 seconds; "AI draft" 3.25 + 3.306 + 0.4 ≈ 6.96 seconds (the badge pops up at 6.46 seconds and settles at 6.96 seconds); "ADOPTED" 8.25 + 0 + 0.5 = 8.75 seconds (line 4 is only 0.75 seconds long, so `within_s` must be written explicitly; the default 0.8 seconds added in the middle of the line would sample at 9.43 seconds, only 0.2 seconds before the card moves left). The hold checks fall at 2.35, 7.76 and 9.55 seconds, all inside this shot (the shot runs until S(5) + 0.15 = 9.65 seconds).

## Implementation skeleton

```js
// doc-card-stamp: L1–L4 are the four lines of this shot, L5 is the first line of the next shot (checklist-verdicts), used to set the make-room moment
const L1 = 1, L2 = 2, L3 = 3, L4 = 4, L5 = 5;
const DC = {
  cw: 520, ch: 640, cy: 165, xC: 960, xL: 590,
  section: "Customer plan case", title: "Cloud plan", deadline: "Due in 2 weeks", aiTag: "AI draft", stamp: "ADOPTED",
  roles: ["Sales", "SA", "Ops"],
};
const DOC_BARS = (() => { const r = K.rng(7); return Array.from({ length: 10 }, (_, i) => (i % 4 === 3 ? 0.45 + 0.2 * r() : 0.78 + 0.22 * r())); })();
const BAR = K.col("bar", "#E6E0D4"), BAR2 = K.col("bar2", "#D3CCBE"), SOFT = K.col("accentSoft", "#F6E3CD");
const NAVY = K.col("navy", C.ink);

// simple portrait: head + shoulders (no text, drawn with ctx)
function avatar(x, y, r, color, alpha = 1) {
  if (alpha <= 0.002) return;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y - r * 0.95, r, 0, K.TAU); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - r * 1.8, y + r * 2.0);
  ctx.quadraticCurveTo(x - r * 1.8, y + r * 0.3, x, y + r * 0.3);
  ctx.quadraticCurveTo(x + r * 1.8, y + r * 0.3, x + r * 1.8, y + r * 2.0); ctx.closePath(); ctx.fill();
  ctx.restore();
}

// the plan card itself: returns the left x of the card, used to position the arrows and the stamp
function docCard(t, cx) {
  const x0 = cx - DC.cw / 2, pc = K.pop(t, S(L1) + 0.05, 0.45, 0.6);
  if (pc.a > 0) K.scaled(cx, DC.cy + DC.ch / 2, pc.s, () => {
    K.ui.card(x0, DC.cy, DC.cw, DC.ch, { r: 20, shadow: 1, alpha: pc.a });
    K.text(DC.title, x0 + 52, DC.cy + 78, { size: 44, weight: 900, color: C.ink, align: "left", alpha: pc.a });
    K.text("Client", x0 + 52, DC.cy + 136, { size: 32, weight: 500, color: C.sub, align: "left", alpha: pc.a });
    K.rr(x0 + 160, DC.cy + 128, 150, 16, 8, BAR, { alpha: pc.a });             // placeholder bar for the client name, no real name
    K.seg(x0 + 52, DC.cy + 180, x0 + DC.cw - 52, DC.cy + 180, C.line, 2, pc.a);
    DOC_BARS.forEach((w, i) => {
      const p = K.ease.eOC(K.inv(S(L2) + 1.8 + i * 0.11, S(L2) + 2.08 + i * 0.11, t));
      if (p <= 0) return;
      const by = DC.cy + 228 + i * 38 + (i >= 4 ? 22 : 0) + (i >= 8 ? 22 : 0);
      K.rr(x0 + 52, by, (DC.cw - 104) * w * p, 14, 7, i % 4 === 0 ? BAR2 : BAR, { alpha: pc.a });
    });
    const pt = K.pop(t, E(L2) - 0.1);
    if (pt.a > 0) K.scaled(x0 + DC.cw - 117, DC.cy + 78, pt.s, () => K.ui.chip(x0 + DC.cw - 117, DC.cy + 78, DC.aiTag,
      { size: 32, weight: 700, fill: SOFT, color: C.accent, padX: 18, alpha: pt.a, align: "center" }));
  });
  const pd = K.pop(t, S(L1) + 0.9, 0.45, 0.6);                                // due in 2 weeks: lying over the top right corner of the card
  if (pd.a > 0) { ctx.save(); ctx.translate(x0 + DC.cw - 10, DC.cy - 6); ctx.rotate(0.06); ctx.scale(pd.s, pd.s);
    K.ui.chip(0, 0, DC.deadline, { size: 32, weight: 900, fill: C.accent, color: C.cream, alpha: pd.a, align: "center" }); ctx.restore(); }
  return x0;
}

SHOTS.push({
  id: "S01", s: Math.max(0, S(L1) - 0.75), e: S(L5) + 0.15, fi: 0.42, fo: 0.01,
  draw: (t, a) => K.alpha(a, () => {
    K.fill(C.bg);
    K.vignette(0.06);
    const t00 = Math.max(0, S(L1) - 0.75);
    K.text(DC.section, 160, 110, { size: 32, weight: 700, color: C.accent, align: "left", spacing: 3, alpha: K.inv(t00 + 0.1, t00 + 0.5, t) });
    K.seg(160, 140, 160 + 56 * K.ease.eOC(K.inv(t00 + 0.1, t00 + 0.6, t)), 140, C.accent, 4);
    const shift = K.ease.eIOC(K.inv(S(L5) - 0.45, S(L5) + 0.15, t));
    const cx = K.lerp(DC.xC, DC.xL, shift);
    const x0 = docCard(t, cx);
    // roles and AI: start leaving from line 3
    const side = 1 - K.inv(S(L3) - 0.1, S(L3) + 0.35, t);
    DC.roles.forEach((name, k) => {
      const p = K.pop(t, S(L2) + k * 0.35, 0.45, 0.6), y = 340 + k * 150;
      if (p.a <= 0 || side <= 0) return;
      K.scaled(320, y, p.s, () => { avatar(300, y, 26, C.ink, p.a * side);
        K.text(name, 360, y + 4, { size: 38, weight: 700, color: C.ink, align: "left", alpha: p.a * side }); });
      K.arrow(470, y - 8, x0 - 24, y - 8, C.line, { alpha: p.a * side, p: K.ease.eOC(K.inv(S(L2) + 0.2 + k * 0.35, S(L2) + 0.7 + k * 0.35, t)) });
    });
    const pa = K.pop(t, S(L2) + 1.3, 0.45, 0.6), ax = x0 + DC.cw + 200, ay = 430;
    if (pa.a > 0 && side > 0) {
      K.scaled(ax, ay, pa.s, () => { K.rr(ax - 70, ay - 70, 140, 140, 32, NAVY, { alpha: pa.a * side, shadow: 0.6 });
        K.text("AI", ax, ay + 3, { size: 58, weight: 900, color: C.cream, alpha: pa.a * side }); });
      K.arrow(ax - 90, ay, x0 + DC.cw + 24, ay, C.accent, { alpha: pa.a * side, p: K.ease.eOC(K.inv(S(L2) + 1.5, S(L2) + 1.9, t)) });
    }
    K.ui.stamp(DC.stamp, cx, DC.cy + 400, t, S(L4) + 0.1, { size: 64, rot: -0.12 });
  }),
});
```

Handing over to the next shot: checklist-verdicts takes over from S(5) + 0.15 and redraws, unchanged, the card and the already-stamped stamp on the left (card center x = 590); both shots set `fo` and `fi` to 0.01, so the join shows no cut.
