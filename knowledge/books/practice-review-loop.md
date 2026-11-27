---
title: "Practice notes: the review loop (reviewing by frames: 0.3 s after each marker, transitions every 0.2 s, the encoded film, phone width, report format)"
date: 2026-11-01T21:00:00+08:00
lastmod: 2026-11-01T21:40:00+08:00
tags: [ai-dlc, reference]
status: draft
---

# Practice notes: the review loop

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: collects the claude-motion review-loop, the teardown Review loop, Step 3 of the three motion-graphics explainers, and the stills check of motion-broll; the commands are replaced with our `npm run check`, HyperFrames render and `tools/vsheet.py`; adds the record of seven review rounds of `sample-hf-kit-demo` as an example; lists where they conflict with our rules |

## 1. Why review this way [general]

- **An agent cannot watch a video; it can only look at frames. Do not say a film is done until you have looked at the contact sheets of the current render** (claude-motion `review-loop/SKILL.md`: "You can't watch the video, but you can look at frames. Never report a video as done without looking at contact sheets of the current render."; the teardown Review loop says the same).
- **Do not say a change is fixed if you have not re-rendered and looked again** (claude-motion review-loop: "Don't claim a fix you haven't re-rendered and looked at.").
- **Look at the encoded file last**, not the source file: what the encoder wrote is what the audience sees (teardown: "read that too: it shows what the encoder wrote"). The sample film found this way that the bottom 86 px of the rendered frames were cut off (section 6, round 5); neither `check` nor `snapshot` could see it. The problem could not be reproduced later and the cause is unknown, which is exactly why the encoded file has to be looked at.
- Where it sits in our process: 2.6 Storyboard stills (contact sheet), 3.2 Shot production (self-check), 3.6 Color and consistency (the Art Director looks at the contact sheet of the whole film), 4.1 Independent final review. All of them use the same commands and the same report format.

## 2. The loop [general]

1. **Static check**: `npm run check` (HyperFrames: lint + runtime + layout + motion + contrast) with 0 errors. Read the warnings one by one; for each accepted one write the reason (the sample film accepted 6 `content_overlap` warnings in crossfades).
2. **Render a draft**: `npm run render -- --quality draft -o renders/<id>-draft.mp4` (claude-motion: half-resolution draft; for the 26-second sample film a draft took about 50 seconds).
3. **One frame per marker**: 0.3 seconds after the marker, when the motion has settled (claude-motion review-loop step 2; teardown `--stills beats`: "one tile per timeline beat, 0.3 s after it"):

   ```bash
   python3 <video-dlc>/tools/vsheet.py renders/<id>-draft.mp4 --marks tools/marks.json
   ```

   For a film with narration use `--timeline tools/timeline.json` (start and end of each sentence, each +0.3 s). Every tile is labeled with the time and the marker name, and the time points are also written to `<contact sheet>.json` so the report can cite them.
4. **Go through the tiles against the checklist in section 3** and enlarge anything suspicious:
   - **Transitions, one frame every 0.2 seconds**: `vsheet.py <video> --from A --to B --every 0.2` (claude-motion `npm run sheet -- --from 3 --to 5 --every 0.2`; teardown `--stills every:0.2 --from A --to B`). Sweep every scene change and every large camera move.
   - **Automatically find the moments of largest change**: `vsheet.py <video> --cuts` (the 12 moments with the largest picture change, 0.4 s before and after each, one frame every 0.1 s). Use it to catch what you did not expect: jumps.
   - **Specific moments**: `vsheet.py <video> 3.7 3.75 3.8`; a single frame at full size: `ffmpeg -ss 3.7 -i <video> -frames:v 1 still.png` (claude-motion `npm run still`). To measure pixels (text height, edges) use the full-size PNG, not the JPEG of the contact sheet.
5. **Fix, then go back to step 2.** Fix all problems found in one round before re-rendering. **Stop only when a full pass finds nothing** (claude-motion "Stop when a full pass finds nothing"; teardown the same).
6. **Final**: `npm run render -- --quality standard -o renders/<id>.mp4`, then **use this file** to produce the marker sheet, the transition sweeps, `--cuts` and the phone-width sheet (section 4) once more, and only hand over after looking at them. Once the sound is done, look at the waveform and the loudness (claude-motion `npm run wave`; our `checks/wave.mjs` belongs to the Composer and Sound Designer).

Looking at the beat table and the stills first, and only then rendering the whole film, is the common practice of the detailed prompts in the survey (forms `_router.md` section 4, item 13: `l3d1c-632524` "It rendered about 20 stills and tiled them into one contact sheet", `fr-sorrentino-871017` "storyboard first, one still per beat, then many rounds of notes"). The three explainers of motion-graphics all follow three steps, "Stills -> Draft -> Final" (Step 3); motion-broll renders stills on the keywords and then picks a few moments in the middle of a morph (Step 6).

## 3. Checklist

From the claude-motion review-loop "Checklist" and the teardown "Checklist", plus our own items (marked [ours]).

**Composition**
- One focal point per frame; if two things compete, let one wait.
- No unexpected collisions or overlaps, especially in transitions where the outgoing and the incoming element share the same place.
- Nothing important in the safe margin [ours: 5% on all sides, 96 px left and right, 54 px top and bottom; theirs ~60 px]; nothing essential in the subtitle area (bottom ~15%) [ours].
- Frame 0 is a real picture, not black.
- A label does not cover the thing it labels; the hero does not pass through text that has to be read (teardown; sample film round 4).

**Text**
- No text cut off unexpectedly by a mask, a container or the edge of the frame (sample film round 1: the second half of a word was cut off; round 6: a title bar cut in half).
- Scaled down to phone width, the core message can still be read (section 4).
- Text is not moving while it is meant to be read.
- Text height >= `text_min_px` in `spec/film.json` (in rendered pixels: font size x the shot's zoom factor) [ours].
- The old text leaves before the new text arrives: no old and new layer of text in the same position at once [ours].

**Timing**
- Every readable state holds long enough (a phrase >= 1 s, `craft-playbook.md` 7.3); if the text is still moving in the middle frame of the hold, the hold is too short.
- Scenes overlap rather than cut to an empty frame; an empty frame longer than 0.3 s needs a reason (sample film s3 -> s4 had 0.2 s with only a glow left).
- Exits are faster than entrances.

**Consistency**
- Only colors from the palette; the accent color marks the point of this frame (Art Director: accent only for the focus).
- The same element looks the same in every scene (the dot in the sample film: 44 px period -> 24 px status dot -> 56 px hero -> period, color unchanged).

**Mechanics (films with physics and stations)**
- What should touch does touch, and nothing passes through anything; the numbers on a panel match the pose in the picture (teardown).

**Sound (after the sound is done; belongs to the Composer and Sound Designer)**
- Transients land on the marker lines; loudness follows `spec/film.json` (-15 +/- 1.5 LUFS, true peak -1.0 dBTP).

## 4. Phone width [general]

- Command: `vsheet.py <video> --phone --marks tools/marks.json`; each tile is scaled to 360 px wide (claude-motion MD section 5: "Phone test: at 360 px wide (how X shows it in the feed) the key message must still read").
- **A 1920-wide 16:9 frame scaled to 360 px is 0.19x**, much harsher than claude-motion's 1080-wide square film (0.33x): 26 px text becomes 5 px. So the phone test asks only one question: **can the core message of this tile still be read?** Large type, numbers, conclusions. Small text inside an interface being unreadable is normal, but the information it carries (the tile where an answer was missed is red) has to be readable by shape and color.
- In the phone sheet of round 6 of the sample film, the tiles that pull back to show the whole interface (9.55-10.65 s) had unreadable table text: the pull-back was changed from 1.12x to 1.25x and frames only the table, after which the question and the verdict capsule were distinguishable at phone width.
- For a film that will be published on phones or in a feed, the Art Director sets `text_min_px` to 34 at 2.2 (`practice-motion-design.md` section 12, item 2).

## 5. Report format [general]

claude-motion review-loop: "When you finish, say what you checked, what you fixed, and which sheet shows it." Write it that way, into `docs/2.6-storyboard.md`, `docs/3.2-shot-production.md` or `docs/3.6-consistency.md`:

```markdown
### Review round N (render: renders/<id>-draft.mp4, <date time>)

What was looked at:
- Marker sheet: docs/sheets/marks-1.jpg ... marks-3.jpg (38 tiles, 0.3 s after each marker; time points in the .json of the same name)
- Transition sweeps: tr-s1s2-1.jpg (4.4-5.6 s, every 0.2 s), tr-s2s3-1.jpg (11.9-13.1 s), tr-reveal-1/2.jpg (15.2-18.4 s), tr-s3s4-1.jpg (20.0-21.2 s)
- Automatic cuts: cuts-1 ... cuts-7.jpg; phone width: phone-phone-1 ... 3.jpg
- Check: npm run check (0 errors, 6 warnings: content_overlap in the crossfade at 20.36-20.48 s, accepted)

Found and handled:
| # | Time | What was seen | Owner | How it was fixed | Evidence (which tile after the re-render) |
|---|---|---|---|---|---|
| 1 | 12.70 | The hero passes through the "test set · 50 items" label as it lands | Motion Designer | Label moved below the first card | tr-s2s3-1.jpg 12.70 |

Not changed:
| Time | What was seen | Why it is not changed |

Conclusion: this round found N issues, all re-rendered and checked / M are not changed (with reasons). Next round: ...
```

- **Every entry gives the time** (seconds, two decimals) and the contact sheet file name, so someone else can find the same tile.
- **"Nothing found" also has to say which sheets were looked at**; "looked at it" alone does not count.
- When you find something that is not yours (someone else's shot, sound, asset), write who owns it and do not fix it yourself (each agent definition's "can change and cannot change").

## 6. Example: the seven rounds of `sample-hf-kit-demo`

26.1 seconds, 1920 x 1080, 30 fps, silent; a sample film of the 13 components of `kit/hf`. Every round re-rendered a draft and looked at sheets produced as in section 2; the last round used the standard render. (The contact sheets were in the `docs/sheets/` folder of the `sample-hf-kit-demo` project and are not part of this repository.)

| Round | Problem seen (time) | What was changed |
|---|---|---|
| 1 | The opening words had only two or three characters out at +0.3 s (0.8, 1.8, 2.8 s): each character is 1/16 of a beat apart, so 8 characters take 0.9 s; the text slid sideways inside a clipping box and half a character was cut off | `beat-type` splits by word by default, and the blocks are not wrapped in a clipping box |
| 1 | The period flying toward the interface was covered by the interface (gone at 4.7 s) | The layer order of the opening sub-composition was raised above the interface |
| 1 | The interface was fully shown before it faded in (4.7 s) | The exit tween of `blur-dissolve` got `immediateRender: false` |
| 1 | `check` reported 6 errors: cells outside the window of the rolling number "overlapped" the line of text below | Cells outside the window got `visibility: hidden` |
| 2 | The exit of the end-card word pushed the text upward out of the frame (no clipping box) and it overlapped the interface text (4.86-5.36 s, `check` warning) | `beat-type` got `out`: fades out to the left with blur over 0.25 s |
| 2 | A gap between the number and "/50" in "Evaluating 0 /50" | The count and the denominator were wrapped in one inline-flex |
| 2 | Stations too small, picture empty (from 13.3 s); the top and bottom were cut when pulling back (16.4-17.2 s); on diving back to the score panel the cards passed on the way competed for focus (18.6 s) | Stations enlarged to 1.2-1.25x; the pull-back framing changed in center and zoom; stations already passed were dimmed to 0.45 on the dive back |
| 3 | There were 0.5 s between the hero flying out of the interface and landing in the next scene when it could not be seen (12.2-12.8 s) | The next scene starts 0.2 s earlier and the hero drops from 150 px above the frame |
| 4 | The hero passed through the "test set" label as it landed (12.70 s); the typing cursor and the arriving dot crowded each other (5.0 s); the x of the exit and the entry differed by 170 px | Label moved below the card; the cursor now appears 0.4 s before typing; the exit point moved to screen x ~ 650 |
| 5 | **The bottom 86 px of every frame was background color** (the dark board at 2.0 s and the white interface at 5.6 s both break off at y = 994); the PNG from `snapshot` was complete | Traced to the render using the system Chrome (`HYPERFRAMES_BROWSER_PATH`), whose viewport was only 1920 x 994; `npm run render` no longer sets this variable and uses the chrome-headless-shell that comes with HyperFrames |
| 6 | Table text unreadable at phone width (9.55-10.65 s); after enlarging it the title bar was cut in half (9.55 s) | Pull-back 1.12 -> 1.25x framing only the table; focus y 470 -> 500 so the whole title bar leaves the frame |
| 7 | The period popped with a 30% overshoot and pressed on the character at 4.0 s | The period uses settle (6% overshoot) |
| 7 (final) | Standard render: marker sheet of 38 tiles, four transition sweeps, 7 `--cuts` sheets, 3 phone-width sheets; no new problems | none |

Of these seven rounds, the problem of round 5 could only be found by looking at the encoded file, and the problem of round 6 could only be found by the phone-width sheet.

## 7. Where they conflict with our rules, and what to do

| # | Theirs | Ours | Recommendation |
|---|---|---|---|
| 1 | One tile per beat, 4 x 2 tiled (claude-motion `sheet.mjs`) | `vsheet.py` makes at most 16 tiles per sheet (4 columns) | Follow ours; 38 markers go on 3 sheets |
| 2 | Phone test at 360 px wide (1080 square film, 0.33x) | A 1920-wide 16:9 frame at 360 px is 0.19x | Ask only whether the core message can be read (section 4); for films published on phones set `text_min_px` to 34 |
| 3 | Labels >= 34 px (teardown) | `text_min_px` 26 | See `practice-motion-design.md` section 12, item 2 |
| 4 | Safe margin ~60 px | 5% on all sides | Follow ours |
| 5 | Loudness -14 LUFS (claude-motion, teardown), true peak <= -1 / -2 dBFS | -15 +/- 1.5 LUFS, -1.0 dBTP | Follow `spec/film.json` |
| 6 | Look at `npm run typecheck` (Remotion project) | HyperFrames `npm run check` with 0 errors + the contract checks in `checks/` | Follow ours; until the DOM probe for native HyperFrames films is done, the `at_mark` items of the contract are self-checked with these contact sheets and written into `docs/3.2` |
| 7 | The draft is half resolution (claude-motion `--scale=0.5`) | HyperFrames `--quality draft` is full resolution at a low bitrate | Text height can still be measured on full-size frames of the draft; produce the phone-width sheet again from the standard render |
