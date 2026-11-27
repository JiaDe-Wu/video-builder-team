---
title: "Versions module: hook wording x aspect ratio, how to decide, what each aspect ratio changes, what it costs"
date: 2026-11-02T01:10:00+08:00
lastmod: 2026-11-02T01:10:00+08:00
tags: [ai-dlc, reference]
status: draft
---

# Versions module: hook wording x aspect ratio

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-02 | First version: how to decide versions (hook x aspect ratio, at most 4 versions), how HyperFrames 0.8.133 produces other aspect ratios (change the composition size + switch the layout with `data-aspect`, no cropping), what each aspect ratio changes, cost; tested on a copy of `sample-hf-kit-demo`, producing two versions: hook B at 16:9 and the original wording at 9:16 |

The versions module hangs on step 7 (4.3 multi-version export); at G0 a person decides whether to attach it and which versions to produce. One version = one wording of the text (the `alt` in `tools/content.json`) x one aspect ratio. Timing, markers and sound are the same in all versions.

## 1. How to decide versions

| What is wanted | `tools/versions.json` | What must be done first by whom |
|---|---|---|
| Both hook versions A/B (a placement test; two occasions each using one version) | `{"id": "hookB-16x9", "variant": "B", "aspect": "16:9"}` | The Screenwriter writes the second wording of the hook into `alt.B` of those text items in 1.6; the Director picks the version to be the delivery version before 2.1, and the other goes through the versions module |
| Another run for phones and feeds | `{"id": "a-9x16", "variant": null, "aspect": "9:16"}` | Decided at G0; in 2.5 the Director writes in the shot list, for every shot, "how to lay it out in vertical"; in 3.2 the Motion Designer builds two layouts by `[data-aspect]` |
| Square (some feeds, side screens in a venue) | `{"id": "a-1x1", "variant": null, "aspect": "1:1"}` | Same as vertical |
| Two versions of the call to action | `variant: "B"`, written under the same version name as hook B | The Screenwriter also writes the second wording of the call to action into `alt.B` |

- The delivery version (original wording, 16:9) need not be listed; the delivery in 4.3 is that one.
- At most 4 versions (example: hook B x 16:9, original wording x 9:16, hook B x 9:16). Each extra version costs one more full-film render and one more round of a person looking at the contact sheet.
- `variant` changes only the text, not the timing: the text of version B must be readable within the hold of version A and fit in the same position (`max_chars` governs this). If hook B needs a different rhythm or different pictures, it is not a version but the edit of another film.
- Only HyperFrames native films can produce 9:16 and 1:1; the canvas engine draws the whole film on a 1920x1080 canvas and can only produce different wordings at 16:9.

## 2. What each aspect ratio changes

### 1. How it is produced technically (tested on HyperFrames 0.8.133)

- `hyperframes render --resolution portrait` changes only the device pixel ratio, and the **aspect ratio must match the composition** (`render --help`: "Aspect ratio must match the composition"), so to produce a vertical version the composition itself must be changed to 1080x1920.
- The size of a sub-composition comes from `data-width` and `data-height` on its root node (if not written, 100% of the host); a 1920x1080 sub-composition placed in a 1080x1920 host shows only the top-left 1080x1080.
- HyperFrames adds its own prefix to every selector in a sub-composition's `<style>` (`[data-composition-id="s4"] ...`), so an attribute written on `<html>` cannot be used in the CSS of a sub-composition; JS can read it.
- So the method is: `tools/inject_data.py` changes, by `VDLC_ASPECT`, the full-frame composition nodes in `index.html` and `compositions/*.html` (those whose size is one of 1920x1080, 1080x1920, 1080x1080, or that have no size written) to the target size, and writes `data-aspect` on these nodes and on `<html>`; the CSS of a sub-composition is written as `[data-aspect="9:16"] #element { ... }`, and JS uses `HF.frame()` and `HF.byAspect()` (`kit/hf/README.md`, section 1 supplement). Small local compositions (lower thirds, corner badges) keep their size.
- After rendering, run `inject_data.py` once more without the variable, and the project returns to the original wording, 16:9. `tools/steps.py versions` does this step itself.

### 2. Layout rules

| | 16:9 (1920x1080) | 9:16 (1080x1920) | 1:1 (1080x1080) |
|---|---|---|---|
| Two blocks side by side (contrast, before-after, picture left and text right) | Left and right | **Change to top and bottom**; each takes half of the middle of the frame | Left and right, scaled down; top and bottom if it does not fit |
| Large title | One line | <= 4 words and <= 24 characters per line (about 108 px at 18 characters, about 80 px at 24, 5% left and right; these assume an average Latin glyph width of about 0.5 em, so measure the line before fixing the size); when one sentence must break into two lines, the Director splits it into two ids in 2.5 | One line of about <= 18 characters (3-4 words, 96 px) |
| Where to put text that must be read | 5% margin all around, the bottom 15% left for subtitles | Do not put text to be read in the top 10% (192 px) or the bottom 20% (384 px) (the platform's title bar, buttons and caption cover it; it differs by platform, so check against the platform you will post to); also keep the 120 px on the right as empty as possible | 5% margin all around |
| Text size | `text_min_px` in `spec/film.json` (meeting room 26) | A vertical film is displayed almost 1:1 on a phone, so look at `text_min_px` as 34 (`knowledge/books/practice-motion-design.md`, section 12, item 2) | 34 |
| Interface shots (C group) | The whole interface + push-in | The interface window cannot be scaled down as a whole (the text would go below the minimum): re-lay it out as a narrow column, or use camera push-ins throughout and show only parts | The whole window may be placed as is if the text does not go below the minimum after scaling it down; otherwise the same as vertical |
| Camera (`ui-camera`, `traveler`) | | The aim point defaults to the center of the frame; use `HF.byAspect` to give the vertical version a different set of zoom factors and station positions; when pulling back to see the whole journey the factor must be much smaller, and the text on the stations shrinks with it | Same as vertical, with the zoom factor between the two |
| What needs no change | | Full-screen backgrounds (`drift-grid`, `grain-boil`), a single centered word (`beat-type`), `.hf-row` centered rows | Same as the left |

### 3. Test: a copy of `sample-hf-kit-demo` (26.1 seconds, 4 sub-compositions)

On the copy only the minimum change needed for verification was made (the original project was not touched), then `python3 tools/steps.py versions .` produced two versions:

| Version | Result | What was changed |
|---|---|---|
| `hookB-16x9` (hook B) | 1920x1080, 26.1 seconds; the four opening words changed to "first week live / how many did it get right? / nobody knows / measure it first", and the font subset of version B is included | The four words and corner badge in s1 and the four lines of text in s4 were changed to be fetched by id from `tools/content.json` (the `id` of a `beat-type` word, `data-text` + `HF.fill`) |
| `a-9x16` (original wording, vertical) | 1080x1920, 26.1 seconds | `index.html`: full-frame size uses `var(--vdlc-w/h)`, the zoom factor for pulling the interface back to the whole is 0.7 in vertical, and the camera conversion uses the center of `HF.frame()`; s1: vertical text size 112 px, the position of the full stop computed from the text size (3 lines); s4: 4 lines of vertical CSS; s3: the pull-back factor is 0.44 in vertical (1 parameter); s2: unchanged |

- Time: the two versions plus the score took 1 minute 55 seconds in total (this machine, standard quality); files 17.0 MB and 16.0 MB.
- `npm run check`: 0 errors in both aspect ratios; layout warnings were 6 at 16:9 and 12 at 9:16, and the extra ones are all stations going out of frame during the single take of s3 (`canvas_overflow`). A vertical self-check can first run `VDLC_ASPECT=9:16 python3 tools/inject_data.py && npm run check`, and after looking, run `inject_data.py` once more without the variable.
- Seen on the contact sheet (`docs/sheets/4.3-a-9x16-marks-*.jpg`): the beat-matched text in s1 and the end of s4 are laid out normally in vertical; in **the s2 interface**, a button is cut in half during the push-in (8.30-8.70 seconds), and when pulled back to the whole the interface text shrinks from 28-40 px to 20-28 px, with several below 26; the landing points of the **s3 single take** were tuned for 16:9, cards are half out of frame at 13.0-14.0 seconds, the right side of the score panel is cut at 18.3 seconds, and the station text is about 20 px when pulled back (17.4 seconds).
- Conclusion: for centered shots such as titles and beat-matched text, vertical is a matter of a few lines of CSS; for shots built on landscape coordinates such as interfaces and single takes, the interface must be re-laid out for vertical and the landing points and zoom factors given again, and the work is close to redoing the layout of that shot (animation and timing need not be redone).

## 3. Cost

| Item | Amount | Basis |
|---|---|---|
| Rendering | One full-film render per version; for a 26-second film, two versions plus the score took 1 minute 55 seconds | The test above; for longer films estimate linearly by length (an estimate, not measured) |
| Text versions (hook B) | The Screenwriter writes a few more `alt`; motion need not change as long as the layout fits `max_chars` | Test: in s1 only `text` was replaced by `id` |
| Vertical and square layouts | A few lines of CSS per centered shot; interface, single-take and side-by-side contrast shots must be re-laid out | The test above; do it together when doing the fine work in 3.2, and adding it in 4.3 afterwards amounts to reopening every sub-composition |
| Review | One contact sheet by markers per version, which a person looks at once | Produced automatically by `tools/steps.py versions` |

So vertical must be decided at G0: when writing the shot list in 2.5 the Director adds a column per shot "how to lay it out in vertical" (side by side becomes top and bottom, a push-in instead of the whole, which stations to move), and the Motion Designer does it together in 3.2; if vertical is added only at 4.3, films of the interface type almost always need rework.

## 4. How to run it

1. In 4.3 the Editor writes `tools/versions.json` (one entry per version, in the format of the table in section 1).
2. `python3 <video-dlc>/tools/steps.py versions <project>` (in the app it is the versions tool node). The quality defaults to standard, and `QUALITY=draft` gives a fast first look.
3. Output: `renders/<film id>-<version id>.mp4`; `docs/sheets/4.3-<version id>-marks-*.jpg` (by marker, 0.3 seconds after each marker; the cells of a vertical version use the vertical ratio); the "Versions" section of `docs/4.3-export.md` (the whole section is rewritten each time and other sections are left alone). If any version is not rendered or has the wrong size, it returns non-zero and sends back to the Editor.
4. At the end the tool writes the project back to the original wording, 16:9, and does not leave the vertical size in the compositions.

## 5. Re-check (the Editor writes it in the "Version re-check" section of `docs/4.3-export.md`)

Look at the contact sheet of each version and write the conclusion and the frame time:

- Whether the focus is in the picture: at every marker moment, the thing given the accent color is fully visible.
- Text height: by the minimum of the aspect ratio (look at vertical and square as 34 px), compute the actual pixels as camera zoom factor x text size.
- Safe area: no text to be read in the top 10% or bottom 20% of a vertical film.
- The text of version B: every item fits, with no line break and not cut by a mask; it can be read through (the hold follows the word-count basis in `craft-playbook.md` 7.3).
- Old text going out before the new text comes in, and holding true before and after the transition: for suspect segments scan with `python3 <video-dlc>/tools/vsheet.py <version film> --from A --to B --every 0.2`.

Layout problems go to the fine-work line of that shot (write the version, shot, moment and what is needed); if the text does not fit, change the wording of `alt` first, and if it still does not fit, hand it to the Screenwriter.
