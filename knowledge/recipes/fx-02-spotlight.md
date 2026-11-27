---
title: "Recipe card · fx-02-spotlight: Spotlight"
date: 2026-11-01T01:58:12+08:00
lastmod: 2026-11-01T09:08:08+08:00
tags: [ai-dlc, reference]
status: draft
---

# fx-02-spotlight: Spotlight

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Updated for form-first v1.0: property table gets the "Applicable forms" and "Engine" rows; version table added |

| Property | Value |
|---|---|
| Name | fx-02-spotlight (spotlight) |
| One-liner | The whole screen is dimmed; a pool of light wanders through a few points, pausing at each, and finally locks onto the lead card, which floats up |
| Applicable intents | I01 hook (introduce the lead at the opening, main), I03 entrance (character), I09 roles (name one out of a group of roles) |
| Applicable worlds | launch-keynote (main use); usable in the dark passages of cinematic-story and brand-beat; usable in realistic-drama (laid over a blurred background photo); use flat-infographic with care (dimming a light background reads as "a dimmed page", not as a stage); whiteboard-doodle not used |
| Applicable forms | launch-reveal (group D), ui-walkthrough (group C), talking-head-plus (group A) |
| Engine | both (the skeleton is canvas-kit; layout, timing and parameters can be copied as they are; a HyperFrames-native film rewrites it in the sub-composition with HTML/CSS + GSAP from the parameter table) |
| Duration | The wander takes 0.6 seconds per stop × 2–3 stops; hold >=1.5 seconds after locking; 3.5–5 seconds for the whole shot |
| Energy | Medium |
| Status | Sample-verified |
| Reference implementation | `sample-gallery/index.html` → `demos` segment 2 (comment `// 02 spotlight`, the card uses `darkCard` from the same file); `video-dlc/kit/kit.js` → `K.fx.spotlight`, `K.fx.lift` |
| Borrowed from | video-shotcraft `shots/opening/spotlight-hero-card.md` (intermediate stops make the "random sweep" believable, a +6% pulse of the light pool at lock, and the lead card should get a card-shaped light, not a round pool), `shots/effects/spotlight-sweep-moves.md` (the edge of the reveal mask is slightly soft), `aesthetic-rules.md` Q5 (the opening gives only one lead) (Apache-2.0) |

## Composition

- Far: the world background (LK graphite gradient + top light + vignette).
- Middle: a group of cards of equal size, 2 rows × 3 columns by default, each 360×200, top-left corner at x = 380 + column × 400, y = 330 + row × 250 (sample film coordinates). Each card holds only a 40px title and one body bar.
- Near: a full-screen dimming layer, transparent at the center of the light. The light center first stops on blank space and on other cards (the "picking" process), and finally stops at the center of the lead card.
- After locking: the lead card floats up (`K.fx.lift`) and is redrawn once above the dimming layer, so the whole card is lit (see known pitfall 3).
- Focus: the light center while it wanders; the lead card after it locks.

## Timeline

| Time | What happens |
|---|---|
| S(1) − 0.3 | The shot fades in |
| S(1) + 0.1 | The card grid enters (`K.fx.enter`) |
| From S(1) + 0.2, over 0.4 seconds | The dimming goes from 0 up to `dark` |
| Lock time − 0.6 × (number of points − 1) | The light starts (`t0`, worked backwards from the lock time) |
| S(1) + D(1) × 0.6 (the narration says the name of the lead) | The light reaches the lead card and locks; the light pool pulses +6% within 0.3 seconds |
| Lock + 0.1 | The lead card floats up over 0.45 seconds; at the same time it is brightened above the dimming layer within 0.3 seconds |
| >=1.5 seconds after locking | Hold still; only then may the shot cut |

## Parameters

| Parameter | Default | How it feels when adjusted |
|---|---|---|
| `pts` (the points the light goes through, including the end point) | 4 points: `[560,430]`, `[1360,430]`, `[760,680]`, the center of the lead card | Put the start on blank space and let the intermediate stops fall on other cards; more than 4 points looks like wandering aimlessly |
| `step` (seconds per stop) | 0.6 | <0.4 reads as aimless wandering; >0.9 drags |
| `r` (light pool radius) | 250 | Raise to 320 when the lead card is wider than 400; the light pool only does the "finding", the "lighting up" is left to the re-light |
| `dark` (dimming amount) | LK 0.78; CS 0.7; BB dark passages 0.5 (suggested, to be measured) | <0.4 does not read as a stage; >0.85 the background cards vanish completely, losing the context of "picking from a group" |
| `color` | `"rgba(10,12,16,1)"` | Must be an `rgba(…)` string (known pitfall 1) |
| Lock pulse | r × 1.06, 0.3 seconds | Borrowed from shotcraft spotlight-hero-card; fine to leave out, but the moment of locking then feels soft |
| Lift (`K.fx.lift`) | default dy −14px, 3.5% enlargement, shadow 0.6→1.5 | Starts together with the re-light |

## Known pitfalls

1. **`color` must be an `rgba(r,g,b,a)` string.** The kit uses the regular expression `/,\s*[\d.]+\)$/` to replace the trailing opacity with 0 and with `dark` to make the two color stops; with a hexadecimal value such as `#0A0C10` the regular expression does not match (checked in the sample film page: `"#0A0C10".replace(…)` returns the string unchanged), both color stops are the same opaque color, the whole screen is painted solid, and nothing can be seen.
2. **It pauses at every stop.** Each segment gets its own `eIOC`, and the light's speed goes to zero at each point, which reads as "go – stop – go". That is exactly the feel of "picking"; for a continuous glide compute the light center yourself (for example with `K.fx.cursorPath` or `K.lerp`) and pass only one point `[[x, y]]` per frame: when there is only one point the kit returns that point directly and `locked` is always true.
3. **A round light pool does not light a long card fully.** The gradient starts to darken from `r × 0.35`. With r = 250 it is already dark beyond 87px from the light center; the four corners of a 360×200 card are about 206px from the center, so they are dimmed by about 37% (0.78 × (206 − 87.5) ÷ 250). The shotcraft precedent says the same: a round light pool over a card is "dark at both ends, blown out in the middle". What to do: after locking, redraw the lead card above the dimming layer (`relight` in the skeleton), rather than raising r to 600.
4. **The dimming layer covers the whole screen and the frame log does not know.** Titles and headers in the same shot are dimmed too, but the opacity recorded by `K.text` is still 1, so `must_show` still passes while the people cannot see clearly. Put the text that must be read inside the light, or draw it after the dimming layer. Subtitles are drawn after `K.run` (the `draw` in the starter has this order) and are not affected.
5. **The `lockAt` parameter in the kit comment does not exist.** Lock time = `t0 + step × (number of points − 1)`. To have the light lock when the narration says the lead, work `t0` backwards from that word (this is how the skeleton computes it). The `locked` in the return value can be used to trigger the re-light and the lift.
6. Use it only once per film, and give only one lead (Q5). A second spotlight in the same film and the viewer knows it is a formula.

## Shot contract example

```json
{
  "id": "S01",
  "lines": [1, 2],
  "owner": "motion-designer",
  "intent": "hook",
  "recipe": "fx-02-spotlight",
  "fallback_recipes": ["fx-15-lift"],
  "camera": {"move": "static"},
  "transition_out": "hard-cut",
  "energy": [2, 3],
  "must_show": [
    {"text": "Observe", "at_line": 1, "frac": 0.6, "within_s": 0.6, "min_px": 40}
  ],
  "hold_after_s": 1.5,
  "max_focus": 1,
  "rubric": ["At the moment the light stops, is only one card lit", "Does the wander look like aimless wandering", "Are the four corners of the lead card dimmed"]
}
```

The sample moment is 60% into line 1 (the lock) plus 0.6 seconds, when the lead card has been re-lit and has floated up.

## Implementation skeleton

```js
// fx-02 spotlight: 2×3 cards, the 5th (Observe) is the lead. Change L1 and L2 to the line ids of this shot's narration
const L1 = 1, L2 = 2;
const SP = { names: ["Needs", "Design", "Evals", "Release", "Observe", "Feedback"], pick: 4, w: 360, h: 200, step: 0.6, r: 250, dark: 0.78 };
const spXY = k => [380 + (k % 3) * 400, 330 + Math.floor(k / 3) * 250];

function spCard(k, al, lift) {
  const [x, y] = spXY(k), L = lift || { dy: 0, s: 1, shadow: 0.6 };
  K.scaled(x + SP.w / 2, y + SP.h / 2, L.s, () => {
    K.ui.card(x, y + L.dy, SP.w, SP.h, { alpha: al, shadow: L.shadow });
    K.text(SP.names[k], x + 36, y + L.dy + 66, { size: 40, weight: 900, color: C.ink, align: "left", alpha: al });
    K.rr(x + 36, y + L.dy + SP.h - 64, SP.w * 0.6, 12, 6, C.line, { alpha: al });
  });
}

SHOTS.push({
  id: "S01", s: S(L1) - 0.3, e: E(L2) + 1.0, fi: 0.4, fo: 0.35,
  draw: (t, a) => K.alpha(a, () => {
    K.vgrad([K.col("bg0", C.bg), C.bg, K.col("bg2", C.bg)]);
    K.radial(960, -200, 1300, "rgba(200,204,214,0.10)", 1);
    const lockT = S(L1) + D(L1) * 0.6;                          // the narration says "Observe"
    const [px, py] = spXY(SP.pick);
    const pts = [[560, 430], [1360, 430], [760, 680], [px + SP.w / 2, py + SP.h / 2]];
    const t0 = lockT - SP.step * (pts.length - 1);              // work the start time backwards from the lock time
    const lift = K.fx.lift(t, lockT + 0.1);
    const en = Math.min(1, K.fx.enter(t, S(L1) + 0.1));
    SP.names.forEach((_, k) => spCard(k, en, k === SP.pick ? lift : null));
    const pulse = 1 + 0.06 * Math.sin(Math.PI * K.inv(lockT, lockT + 0.3, t));
    const dk = SP.dark * Math.min(1, K.fx.enter(t, S(L1) + 0.2, 0.4));
    const L = K.fx.spotlight(t, pts, { t0, step: SP.step, r: SP.r * pulse, dark: dk, color: "rgba(10,12,16,1)" });
    // A round light pool does not light a long card fully: after locking, draw the lead card above the dimming layer
    const relight = K.ease.eOC(K.inv(lockT, lockT + 0.3, t));
    if (L.locked && relight > 0) spCard(SP.pick, relight, lift);
  }),
});
```
