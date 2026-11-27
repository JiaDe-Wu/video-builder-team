---
title: "Recipe card · slam-title-period: A beat of stillness, the title slams in, a gold dot lands as the period"
date: 2026-11-01T02:02:31+08:00
lastmod: 2026-11-01T09:08:08+08:00
tags: [ai-dlc, reference]
status: draft
---

# slam-title-period: A beat of stillness, the title slams in, a gold dot lands as the period

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Updated for form-first v1.0: added the "Applicable forms" and "Engine" rows to the property table; added the version table |

| Property | Value |
|---|---|
| Name | slam-title-period (a beat of stillness, the title slams in, a gold dot lands as the period) |
| One-liner | The previous shot freezes and the music stops for one beat; on the same frame as the heavy hit the picture hard-cuts to black, the title slams from 1.55× down to 1×, the screen shakes and a burst of light flares; the subtitle floats up, and the gold dot that runs through the whole film drops from above, bounces once, and stops at the end of the subtitle as the period |
| Applicable intents | I15 CTA ending (brand finish, primary); I14 quote (the title itself is the last line) |
| Applicable worlds | brand-beat, launch-keynote (primary; the verified one is the ending of sample-agent-30s); not for cinematic-story (narrative films end with final-two-dots-card, which relies on holding still, not on a slam) |
| Applicable forms | Group D: launch-reveal, kinetic-manifesto |
| Engine | both (the skeleton is canvas-kit; layout, timing and parameters can be copied as they are, and a HyperFrames-native film rewrites it in a sub-composition with HTML/CSS + GSAP following the parameter table) |
| Duration | A beat of stillness 0.5 s + slam to settled about 2.4 s + stillness >= 1 s + fade to black 0.5 s; about 4 s for the whole shot (when played on stage, the still frame must hold >= 3 s) |
| Energy | High (the highest point of the film, then quickly reined in) |
| Status | Verified |
| Reference implementation | `sample-agent-30s/index.html` -> `scEnd` (star dots, screen shake, title scaling, gradient subtitle text, gold dot drop and squash, `lighter` flare, fade to black), `sphere`, `darkBg`; the freeze at the end of `scLoop`; for sound see section 7 of `sample-agent-30s/PROMPT.md` |
| Borrowed from | video-shotcraft `shots/effects/slam-entrance-moves.md` (style B slam: the impact ring, screen shake and white flash must all start on the same frame; after the heavy hit, truly still for >= 45 frames), `shots/outro/logo-shrink-wordmark-lockup.md` (brake overshoot <= 10%, the tagline fades in as a whole line, not character by character) (Apache-2.0) |

## Composition

- Base: near black `#0B0B0D`, with one very faint white glow in the center (opacity 0.045), grain 0.35.
- Star dots: 320 square dots of 1-2px, scattered in an ellipse (vertically squashed to 0.62), each twinkling, the whole field expanding 6% per second (seed 42).
- Title: "Agent-DLC", 176px/900, white, letter-spacing −6, centered at (960, 430).
- Subtitle: one line at 50px; "Evaluation-driven" uses an orange-to-red horizontal gradient at weight 700, the rest in light gray; the left edge is computed so the whole line is centered, y = 570.
- Gold dot: lands at the lower right of the last character of the subtitle (the period position), radius 9.
- Tagline: "Humans set the bar and accept; AI executes", 32px, gray, y = 668.
- Focus: title -> gold dot -> subtitle. The center of the light flare coincides with the center of the title.

## Timeline

T is the moment of the heavy hit (it lands on a strong beat, 26.0 s in the original). The title is itself text on screen, so this narration line is set to `nosub`; the narration comes in 0.4 s after the hit (T = S(1) − 0.4), so the impact does not cover the first word.

| Moment | What happens |
|---|---|
| T − 0.5 | The previous shot freezes (the picture stops at the frame of T − 0.5), music and sound effects all stop for one beat (25.5 s in the original) |
| T | Hard cut to black; the title starts to slam from 1.55×, landing at 1× in 0.32 s with `eOB` (slightly past 1 and back); opacity reaches full in 0.05 s, blur 14 -> 0 finishes within 0.18 s; the peak of the heavy-hit sound effect is aligned with this frame (0-1 frame late) |
| T -> T + 0.35 | Horizontal screen shake: starts at 16px, 15 Hz, decaying linearly to 0; at the same time a `lighter` flare spreads from the title's center, decaying by (1 − p)² |
| T -> T + 0.6 | Star dots fade in |
| T + 0.4 -> T + 0.85 | Subtitle rises 20px, blur 14 -> 0 |
| T + 0.6 -> T + 1.5 | The gold dot drops from above the frame (`eIQ` acceleration), radius 24 -> 9, stretched 1.3× vertically |
| T + 1.5 | First touchdown: squash (1.45 horizontally, 0.64 vertically), recovering in 0.08 s; a light "tick" sound (suggested value, to be tested) |
| T + 1.5 -> T + 1.8 | Bounces up 22px and lands again, a second light squash (1.2 horizontally) |
| T + 2.0 -> T + 2.4 | The tagline fades in; the gold dot's glow eases from 0.9 to 0.4 (by T + 2.3) |
| T + 2.4 -> T + 3.5 | Everything is still (bass sustain) |
| T + 3.5 -> T + 4.0 | Fade to black |

## Parameters

| Parameter | Default | Feel when adjusting |
|---|---|---|
| Beat of stillness | 0.5 s (one beat at 120 BPM) | < 0.3 s you do not feel the "stop"; > 1 beat reads as stuck |
| Title start scale | 1.55 | < 1.3 has no weight of a slam; > 1.8 the text is out of frame on the first frame |
| Slam duration | 0.32 s, `eOB` | The original `eOB` has a bounce coefficient of 1.5 and the kit 1.4; the difference cannot be seen |
| Screen shake | 16px, 15 Hz, linear decay over 0.35 s | Shotcraft precedent: the amplitude must pass the threshold of the eye, > 20px reads as a glitch; horizontal only |
| Light flare | Radius 900, orange 0.9 -> red 0.35 -> transparent, 0.35 s | Dark stage only; on a light base `lighter` blows out to white |
| Gold dot drop | 0.9 s `eIQ`, radius 24 -> 9 | Use acceleration (`eIQ`) for the fall; at touchdown the squash keeps sx × sy ≈ 1 |
| Squash | First 0.45, second 0.2 | Squash only the ball, never the text (`craft-playbook.md` 7.4: squash and stretch only for flat shapes) |
| Tagline color | `#8B8B93` (original `#6B6B72`) | The original color on the near-black base has a contrast of about 3.7:1, below 4.5:1 |
| End stillness | 1.1 s (original) | Enough for a 30-second brand film; when played on stage and someone has to speak next, the still frame should hold >= 3 s and the fade to black moves later |

## Known pitfalls

1. **A full-screen impact uses up an allowance.** Screen shake + flare count as one full-frame impact (R4: at most 3 in a film, adjacent ones >= 16 beats apart); if you use this card, reduce white flashes and full-screen scaling elsewhere in the film accordingly.
2. If the fade to black is made by "drawing a black rectangle on top at the end" (the original does this), the opacity of the text in the frame log does not change and the `hold_after_s` check thinks the text is still there. The skeleton fades the whole content out with `K.alpha`, so the check agrees with the picture.
3. The beat of stillness must really be a "freeze": the previous shot is drawn at a fixed moment between T − 0.5 and T (`drawPrev(Math.min(t, T - 0.5))`); if only the music stops while the picture still moves, the pause does not read. Breathing and floating in the previous shot must stop too.
4. The title is weight 800 in the original, while the world tokens only load 400/500/700/900, so it falls to 900 (see pitfall 1 of big-block-title). A 900 at 176px is visibly blacker and tighter than 800; the letter-spacing can go from −6 to −4.
5. The glow color of `K.glowDot` is hard-coded warm orange (`rgba(255,200,120,0.55)`), which cannot produce the highlight of the original's 3D gold ball. The skeleton draws its own `ball` with `ctx.createRadialGradient`; if you only need a flat light dot, use `K.glowDot`.
6. Gradient text in the subtitle: the `color` of `K.text` can take a gradient object made with `ctx.createLinearGradient(…)` directly; the coordinates are canvas coordinates under the current transform, so build it from the actual left and right edges of those characters.
7. The period position of the gold dot is computed from the width of the whole subtitle line (total width + 28 left for the period) and must be recomputed whenever the text changes; while the font subset has not finished loading, the width measured by `K.measure` is wrong and the period lands in the middle of a word. `checks/measure.mjs` pre-draws once before measuring, and the real render must also wait for `document.fonts.ready`.
8. The flare uses `globalCompositeOperation = "lighter"`; always call `ctx.restore()` after drawing it. If you forget, the whole frame is drawn in additive mode and the text turns white.
9. After the heavy hit, the bass sustain must not carry new sound effects; the "tick" at the landing must be light, with a peak no more than 1/3 of the hit, or it steals the title's afterglow (suggested value, to be judged by ear).

## Shot contract example

sample-agent-30s has no narration timeline. The example below assumes the ending has one narration line, line 9, "Agent-DLC, the evaluation-driven agent development lifecycle.", listed in `subtitle.nosub` in `film.json`.

```json
{
  "id": "S09",
  "lines": [9],
  "owner": "motion-designer",
  "intent": "cta",
  "recipe": "slam-title-period",
  "fallback_recipes": ["final-two-dots-card"],
  "camera": {"move": "static"},
  "transition_out": "dip-to-dark",
  "energy": [5, 5],
  "must_show": [
    {"text": "Agent-DLC", "at_line": 9, "frac": 0, "within_s": 0.5, "min_px": 150},
    {"text": "Evaluation-driven", "at_line": 9, "frac": 0, "within_s": 1.0, "min_px": 48}
  ],
  "hold_after_s": 2.0,
  "max_focus": 1,
  "rubric": ["After the beat of stillness, does the heavy hit make people jump?", "When the gold dot lands as the period, can you recognize it as the dot of the whole film?"]
}
```

Sampling: T = S(9) − 0.4. The title is sampled at S(9) + 0.5 (T + 0.9, long settled) and the subtitle at S(9) + 1.0 (T + 1.4, already settled at 0.85 s); the hold checks are at S(9) + 2.5 and S(9) + 3.0, and the fade to black only starts at T + 3.5 = S(9) + 3.1. Apart from the title there is no text >= 64px, so `max_focus` is 1.

## Implementation skeleton

```js
// slam-title-period: L1 is the closing line (nosub), T is the moment of the heavy hit (on a strong beat)
const L1 = 9;
const T = S(L1) - 0.4;
const SL = {
  title: "Agent-DLC", sub: [["Evaluation-driven", 700, "grad"], [" agent development lifecycle", 500, "#E9E9EE"]],
  tagline: "Humans set the bar and accept; AI executes", dark: "#0B0B0D", hot: ["#FF9900", "#F0533A"],
  shake: 16, flashR: 900, hold: 1.1,
};
const STARS = (() => { const r = K.rng(42), a = []; for (let i = 0; i < 320; i++) a.push([r() * K.TAU, Math.pow(r(), 0.6) * 1150, 0.6 + r() * 1.8, r() * K.TAU, 0.3 + r() * 0.7]); return a; })();

// 3D gold ball (the original's sphere; the kit has no matching piece, so draw it with a ctx radial gradient)
function ball(x, y, r, sx = 1, sy = 1, glow = 1) {
  if (r <= 0.2) return;
  K.radial(x, y, r * 3.4, `rgba(255,153,0,${(0.32 * glow).toFixed(3)})`, 1);
  ctx.save(); ctx.translate(x, y); ctx.scale(sx, sy);
  const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
  g.addColorStop(0, "#FFE2A8"); g.addColorStop(0.35, "#FFAA1E"); g.addColorStop(1, "#E8641C");
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, K.TAU); ctx.fill(); ctx.restore();
}

SHOTS.push({
  id: "S09", s: T, e: T + 2.4 + SL.hold + 0.5, fi: 0.01, fo: 0.01,      // hard cut in; the content does its own fade to black
  draw: (t, a) => K.alpha(a, () => {
    const lt = t - T;
    K.fill(SL.dark);
    K.radial(960, 540, 1000, "rgba(255,255,255,0.045)", 1);
    const out = 1 - K.inv(2.4 + SL.hold, 2.4 + SL.hold + 0.5, lt);           // fade to black: the whole content fades out
    K.alpha(out, () => {
      const z = 1 + lt * 0.06, starA = K.ease.eOC(K.inv(0, 0.6, lt)) * 0.85;
      ctx.save(); ctx.fillStyle = "#FFFFFF";
      const ga = ctx.globalAlpha;                                            // already includes the shot opacity and the fade to black
      for (const [ang, rad, sz, ph, br] of STARS) {
        const x = 960 + Math.cos(ang) * rad * z, y = 540 + Math.sin(ang) * rad * z * 0.62;
        ctx.globalAlpha = ga * br * (0.55 + 0.45 * Math.sin(t * 2.2 + ph)) * starA;
        ctx.fillRect(x, y, sz, sz);
      }
      ctx.restore();
      const shake = SL.shake * Math.sin(lt * 95) * (1 - K.inv(0, 0.35, lt));
      K.cam({ dx: shake }, () => {
        const ts = K.lerp(1.55, 1, K.ease.eOB(K.inv(0, 0.32, lt)));
        K.cam({ s: ts, fx: 960, fy: 430 }, () => K.text(SL.title, 960, 430,
          { size: 176, weight: 900, color: "#FFFFFF", alpha: K.inv(0, 0.05, lt), spacing: -6, blur: (1 - K.inv(0, 0.18, lt)) * 14 }));
        // Subtitle: the whole line centered, "Evaluation-driven" in a gradient
        const sa = K.ease.eOQ(K.inv(0.4, 0.85, lt));
        const ws = SL.sub.map(([s, w]) => K.measure(s, 50, w)), total = ws[0] + ws[1] + 28;
        const sx = 960 - total / 2, sy = 570;
        const grad = ctx.createLinearGradient(sx, 0, sx + ws[0], 0);
        grad.addColorStop(0, SL.hot[0]); grad.addColorStop(1, SL.hot[1]);
        K.runs(SL.sub.map(([s, w, c]) => ({ s, weight: w, color: c === "grad" ? grad : c })), sx, sy + (1 - sa) * 20,
          { size: 50, weight: 500, alpha: sa, blur: (1 - sa) * 14 }, "left");
        // Gold dot: drops, squashes on touchdown, bounces once, and stops as the period
        const px = sx + total - 12, py = sy + 16, pr = 9;
        if (lt >= 0.6) {
          let y = py, r = pr, bx = 1, by = 1;
          if (lt < 1.5) { const p = K.inv(0.6, 1.5, lt); y = K.lerp(-80, py, K.ease.eIQ(p)); r = K.lerp(24, pr, p); by = 1 + 0.3 * p; bx = 1 - 0.15 * p; }
          else if (lt < 1.8) { const p = K.inv(1.5, 1.8, lt); y = py - 22 * 4 * p * (1 - p); }
          const d1 = Math.abs(lt - 1.5), d2 = Math.abs(lt - 1.8);
          if (d1 < 0.08) { const k = 0.45 * (1 - d1 / 0.08); bx = 1 + k; by = 1 - k * 0.8; }
          if (d2 < 0.06) { const k = 0.2 * (1 - d2 / 0.06); bx = 1 + k; by = 1 - k * 0.8; }
          ball(px, y + r * (1 - by), r, bx, by, lt < 1.5 ? 1 : K.lerp(0.9, 0.4, K.inv(1.5, 2.3, lt)));
        }
        K.text(SL.tagline, 960, 668, { size: 32, weight: 400, color: "#8B8B93", alpha: K.ease.eOC(K.inv(2.0, 2.4, lt)), spacing: 1 });
      });
    });
    // Light flare: lighter blend, 0.35 s decay (counts toward the film's limit of 3 full-screen impacts)
    const fl = Math.pow(1 - K.inv(0, 0.35, lt), 2);
    if (fl > 0) {
      ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha *= fl;
      const g = ctx.createRadialGradient(960, 430, 0, 960, 430, SL.flashR);
      g.addColorStop(0, "rgba(255,190,90,0.9)"); g.addColorStop(0.4, "rgba(240,83,58,0.35)"); g.addColorStop(1, "rgba(240,83,58,0)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, 1920, 1080); ctx.restore();
    }
    K.grain(0.035, t);
  }),
});

// The previous shot's "beat of stillness": pin the time inside its draw, for example
// draw: (t, a) => K.alpha(a, () => drawLoop(Math.min(t, T - 0.5)))
```
