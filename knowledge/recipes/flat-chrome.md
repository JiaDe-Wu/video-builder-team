---
title: "Recipe card · flat-chrome: Permanent furniture of the flat infographic"
date: 2026-11-01T01:59:21+08:00
lastmod: 2026-11-01T09:08:08+08:00
tags: [ai-dlc, reference]
status: draft
---

# flat-chrome: Permanent furniture of the flat infographic

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version |
| v0.2 | 2026-11-01 | Updated for form-first v1.0: property table gets the "Applicable forms" and "Engine" rows; version table added |

| Property | Value |
|---|---|
| Name | flat-chrome (permanent furniture of the flat infographic) |
| One-liner | A layer that stays for the whole film: a thin orange-red line at the top that grows with time, a "● 02 Cause 2 · …" breadcrumb at the top left, a topic tag at the top right, a light dot-grid background; the conclusion of each screen stands at the top left as a "red number + bold black title" |
| Applicable intents | I16 chapter (a breadcrumb change of section is a chapter change; main); I02 thesis (the numbered title is the conclusion of this screen) |
| Applicable worlds | flat-infographic (used in this one world only; the four `chrome` items in `kit/worlds/flat-infographic.json` are all true) |
| Applicable forms | Group B: concept-explainer, list-countdown, data-story, timeline-chronicle |
| Engine | both (the skeleton is canvas-kit; layout, timing and parameters can be copied as they are; a HyperFrames-native film rewrites it in the sub-composition with HTML/CSS + GSAP from the parameter table) |
| Duration | A permanent layer: from the first content screen to before the closing quote card; one numbered title per screen, appearing with the first line of that screen |
| Energy | Low |
| Status | To implement (the components are in kit.js but have not been used in a film) |
| Reference implementation | `video-dlc/kit/kit.js` → `ui.topProgress`, `ui.breadcrumb`, `ui.numberedTitle`, `ui.chip`, `dotGrid` |
| Borrowed from | video-shotcraft `shots/effects/brand-frame-snap.md` (a brand frame that stays for the whole film, one element doing both chapter navigation and status), `shots/typography/title-demote-to-label.md` (the title is first the lead, then demoted to a section label) (Apache-2.0) |

## Composition

From far to near:

1. Background: `C.bg` (light grey-blue `#E7EDEF`) + `K.dotGrid` (spacing 28, radius 1.4, `rgba(55,66,75,0.12)`).
2. The content of this screen (cards, charts …), drawn by their own recipe cards.
3. The permanent layer (drawn above the content, does not move with it):
   - Top progress bar: y = 0, height 6, `C.accent`, width = screen width × progress through the film (in a 120-second film it is exactly 1/4 wide at 30 seconds).
   - Top-left breadcrumb: capsule left edge x = 120, center y = 84; content "number + two spaces + section name", for example "02  Cause 2 · Nobody follows up after training". Drawn at 1.5× scale (see known pitfall 1), actual text height 33px.
   - Top-right topic tag: right edge aligned to x = 1800, center y = 84, 32px, dark text on a light background, unchanged for the whole film, for example "Battle Topic · Training in practice".
4. Numbered title: left edge x = 120, y = 200; "02" in orange-red + "Nobody follows up" in dark, both weight 900, font size 60.
5. Subtitles: the world's own card-style subtitles (`subtitle.card`), y = 990.

The focus is always on the content of this screen; the permanent layer is only a coordinate system, it does not move and does not compete for attention.

## Timeline

To implement; the values below are suggestions. S(n) means line n of this section (one breadcrumb section).

| Time | What happens |
|---|---|
| Start of the shot with the first content screen | The permanent layer fades in as a whole over 0.4 seconds; the title card before it does not show the permanent layer |
| Each section's S(1) − 0.2 | The old breadcrumb fades out over 0.2 seconds, the new breadcrumb fades in over 0.3 seconds and slides 12px in from the left |
| Each screen's S(1) | The numbered title enters: 0.45 seconds, rising 24px from below + fade in (world easing `eOB`, with a little rebound) |
| End of the last line of the screen + 0.3 | The numbered title leaves with the content of the screen (the whole screen shifts, or a white field); the permanent layer stays |
| 0.4 seconds before the closing quote card | The permanent layer fades out and the quote card appears clean (suggested, to be measured) |

## Parameters

| Parameter | Default | How it feels when adjusted |
|---|---|---|
| Progress bar height | 6px | <4px is invisible in a small playback window; >10px reads as a loading bar |
| Progress bar denominator | film duration `DUR` | If the opening and ending are not counted as progress, pass `(t − opening end)` and `(ending start − opening end)` |
| Breadcrumb scale | 1.5× (22px → 33px) | kit hard-codes 22px, see known pitfall 1 |
| Breadcrumb section change | fade out 0.2 + fade in 0.3 seconds, slide in 12px | A hard cut makes people think frames were dropped |
| Numbered title font size | 60px | At >=64px the number and the title count as two large texts for `max_focus`, see known pitfall 4 |
| Topic tag size and color | 32px, text color `C.ink2` | `C.sub` has a contrast of only about 2.7:1 on a light background, see known pitfall 6 |
| Dot grid | spacing 28, radius 1.4 | Spacing <20 reads as a halftone texture and makes the picture dirty |

## Known pitfalls

1. **`K.ui.breadcrumb` hard-codes a font size of 22px**, below the 32px minimum for auxiliary text in `craft-playbook.md` section 2 (Q11); with `text_min_px` set to 32 in `film.json` it would be rejected. The kit has no font-size parameter, so the skeleton enlarges the whole breadcrumb 1.5× with `K.scaled(x, y, 1.5, …)` (the frame log records the text height after the transform, 33px). The long-term fix is to add a `size` parameter to `ui.breadcrumb`; file a component request.
2. The breadcrumb capsule's background is hard-coded `rgba(255,255,255,0.85)` and the dot is hard-coded `accent`. This is fine on a light background; for a dark flat-style version you must assemble it yourself with `K.rr` + `K.text`.
3. `K.ui.topProgress` has no `alpha` parameter and does not write the frame log (the checks cannot see it). It draws with the current `globalAlpha`, so to fade it in and out wrap it in `K.alpha`. It is drawn at y = 0; do not put it inside `K.cam`, or the progress bar scales with the camera push.
4. `K.ui.numberedTitle` draws two pieces of text (number, title). At font size >=64px `max_focus` counts them as two large texts; `type.title` in the flat-infographic tokens is 64, and using it directly leaves 0 focus slots for the content of the screen. The default is 60px.
5. `K.ui.chip` has only two alignments, `left` and `center`; the top-right tag needs right alignment, so work out the width with `K.measure` first and subtract: `x = 1800 − (text width + padX × 2)`.
6. The secondary text color `#87929E` (`sub` in the flat-infographic tokens) has a contrast of about 2.7:1 on a `#E7EDEF` background, below the 4.5:1 that `craft-playbook.md` requires. Use `C.ink2` (about 6.4:1) for small text that must be read.
7. **Forbidden words**: an example breadcrumb text, "No 'application' closed loop", contains the jargon phrase "closed loop", which is in the default `forbid` word list of `film.json` and is rejected by the `forbidden` check (the Mandarin original used 闭环). Rewrite the section name yourself.
8. In flat-infographic `motion.ease_in` is `eOB` (with overshoot), and the return value of `K.fx.enter` briefly exceeds 1. As an opacity that is fine; multiplied by a width (progress, underline) it overshoots and shrinks back, so for widths always use `K.ease.eOC`.
9. The permanent layer must be drawn after all the content. In `SHOTS` it must be the last item of the array; alternatively keep it out of `SHOTS` and call `drawChrome(t)` directly after `K.run` in `draw(t)`, so that it is not affected by shot windows. In a whole-screen sliding transition only the content layer slides and the permanent layer stays.
10. `K.dotGrid` draws about 2,700 dots per frame, a cost that can be accepted; but inside `K.cam` it scales with the camera, and an enlarged dot grid is very noticeable in a push, so keep it outside the camera.

## Shot contract example

```json
{
  "id": "S04",
  "lines": [5, 6],
  "owner": "motion-designer",
  "intent": "thesis",
  "recipe": "flat-chrome",
  "fallback_recipes": ["big-block-title"],
  "camera": {"move": "static"},
  "transition_out": "push-slide",
  "energy": [2, 2],
  "must_show": [
    {"text": "Nobody follows up", "at_line": 5, "frac": 0, "within_s": 0.6, "min_px": 56},
    {"text": "Cause 2", "at_line": 5, "frac": 0.5, "within_s": 0.3, "min_px": 32}
  ],
  "hold_after_s": 1.0,
  "max_focus": 2,
  "rubric": ["Without reading the subtitles, only looking at the top left, can you tell which part is being told now"]
}
```

Sampling: the numbered title at the start of line 5 + 0.6 seconds (the 0.45-second entrance has settled); the breadcrumb at the midpoint of line 5 + 0.3 seconds (the section change starts at S(1) − 0.2 and finishes within 0.3 seconds). The whole breadcrumb string is "02  Cause 2 · Nobody follows up after training"; `must_show` matches by substring, so writing "Cause 2" is enough. `film.json` must also have `"text_min_px": 32`.

## Implementation skeleton

```js
// flat-chrome: the permanent layer + the numbered title of one screen. For each section in SECTIONS write the id of its first line; L1 and L2 are the two lines of this screen
const L1 = 5, L2 = 6;
const CHROME = {
  topic: "Battle Topic · Training in practice",
  sections: [{ line: 1, num: "01", label: "Cause 1 · Training and results are unlinked" },
             { line: L1, num: "02", label: "Cause 2 · Nobody follows up after training" }],
  from: 0, to: DUR,                    // time span in which the permanent layer shows (change here if the opening and ending should not show it)
  crumbX: 120, crumbY: 84, crumbScale: 1.5, tagRight: 1800, tagSize: 32,
};

function drawChrome(t) {
  const on = K.ease.eOC(K.inv(CHROME.from, CHROME.from + 0.4, t)) * (1 - K.ease.eIQ(K.inv(CHROME.to - 0.4, CHROME.to, t)));
  if (on <= 0.002) return;
  K.alpha(on, () => {
    K.ui.topProgress(t - CHROME.from, CHROME.to - CHROME.from, { h: 6, color: C.accent });
    // Breadcrumb: the current section, cross-fading at a section change
    const secs = CHROME.sections, k = secs.reduce((m, s, i) => (t >= S(s.line) - 0.2 ? i : m), 0);
    secs.forEach((sec, i) => {
      if (i !== k && i !== k - 1) return;
      const t0 = S(sec.line) - 0.2;
      const nxt = secs[i + 1] ? S(secs[i + 1].line) - 0.2 : Infinity;
      const al = i === 0 && t < t0 ? 1 : K.ease.eOC(K.inv(t0, t0 + 0.3, t)) * (1 - K.inv(nxt, nxt + 0.2, t));
      if (al <= 0.002) return;
      const dx = (1 - K.ease.eOC(K.inv(t0, t0 + 0.3, t))) * -12;
      K.scaled(CHROME.crumbX, CHROME.crumbY, CHROME.crumbScale, () =>
        K.ui.breadcrumb(CHROME.crumbX + dx, CHROME.crumbY, sec.num, sec.label, { alpha: al }));
    });
    // Top-right topic tag: right-aligned
    const tw = K.measure(CHROME.topic, CHROME.tagSize, 700) + 26 * 2;
    K.ui.chip(CHROME.tagRight - tw, CHROME.crumbY, CHROME.topic,
      { size: CHROME.tagSize, weight: 700, fill: "rgba(255,255,255,0.7)", color: C.ink2 });
  });
}

// One screen: numbered title + a placeholder content card (replace the content with the real recipe card of this screen)
SHOTS.push({
  id: "S04", s: S(L1) - 0.3, e: E(L2) + 0.6, fi: 0.3, fo: 0.3,
  draw: (t, a) => K.alpha(a, () => {
    K.fill(C.bg);
    K.dotGrid(28, 1.4, C.line);
    const en = K.fx.enter(t, S(L1), 0.45);
    K.alpha(Math.min(1, en), () => K.ui.numberedTitle(120, 200 + (1 - en) * 24, "02", "Nobody follows up", { size: 60 }));
    const pc = K.pop(t, S(L1) + 0.5, 0.45);
    K.scaled(960, 560, pc.s, () => K.ui.card(420, 380, 1080, 360, { alpha: pc.a }));
  }),
});

// Put the permanent layer last in SHOTS (or call drawChrome(t) directly after K.run in draw(t))
SHOTS.push({ id: "chrome", s: -1, e: DUR + 1, fi: 0.01, fo: 0.01, draw: (t) => drawChrome(t) });
```

The `id: "chrome"` item is not written into `spec/shots.json`; it has no narration lines, so the checks do not look for it.
