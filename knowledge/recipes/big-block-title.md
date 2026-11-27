---
title: "Recipe card · big-block-title: numbered big-word block"
date: 2026-11-01T02:01:04+08:00
lastmod: 2026-11-01T09:08:08+08:00
tags: [ai-dlc, reference]
status: draft
---

# big-block-title: numbered big-word block

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Updated for form-first v1.0: property table gets the "Applicable forms" and "Engine" rows; version table added |

| Property | Value |
|---|---|
| Name | big-block-title (numbered big-word block) |
| One-liner | A block on half the screen: a small orange number + an oversized 220px headline word + a thin-weight second line + two lines of explanation, "floating" up from faint to solid; the other half of the screen holds the UI card of this section |
| Applicable intents | I02 thesis (the name of each section is the argument, main); I16 chapter (numbers 01–06 are the chapters) |
| Applicable worlds | brand-beat, launch-keynote (main use; the verified one is the warm-white version of sample-agent-30s); flat-infographic not used (a flat style uses the numbered title of flat-chrome) |
| Applicable forms | Group D: launch-reveal, kinetic-manifesto; list-countdown can borrow it as a chapter card |
| Engine | both (the skeleton is canvas-kit; layout, timing and parameters can be copied as they are; a HyperFrames-native film rewrites it in the sub-composition with HTML/CSS + GSAP from the parameter table) |
| Duration | One section is 3 seconds (6 beats at 120 BPM) to 6 seconds; the block starts entering 0.22 seconds before the cut point and settles within 0.5 seconds |
| Energy | Medium to high (relies on the contrast of size and weight, not on motion) |
| Status | Verified |
| Reference implementation | `sample-agent-30s/index.html` → `bigBlock` (half-screen block), `topHead` (centered version: pill + title), `pill`; used in `scDefine`, `scBuild`, `scFeedback` |
| Borrowed from | video-shotcraft `shots/typography/blur-slide.md` (offset + blur + opacity on the same ease-out curve; blur no more than about 12% of the font size; headline and subtitle overlap with a stagger) (Apache-2.0) |

## Composition

- Far: warm-white background + three slowly drifting soft lights (`lightBg` of sample-agent-30s), film grain 0.5.
- The block (left version x = 170 left-aligned, right version x = 1750 right-aligned), from top to bottom:
  - Number "01": 32px/700, `C.accent`, letter spacing 4, y = 318.
  - Big word "Define": 220px/900, `C.ink`, letter spacing −6, y = 468.
  - Thin line "Set the standard": 76px/400 (300 in the original), `C.sub`, letter spacing −1, y = 640.
  - Explanation, two lines: 34px/500, `C.ink`, opacity 0.82, y = 734 and 784.
- The other half of the screen: the UI card of this section (for example a 640×620 "Golden test set" card), with text inside the card no larger than 40px so it does not compete with the big word.
- Centered version (`topHead`): a pill at the top, "03 · EVALUATE" (y = 150), + one 58px title line (y = 238), and the whole area below goes to a chart. Use it when the picture of this section is itself the lead.
- Bottom corner (optional): brand name and page number "01 / 06", see known pitfall 3.

## Timeline

T0 is the cut point of this shot (it falls on a beat). When there is narration, set T0 = S(1) − 0.2, so that the big word is readable 0.2 seconds before it is spoken.

| Time | What happens |
|---|---|
| T0 − 0.22 | The number and the big word start entering: 0.52 seconds `eOQ`, blur 26→0px, moving up 40→0 |
| T0 − 0.05 | The thin line starts entering: 0.5 seconds `eOQ`, sliding in sideways 60px from the outer side of the block |
| T0 + 0.22 + i × 0.1 | Explanation line i enters: 0.4 seconds `eOC`, rising 16px, opacity to 0.82 |
| From T0 + 0.3 | The UI card on the other half starts its own action (ticking, filling, …); the block no longer moves |
| End of shot | The block does not leave on its own; it goes with the transition (in the original each cut is 0.3 seconds, each of a different kind) |

## Parameters

| Parameter | Default | How it feels when adjusted |
|---|---|---|
| Big word | 220px, 900, letter spacing −6 | English: use one short word; measure it with `K.measure(s, 220, 900, "sans", -6)` and reduce the size until it fits the half screen (the card was set for a word taking 45% of the half-screen width); with a longer word or several words do not use this card. Mandarin text only: two characters take exactly 45% of the half-screen width; three characters drop to 180px; with four or more characters do not use this card |
| Entrance | 0.52 seconds `eOQ`, blur 26px, offset 40px | Blur 26 / font size 220 ≈ 11.8%, already at the limit named by shotcraft (about 12%); more and the middle frames smear into a color block |
| Thin line | 76px, weight at least two steps lighter than the big word | The weight contrast is the whole texture of this card; the same weight reads as a subtitle |
| Number | 32px, letter spacing 4 (28px in the original) | Q11 auxiliary text >=32px |
| Explanation lines | 34px, opacity 0.82, stagger 0.1 seconds | More than two lines is no longer a title; move the content into the UI card |
| Left / right version | Odd sections left, even sections right | The original chooses by "which side the content is on": card on the right means block on the left |
| Centered-version title | 58px/700, blur 20→0 | The centered version makes room for a chart; keep the title under 64px |

## Known pitfalls

1. **Font weights 800 and 300 do not exist in the worlds.** sample-agent-30s loads 300/600/800 itself (`sample-agent-30s/assets/fonts/noto-sans-sc-300.woff2` and so on), while `weights.sans` in `kit/worlds/brand-beat.json` and `launch-keynote.json` has only 400/500/700/900, and `starter/tools/fetch_fonts.py` generates subsets only for those weights. Copying 800 from the original makes the browser pick the nearest match, 900, and 300 falls to 400, so the thin line is no longer thin. To get the weight contrast of the original, ask the Art Director to add 300 to the world tokens; otherwise design with 900 / 400.
2. The block starts entering 0.22 seconds before the cut point, which means it is already being drawn during the previous shot's transition. When putting it in `K.run`, the shot's `s` must be <= T0 − 0.22, and `fi` small (0.01–0.1); otherwise the shot's fade-in and the block's own fade-in stack twice, and the entrance becomes slow and gray.
3. The brand name, page number and pill labels in the corners of the original are all 20px, far below 32px (Q11). Text that is meant to be read goes up to 32px; purely decorative text uses `K.text(…, { role: "texture" })`, which the text-height check ignores, but do not expect viewers to read it.
4. The big word (220px) and the thin line (76px) are both >=64px, so `max_focus` counts two places. If the UI card on the other half also holds a number >=64px, that is three places; the contract's `max_focus` has to be large enough, or drop the numbers in the card to 60px.
5. Negative letter spacing (−6) uses `ctx.letterSpacing`; without `spacing` passed, `K.measure` returns a width that does not include the spacing. When the right-aligned version uses the text width to position something else, pass the spacing: `K.measure(s, 220, 900, "sans", -6)`.
6. The blur entrance turns on `ctx.filter = blur(…)` every frame, which is expensive for a 220px word. Blur only during the 0.5 seconds of the entrance; after settling `blur` must return to 0 (`K.text` does not turn the filter on when blur <= 0.4).
7. A title like this splits into three layers of information, "number + big word + thin line", so the narration must not go on explaining this section at length; otherwise viewers cannot take in the speech while reading the big word. The original film had no narration, only subtitles.

## Shot contract example

sample-agent-30s has no narration timeline (it is arranged by beats). The example below assumes this section has one narration line, line 3, "Define: turn business goals into five-dimension criteria and a golden test set".

```json
{
  "id": "S03",
  "lines": [3],
  "owner": "motion-designer",
  "intent": "thesis",
  "recipe": "big-block-title",
  "fallback_recipes": ["fx-05-scramble"],
  "camera": {"move": "static"},
  "transition_out": "cross-dissolve",
  "energy": [3, 4],
  "must_show": [
    {"text": "Define", "at_line": 3, "frac": 0, "within_s": 0.5, "min_px": 180},
    {"text": "Set the standard", "at_line": 3, "frac": 0, "within_s": 0.6, "min_px": 64}
  ],
  "hold_after_s": 1.0,
  "max_focus": 2,
  "rubric": ["Between the half-screen big word and the card on the other half, which does the eye land on first", "Is the weight contrast still there (has the thin line become bold)"]
}
```

Sampling: T0 = S(3) − 0.2; the big word settles at S(3) + 0.1 and is sampled at S(3) + 0.5; the thin line settles at S(3) + 0.25 and is sampled at S(3) + 0.6. Both are >=64px, so `max_focus` is 2.

## Implementation skeleton

```js
// big-block-title: one section = a half-screen block + a UI card on the other half. L1 is the narration line of this section (with no narration, write T0 as a beat time)
const L1 = 3;
const BB = {
  num: "01", cn: "Define", en: "Set the standard", lines: ["Turn business goals into", "five-dimension criteria and a golden test set"], side: "left",
  cnSize: 220, cnWeight: 900, enSize: 76, enWeight: 400, numSize: 32, lineSize: 34,
};
const T0 = S(L1) - 0.2;

// half-screen block: lt is the time relative to the cut point T0, and may be negative (entering already during the transition)
function bigBlock(o, lt) {
  const left = o.side === "left", x = left ? 170 : 1750, al = left ? "left" : "right";
  const a1 = K.ease.eOQ(K.inv(-0.22, 0.3, lt));
  K.text(o.num, x, 318, { size: o.numSize, weight: 700, color: C.accent, align: al, alpha: a1, spacing: 4 });
  K.text(o.cn, x, 468 + (1 - a1) * 40, { size: o.cnSize, weight: o.cnWeight, color: C.ink, align: al, alpha: a1, blur: (1 - a1) * 26, spacing: -6 });
  const a2 = K.ease.eOQ(K.inv(-0.05, 0.45, lt));
  K.text(o.en, x + (left ? -1 : 1) * (1 - a2) * 60, 640, { size: o.enSize, weight: o.enWeight, color: C.sub, align: al, alpha: a2, spacing: -1 });
  o.lines.forEach((s, i) => {
    const a3 = K.ease.eOC(K.inv(0.22 + i * 0.1, 0.62 + i * 0.1, lt));
    K.text(s, x, 734 + i * 50 + (1 - a3) * 16, { size: o.lineSize, weight: 500, color: C.ink, align: al, alpha: a3 * 0.82 });
  });
}

// centered version: pill + title (the main area of the picture is left to a chart)
function topHead(label, head, lt) {
  const a = K.ease.eOQ(K.inv(-0.22, 0.28, lt));
  K.ui.chip(960, 150, label, { size: 32, weight: 700, fill: "rgba(255,255,255,0.7)", color: C.ink2, align: "center", alpha: a });
  K.text(head, 960, 238 + (1 - a) * 24, { size: 58, weight: 700, color: C.ink, alpha: a, blur: (1 - a) * 20, spacing: -1 });
}

// warm-white background + three slowly drifting soft lights (lightBg of sample-agent-30s, grain with K.grain)
function warmBg(t) {
  K.fill(C.bg);
  K.radial(260 + 90 * Math.sin(t * 0.21), 220 + 40 * Math.cos(t * 0.17), 900, "rgba(246,210,184,0.85)", 1);
  K.radial(1700 + 60 * Math.cos(t * 0.19), 300 + 70 * Math.sin(t * 0.23 + 1), 860, "rgba(212,229,201,0.85)", 1);
  K.radial(1080 + 120 * Math.sin(t * 0.15 + 2), 1080 + 30 * Math.cos(t * 0.2), 950, "rgba(212,218,243,0.85)", 1);
  K.grain(0.05, t);
}

SHOTS.push({
  id: "S03", s: T0 - 0.25, e: E(L1) + 0.8, fi: 0.05, fo: 0.3,
  draw: (t, a) => K.alpha(a, () => {
    warmBg(t);
    // the other half of the screen: the UI card (placeholder; replace with this section's real card)
    const ca = K.ease.eOQ(K.inv(T0 - 0.25, T0 + 0.3, t)), fy = 6 * Math.sin(t * 1.4);
    K.ui.card(1010, 230 + fy, 640, 620, { r: 30, shadow: 1, alpha: ca, stroke: C.line });
    K.text("Golden test set", 1102, 294 + fy, { size: 34, weight: 700, color: C.ink, align: "left", alpha: ca });
    bigBlock(BB, t - T0);
    // centered-version usage: topHead("03 · EVALUATE", "Scored on three levels: session, trajectory, step", t - T0);
  }),
});
```

Dark-stage (launch-keynote) variant: replace `warmBg` with `K.vgrad([C.bg0, C.bg, C.bg2])` plus a top light `K.radial(960, -200, 1300, "rgba(200,204,214,0.10)", 1)`; use `C.accent2` (champagne gold) for the number; the big word `C.ink` is already light on a dark stage.
