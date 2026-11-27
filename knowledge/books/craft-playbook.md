---
title: "Craft Playbook: key-point notes (working manual for directing and producing 1-5 minute corporate short films, synthesizing 6 books)"
date: 2026-11-01T01:30:08+08:00
lastmod: 2026-11-01T09:26:48+08:00
tags: [ai-dlc, reference]
status: draft
---

# Working manual for directing and producing 1-5 minute corporate short films

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: synthesizes notes on six books (Block, Thompson & Bowen, Katz, Murch, Thomas & Johnston, Chion), plus measured values from three reference films, the Series 1 project parameters and the video-shotcraft aesthetic rules, into global defaults, the emotion-curve annotation method, the shot-intent table, camera-move parameters, transition selection, easing and rhythm, edit priorities, the sound checklist and the final-review scoring sheet |
| v0.2 | 2026-11-01 | Section 2 word-count formula changed per the short-video style measurements v1.1, removing the x 0.85 |
| v0.3 | 2026-11-01 | Revised for form-first v1.0: section 3 "emotion curve" became "intensity curve", with the scale unified to the stage definitions of 2.1 (emotion value -3 to +3, intensity 0-5); "single climax, 70-90%, press down then lift, at least one flip" are limited to the emotion curve (group A), and the rules and examples for the attention curve (groups B, C) and the energy curve (group D) are added; the Murch priority order in section 8 is limited to group A and priority orders for groups B, C, D are added; the final-review scoring sheet in section 10 is split into 85 points of general dimensions + 15 points of form dimensions, with the release line stated; section 6 transitions are chosen by form group first, adding "the next picture grows out of the previous one", cutting on the beat, and the HyperFrames transition blocks; section 2 figures aligned with the stage definitions (speech-rate levels, word-count formula, true peak -1.0 dBTP, text height per `spec/film.json`, music full stops 0-2 times); the Series 1 examples are labeled with their form and examples of other forms are added |

## 1. How to use this manual

**Films it applies to**: 1-5 minute internal corporate short films, all 16 forms included (`knowledge/forms/`; A follows the person, B follows the content, C follows the interface, D follows the rhythm). The picture is mainly native HyperFrames (HTML/CSS + GSAP, registry blocks), with the canvas component library `kit/kit.js` as a per-pixel effects layer (realistic cut-out figures and background images are possible); camera moves are programmatic push, pull, pan and slide, parallax and depth of field; with narration, the film has TTS narration plus subtitles, and a film without narration is driven by music beats and on-screen text; the score comes from a licensed library or is synthesized. 1920x1080, 30 fps.

**What depends on the form**: the curves in section 3 (emotion curve for group A, attention curve for groups B/C, energy curve for group D), the transitions in section 6, the edit priority in section 8, and the form dimensions in section 10. A rule marked "group A", "group D" or with a form short name holds only there; an unmarked rule is general. Where the "Stage slots" of a form card disagree with this manual, the form card wins.

**How it relates to other files**:
- This manual gives "what to do by default". The sources behind it, and what each book says, are these six books (their notes are not part of this package):
  - Block, *The Visual Story* (called Block): visual components, contrast and affinity, intensity charts
  - Thompson & Bowen, *Grammar of the Shot* (called GOTS): shot sizes, composition, headroom and look room, screen direction, camera moves
  - Katz, *Film Directing: Shot by Shot* (called Katz): visualization, level diagrams, blocking, move or cut
  - Murch, *In the Blink of an Eye* (called Murch): the six criteria, cut points
  - Thomas & Johnston, *The Illusion of Life* (called T&J): parameters of the 12 principles of animation
  - Chion, *Audio-Vision* (called Chion): picture-sound relation, score, sound effects, mixing
- The screenwriting playbook `short-script-playbook.md` and the form cards (`../forms/<short name>.md`) are the upstream inputs of the 2.1 intensity curve.
- Codes such as R1, Q11 and S2 in the text refer to the video-shotcraft aesthetic rules (Apache-2.0), kept in `../judgments/shotcraft-rules.md`.
- "Style A / B / C" in the measured values below are three reference films of different styles on which the numbers were measured.
- Stage numbers such as 1.6, 1.7 and 2.1 are the numbers of the 30 stages of the workflow.

**Priority**: the shot contract of this film > the defaults of this manual > the general principles in the book notes.
- All numbers in this manual are defaults we set, not quotations from the books, and may be adjusted per film.
- To adjust or deliberately violate a rule, write it into the film notes: which rule was violated and why (the format is in section 12). The aesthetic rules ask the same.

**Who reads which sections**:

| Agent | Must read | For reference |
|---|---|---|
| Director | 2, 3, 4, 5, 6 | 7, 8 |
| Art Director | 2, 4 (composition column), 11 | 3 |
| Motion Designer | 2, 4, 5, 7 | 6 |
| Editor | 2, 6, 8 | 3, 9 |
| Composer and Sound Designer | 2, 3, 9 | 6 |
| Final Reviewer | 10, and the sections it cites | all |

## 2. Table of global defaults

| Class | Item | Default | Source |
|---|---|---|---|
| Frame | Resolution, frame rate | 1920x1080, 30 fps (1 frame ~ 33 ms); also export 9:16 vertical | Design decision |
| Composition | Safe area | Nothing to be read and no focal point within 5% of each edge (about 96 px left and right, 54 px top and bottom) | GOTS |
| Composition | Subtitle area | The bottom ~15% (y >= about 900) is kept for subtitles; no faces, key numbers or chart readings in it | GOTS |
| Composition | Rule-of-thirds points | x = 640 / 1280, y = 360 / 720; a person's eyes at y ~ 330-400 | GOTS |
| Text | Effective text height | Only `spec/film.json` counts: subtitles `subtitle.min_px`, on-screen text `text_min_px`; measured in actual pixels on the rendered frame. Q11 originally says subtitles >= 56 px and secondary text >= 32 px (small phone window); we mainly project in meeting rooms, so the subtitle default is changed to >= 44 px (`../judgments/shotcraft-rules.md`) | Q11, stage definitions |
| Text | Contrast | Text to be read against its background >= 4.5:1; on a light background add a backing plate or a shadow | Block (borrowing WCAG) |
| Text | Subtitles | At most two lines, each line <= 42 characters (about 7 words); each >= 1.5 seconds; one per sentence, not spanning sentences; a sentence already shown as large on-screen text gets no subtitle | Reference-film measurements |
| Focus | Number of simultaneous focal points | 1; a contrast shot at most 2 | T&J, Block |
| Focus | Focal distance across a cut | For a smooth cut <= 20% of the frame width (about 384 px); farther is a deliberate shock and must be noted | Murch, Block |
| Assets | Upscale limit of realistic cut-out figures | 1.2x the native size; the existing 768x1344 figures go no closer than a medium shot | GOTS |
| Assets | Perspective of figure vs background | The figure's eye height differs from the background horizon by <= 54 px (5% of frame height) | GOTS |
| Space | Parallax factors | Far 0.2-0.35, middle 0.5-0.7, near 1.0, foreground blurred objects 1.2-1.5, text layer 0 | Block |
| Space | Background blur | 4-10 px; text is never blurred; depth of field is not the solution to legibility | Block, Q2 |
| Motion | Easing | Entrance easeOutCubic; exit easeInCubic at 60-70% of the entrance duration; moves and camera easeInOutCubic; settle bounce easeOutBack c1 = 0.8-1.4 | T&J |
| Motion | Constant speed | No constant speed for visible displacement; exceptions: progress bars, clocks, tickers, an imperceptible breathing push | R2, T&J |
| Motion | Bounce, rotation, emphasis scale | Bounce overshoot <= 10% of the change; rotation <= 8 degrees; emphasis scale 1.05-1.15x | T&J |
| Motion | Tilt of elements with text | <= 12 degrees; face information-dense shots straight on | Q6 |
| Motion | Pan speed (with text on screen) | <= 1/6 of the frame width per second (about 320 px/s) | GOTS (common photographic rule of thumb) |
| Motion | Full-frame impacts | Whole-screen scale pumps, screen shakes, white flashes <= 3 per film, adjacent ones >= 16 beats apart | R4 |
| Motion | Light effects (sweeps, streaks) | At most one per shot, only on the hero, clipped to the rounded corners | Q4 |
| Motion | Handheld shake | Not used | Q3 |
| Hold | After key information lands | Still for >= 1 second; brand marks and key lines hold in full | R1 |
| Hold | Key line | 3-6 seconds | Reference-film measurements |
| Hold | Ending | Still frame >= 3 seconds so that someone on stage can pick up | Reference-film measurements |
| Rhythm | First version | Slow down one notch by default; the opening subject's action arc >= 3 seconds | R3 |
| Narration | Speech rate (with narration) | Per `voice.rate_cps` of the world tokens (characters per second: about 14 for English, 4.5 for Mandarin). English tiers in words per second, whole-film basis (pauses included): cinematic story 1.8, realistic drama 2.0, launch keynote 2.2, hand-drawn whiteboard 2.3, brand beat 2.4, flat infographic 2.6 (multiply by 5.6 for characters including spaces). Levels: lyrical 1.8; explanatory 2.0-2.2; fast 2.4 (subtitles throughout); 2.6 is above the fast level, so subtitles throughout. Pure reading speed of the English Polly voices at rate 0 is about 2.5 words per second (lyrical lines 2.0-2.2, fast explanatory 2.8-3.0). The `rate_cps` values stored in `kit/worlds/*.json` are still the Mandarin ones. Mandarin narration only: the same tiers in characters per second are 3.3, 4.2, 4.5, 4.7, 5.0, 5.5 (lyrical 3.3; explanatory 4.0-4.5; fast 5.0); measured on reference film style A about 4.7; the 6.7 of style B is the result of 1.5x playback and is not a default (for English, 1.5x playback is about 3.3 words per second, also not a default) | Reference-film measurements, `short-script-playbook.md` 4.4, `kit/worlds/*.json` |
| Narration | Word count (with narration) | ~ (film length - end frame - planned picture-only segments) x whole-film speech rate, as measured at 1.7; a film without narration has no word count and is timed by beats or by reading | Stage definitions 1.6, 1.7 |
| Sound | Loudness | Overall loudness per `loudness.target +/- tol` of `spec/film.json` (default -15 +/- 1.5 LUFS); true peak <= -1.0 dBTP (`loudness.true_peak_max`) | Stage definitions 3.5, `checks/lib.mjs` |
| Sound | Voice and music | With narration the music is 12-15 dB below the voice, and pushed down another ~5 dB when narration is present; in a music-driven film the music is the main body and the narration (if any) sits above the music | Reference-film measurements, Chion, stage definitions 3.5 |
| Sound | Music full stop | 0-2 times, with a reason; ambience stays during the stop. Group A keeps it for the most important sentence; group B uses taking out the groove instead of a full stop; in group D music is the main axis and the film keeps one stillness | Stage definitions 2.3, Chion |
| Sound | Effect sync | Impact-type effect peaks align with the contact frame: 0-1 frame late, never earlier than the picture | Chion, S5 |
| Sound | Panning | Narration centered; effects left/right <= +/-30% | Chion |
| Determinism | Randomness | Only seeded random numbers; no `Math.random()` and no current time | T&J, HyperFrames rules |

## 3. How to mark the intensity curve (2.1, Director)

### 3.0 First look at the "Curve" row of the form card

The curve type is decided by the form (stage definitions 2.1, the "Curve" slot of the form card):

| Group | Curve | What to mark for each unit | Where the rules are |
|---|---|---|---|
| A follows the person | Emotion curve | Emotion word, emotion value -3 to +3, intensity 0-5 | 3.3 general + emotion curve |
| B follows the content | Attention curve | Information density 0-5, attention 0-5 | 3.3 general + attention curve |
| C follows the interface | Attention curve | Same as B; the unit is an interface state or a message | Same as B |
| D follows the rhythm | Energy curve | Energy 0-5 per bar | 3.3 general + energy curve |

From v0.3 the scale matches the stage definitions: intensity, attention and energy are all 0-5. In v0.2 intensity was 0-10; "intensity 7-8" and "intensity 9" in old documents and recipe cards convert by dividing by 2 and rounding (7-8 -> 4, 9-10 -> 5).

### 3.1 Input

- The locked script (the version that passed G1), the one-line core, the form card.
- The timeline produced by the 1.7 timing: with read-through timing, the start and end time of each sentence; with beat timing, the bars of `tools/beats.json`; with reading timing, the hold of each unit.
- Group A also reads the value change of each scene in the screenwriting playbook (the idea that a scene is a value change, after McKee); group B also reads the information cards (the question each screen answers); group D also reads the beat sheet.

### 3.2 Granularity and fields

One row per basic unit (sentence, screen, layer, state, message, bar, per the "Basic unit" row of the form card), then summarized by segment. Fields [default]:

| Field | What to write | Which groups mark it | Who uses it downstream |
|---|---|---|---|
| Unit id | Same as the sentence id in `timeline.json`, the id in `units`, or the bar number | All | Everyone |
| Start time | The value from timing, for reference only | All | Editor |
| Intensity | 0-5, meaning only "how strong", not good or bad; called attention in groups B, C and energy in group D | All | Director, Art Director, Editor, Composer |
| Emotion word | Choose one from the list below | Required for group A; optional for the others | Voice Director writes tone instructions; Composer picks the instrumentation |
| Emotion value | -3 to +3; the sign is the direction (negative / neutral / positive), the absolute value is how positive or negative | Group A | Art Director sets the light-dark and color trajectory |
| Value change | For example "sure -> unsure"; leave empty if none | Group A | Script review checks it back |
| Information density | 0-5: how many new things on this screen, how much to read | Groups B, C | Editor sets the hold; Motion Designer controls the elements on one screen |
| Beat | Group A: hook / setup / conflict / low / turn / build-up / climax / close; groups B, C: opening question / point / key step / example / answer; group D: hook / build-up / burst / breathe / end card | All | Director picks the shot intent |
| Hold after the unit | Given by the mapping in 3.4 | All | Editor |

**Emotion word list** (20 words; if none fits, propose adding a word): curious, tense, embarrassed, deflated, self-mocking, pensive, realization, hesitant, hopeful, warm, resolute, energized, relieved, proud, urgent, relaxed, plus the words added in v0.3: anticipation, delighted surprise, convinced, clear (often used in launch reveal, data story and explainer films).

Intensity and emotion value are marked separately because Block's "intensity" has no sign: embarrassed and energized can both be 4.

### 3.3 Curve rules [default]

**General (any curve)**:
1. **Hook**: within the first 10% of the duration at least one unit has intensity >= 3.
2. **No long plateau**: if intensity stays the same over a stretch of time, change it, unless it is a stated design. Thresholds: groups B, C, D 15% of the film length (stage definitions 2.1); group A 20% of the film length (the default of v0.2).
3. **The ending lands**: the last segment has a clear landing point (group A: one clear emotion word, usually warm, resolute or relieved; group B: answers the opening question; group C: a result; group D: end card held long enough to be read).
4. **High intensity is scarce**: units with intensity >= 4 are no more than 1/3 of the total.

**Emotion curve (group A) adds**:
5. **A single climax**: there is exactly one highest point, placed at 70-90% of the film. When someone picks up afterward and the film stops on a question (J-01), the peak may come earlier, with the reason stated.
6. **Press down, then lift**: before the climax there is at least one low, more than 2 lower than the climax and at least 15% of the film length away from it. The unit right before the climax may "take a breath" (drop 1-2), which makes the climax look higher.
7. **The turn is steep**: a unit marked as a turn differs from the previous one in intensity by >= 1.
8. **At least one flip**: the sign of the emotion value flips at least once (- to +, or the reverse). This is the "change" of group A.
9. **The ending emotion matches 1.1**: the ending intensity is 1-2 below the climax.

**Attention curve (groups B, C) adds**:
5. **The high point is at the most critical step**: for group B it is the most critical step of the mechanism, the most important number, or the screen where before and after sit side by side; for group C it is the step that best shows the value (form survey: the toast "Paused 3 losing ads" at the end of `annacher-433425`). The high point need not be unique, no low is required, no flip is required, and it need not be at 70-90%.
6. **Density rises and falls**: if two consecutive screens both have information density >= 4, insert a screen of density <= 2 between them (add one layer to the same picture, zoom in on one spot) so the audience can breathe.
7. **Units that must be understood hold long enough**: a unit with attention >= 3 that must be understood holds >= 2.5 seconds (reading timing, stage definitions 1.7).

**Energy curve (group D) adds**:
5. **Mark by bar**: one value per bar; cuts and energy changes land on bar lines.
6. **Build-up before the reveal**: before the reveal (drop, logo landing) at least one bar of energy rising beat by beat, then the burst (form survey, section 6, item 6: prepare -> build-up -> burst -> settle and hold).
7. **One stillness per film**: one moment of energy 0 (at least 400 milliseconds, `gdgtify-929495` "Allow at least one 400ms moment of absolute stillness."), placed where the change is largest, usually the beat before the reveal.
8. **Full-frame impacts <= 3**: within bars of energy 5, whole-screen impacts (white flash, screen shake, scale pump, shader transitions) total no more than 3 per film (R4); the rest moves only the element layer.

### 3.4 From intensity to downstream parameters [default]

| Intensity (0-5) | 0-10 of v0.2 | Shot size | Visual contrast (Block 1-5) | Camera move | Hold after the unit (Murch) | Music (Chion) |
|---|---|---|---|---|---|---|
| 0-1 | 0-3 | Wide, medium | 1-2 | Breathing or still | 0.15-0.4 seconds | Bed, low energy |
| 2-3 | 4-6 | Medium, close | 2-3 | Slow push, pan | 0.3-0.8 seconds | With groove |
| 4 | 7-8 | Close, extreme close | 4 | Emphasis push | 1.5-2.0 seconds | Crescendo; candidate for a main sync point |
| 5 | 9-10 | Extreme close, or "big type + big white space" | 5 | Push then stillness, or a reveal pull | 2-4 seconds | The strongest sync point of the film, or a music full stop |

- The hold column is the lower limit for "being seen". For units in groups B, C that must be understood, 3.3 item 7 applies and the hold is not below 2.5 seconds.
- In the cinematic-story style the highest intensity is often a "stop": the picture does not move, big type lands, and light-dark, color and music carry the intensity (act 5 of Series 1 is like this; form: first-person monologue). Group D is the opposite: the energy-5 place is the drop and the reveal, where picture and music are at their fullest together; its "stop" is the still beat before the reveal.
- The Director outputs three things together: the intensity curve table, one sentence of visual strategy per segment (Katz), and the visual components table (Block item 10).

### 3.5 Example: the emotion curve of Series 1 (form: first-person monologue)

Times come from `series1-story-v2/tools/timeline.json`; emotion words and intensities are our judgments. v0.2 marked a 0-10 scale and a direction; here a 0-5 column is added by the conversion of 3.0; v0.2 did not mark the absolute value of the emotion value, only the direction. The sentences are translated from the Chinese narration.

| id | Start | Sentence (excerpt) | Emotion word | Direction | Intensity 0-10 (as marked in v0.2) | Intensity 0-5 (/2, rounded) | Beat |
|---|---|---|---|---|---|---|---|
| 1 | 1.2 | The client asked me just one question... | tense | - | 5 | 3 | hook |
| 2 | 8.5 | That proposal, AI wrote it for me... | self-mocking | - | 4 | 2 | setup |
| 3 | 14.7 | ...I couldn't say a single word. | embarrassed | - | 7 | 4 | conflict |
| 4 | 20.6 | I handed in the proposal, but I had learned nothing. | deflated | - | 5 | 3 | setup |
| 5 | 23.7 | The next week, the same question... | self-mocking | - | 4 | 2 | setup |
| 6 | 27.8 | ...they just passed through me. | deflated | - | 5 | 3 | conflict |
| 7 | 33.4 | And I started to wonder- | pensive | 0 | 3 | 2 | low |
| 8 | 35.4 | Are we in too much of a hurry?... | pensive | 0 | 4 | 2 | build-up |
| 9 | 44.0 | ...it is not whether it was handed in, but whether it was understood. | realization | + | 6 | 3 | turn |
| 10 | 49.4 | ...are all worth asking about once more... | resolute | + | 5 | 3 | build-up |
| 11 | 58.3 | So I began to think- | pensive | 0 | 3 | 2 | low |
| 12 | 61.0 | Maybe the problem was never AI... | hesitant | + | 5 | 3 | build-up |
| 13 | 66.5 | ...asks questions with me, reads the original with me... | hopeful | + | 6 | 3 | build-up |
| 14 | 76.5 | ...helps him see the step he himself had not thought of? | hopeful | + | 6 | 3 | build-up |
| 15 | 86.2 | ...grow into something of my own? | warm | + | 7 | 4 | build-up |
| 16 | 95.2 | In the age of AI, I think: | pensive | + | 4 | 2 | breath |
| 17 | 97.5 | Slow is fast. | realization | + | 9 | 5 | climax |
| 18 | 99.6 | What slows down... what speeds up... | energized | + | 7 | 4 | climax |
| 19 | 107.1 | It is my best teacher, | warm | + | 8 | 4 | climax |
| 20 | 108.9 | and also my best partner. | warm | + | 8 | 4 | climax |
| 21 | 111.6 | Let it become your partner too. | resolute | + | 6 | 3 | close |

Run it through the rules of 3.3 (0-5 scale): the hook is at 1.2 seconds with intensity 3 (ok); the climax is unique (sentence 17, intensity 5, the highest of the rest being 4) at 97.5 / 116 ~ 84% (ok); the low before the climax is sentence 11 (intensity 2, 3 lower, 39 seconds apart, about 34%) (ok), and sentence 16 is the "breath" before the climax; the turn at sentence 9 is 1 higher than the previous one (ok); the ending "resolute" is 2 below the climax (ok); the direction flips from - to + at sentence 9 (ok); there are 6 units with intensity >= 4 (sentences 3, 15, 17-20), 29% (ok). Rule 2, "no long plateau", fails: sentences 12-14 (61.0-86.2 seconds, 25.2 seconds, about 22%) all have intensity 3, above the 20% threshold of group A; on the 0-10 scale of v0.2 they are 5, 6, 6, a change of <= 1, which also counts as a plateau, and the v0.2 check missed this rule.

### 3.6 Examples: the attention curve and the energy curve

**Attention curve (form: concept explainer)**: the 60-second explainer film of `short-script-playbook.md` 11.7 (fictional), marked by information card; the values are judgments, to show how it is used.

| Unit | From-to seconds | Question answered | Information density | Attention | Beat |
|---|---|---|---|---|---|
| 1 | 0-8 | How long stuck before you should speak up? | 2 | 3 | opening question |
| 2 | 8-24 | Why does being stuck last for days? | 3 | 3 | point |
| 3 | 24-40 | What do you write when you speak up? | 4 | 4 | key step |
| 4 | 40-48 | What happens after you write it? | 2 | 4 | example |
| 5 | 48-54 | Back to the opening: 24 hours | 1 | 5 | answer |
| 6 | 54-60 | What to do next (including the end frame) | 1 | 3 | call to action |

Run through: the hook is within the first 8 seconds with attention 3 (ok); no plateau (the longest run of equal values is units 1-2, 24 seconds, 40%, attention 3 throughout) (fail): add a change in unit 2 (for example attention 4 at the moment the avatar lights up) or split unit 2 into two screens; the high point is the core sentence of unit 5, and unit 3 is the key step (ok); unit 3 has density 4 with 3 and 2 around it (ok); the ending answers the opening question (ok).

**Energy curve (form: launch reveal)**: `sample-agent-30s` (30 seconds, 120 BPM, 1 bar = 2 seconds); the segments, the silent beat and the hit are taken from section 2 of `sample-agent-30s/PROMPT.md`; the energy values are judgments.

| Bar | Seconds | Segment | Energy |
|---|---|---|---|
| 1-2 | 0-4 | Opening: a gold dot drops and bounces | 2 |
| 3-11 | 4-22 | Six steps, 3 seconds each | 3 -> 4 (raised a little per segment) |
| 12-13 | 22-26 | Flywheel; silent beat at 25.5 seconds | 4, the last beat 0 |
| 14-15 | 26-30 | Hit at 26.0 seconds into the closing, end card | 5 -> 3 |

Run through: the hook is in bar 1 (ok); before the reveal (the hit at 26.0 seconds) there is a build-up (the flywheel segment) and a still beat (ok); one stillness in the film (ok); the end card holds 4 seconds (ok). The six step segments take 18 seconds (60%) with small energy change, so by rule 2 the risk of a plateau is high; it is avoided by changing the step name and the UI card in each segment and raising the energy segment by segment.

## 4. Shot intent -> shot size, camera move, layout table (2.5, Director; 2.6, 3.2, Motion Designer)

The L2 shot intents originally numbered 8: question, contrast, cause and effect, list, number, turn, key line, ending. Narrative films (group A) often add 6 more: establishing the setting, character entrance, emotional reaction, dialogue, memory or imagination, chapter transition. The v1.0 L2 router (`../shots/_router.md`) has 22 intents in total, adding 6 commonly used in groups B, C, D: I17 UI action, I18 Chart and data growth, I19 Product / capability reveal, I20 Beat event, I21 Layer traversal and structure build, I22 Messages and commands. The two tables below give defaults only for the first 14; for the last 6 see the router.

### 4.1 How to arrange the picture

| Intent | Shot size | Composition / layout | Camera move (motivation) | Motion |
|---|---|---|---|---|
| Question | Medium -> close | Question text at the center or on a third line, white space around it >= 50% | Slow push 1.00->1.05 over the whole sentence (emphasis) | Text lands at once, or appears in 2-3 parts by sense group |
| Contrast | Wide | Split screen left/right or two states in one frame; old/problem on the left, new/solution on the right; both sides equal in size, differing only in the item being compared; straight on | Still; or pan from A to B (relation) | A first, hold long enough, then B; the differing item in the accent color |
| Cause and effect | Medium | Cause on the left, effect on the right, an arrow or line from left to right | Pan following the line, or push from the cause through to the effect (relation) | The arrow grows 0.4-0.6 seconds, easeInOut |
| List | Wide (the whole list visible) | Grid or vertical column, in reading order | Still | Staggered entrance, getting faster, hold 0.5 seconds when the board is full; light up the item being discussed and dim the others to 35-50% |
| Number | Extreme close | The number takes 25-40% of the frame height; the basis note beside it, >= 32 px | Still, or a small push 1.00->1.04 | Rolls from 0 to the target value in 0.8-1.5 seconds, easeOutCubic |
| Turn | Jump by at least one step from the previous shot (scale ratio >= 1.5x) | At least two of light-dark, color and space are reversed | Motion direction reverses, or goes from moving to completely still | Elements exit or the picture darkens before the turn (anticipation) |
| Key line | Extreme close, or "big type + big white space" | Centered and symmetric; type width 40-70% of the frame, white space >= 60% of the area; the world's title typeface (a serif face for cinematic story, such as Noto Serif) | Still, or a very slow push <= 2% | Appears per TTS phrase, going from blurred to sharp or fading in over 0.6-0.9 seconds; no subtitle |
| Ending | Extreme wide or wide | Back to the composition or object of the opening (style A: the table that was TBD at the opening gets its name at the end) | Reveal pull 1.6-1.8 -> 1.0, 2-4 seconds | Elements return to place step by step, then stillness |
| Establishing the setting | Extreme wide, wide | Horizon on a third line | Slow pan or breathing push (reveal) | Secondary action in the environment (rain, light spots) |
| Character entrance | Wide -> medium | Character on a third line, 55-65% of space in the direction they face; the bottom edge of the cut-out hidden | Still or breathing push | The cut-out fades in and moves up 20-40 px over 0.6-0.8 seconds; hold >= 1.5 seconds before speaking |
| Emotional reaction | Medium to close (cut-out up to the upscale limit) | Background blurred 6-10 px, darkened 20-40% | Emphasis push 1.00->1.06-1.12 (emphasis) | Expression change over 8-12 frames, aligned with the emotion word |
| Dialogue | Two-shot wide -> alternating medium / over-the-shoulder | Each character fixed on one side (180-degree rule); the foreground back of the head in an over-the-shoulder is enlarged 1.5-1.8x and darkened | Mostly still; one push on a single person at the point of highest tension | The speaker's picture lasts <= 2 seconds each time (cut-outs do not move their mouths) |
| Memory / imagination | Same setting | Desaturate 30-60%, soft vignette, slight blur | Slow drift | Dissolve in and out |
| Chapter transition | - | Chapter card: number plus title (style A colored round number, style B orange-red number with black title) | None | Title is written letter by letter or fades in, chapter card 1.5-2.5 seconds in total |

### 4.2 How to match timing, transitions and sound

| Intent | Hold after landing | Way out (section 6) | Sound |
|---|---|---|---|
| Question | 1.0-1.5 seconds after the sentence | Hard cut to the answer; or the answer appears in the same picture | Leave space at the sentence end; a light riser is possible |
| Contrast | >= 2 seconds after both sides have appeared | Pan or wipe along the contrast axis | Two timbres for the two states |
| Cause and effect | 0.5 seconds after the arrow arrives | Pan in the direction of motion | A light whoosh with the line |
| List | 0.5 seconds after the board is full; each lit item lasts until its sentence ends | Hard cut or chapter card | pop with two samples alternating, volume decreasing (S2) |
| Number | >= 1.5 seconds | Hard cut after holding long enough | Ticks while rolling, an impact on landing; the impact does not cover keywords |
| Turn | 0.5-1.5 seconds of breath before the turning sentence | Hard cut, or a change of light | A change in the music (modulation, strings in, full stop) = main sync point |
| Key line | 3-6 seconds | Slow dissolve or fade to black | Music lands on a strong beat, or full stop |
| Ending | Still frame >= 3 seconds | Fade to black over 1.5-2.5 seconds | A long chord, fading out over the last 2-3 seconds |
| Establishing the setting | 3-5 seconds | Hard cut into the character | Ambience enters 0.5-1 second before the picture |
| Character entrance | >= 1.5 seconds | Hard cut | Ambience continues |
| Emotional reaction | 1.5-3 seconds | Slow dissolve or hard cut | The music thins; a heartbeat or breathing may be used |
| Dialogue | Reaction shot >= 1.5 seconds | Cut 0.1-0.3 seconds before the next person speaks | Character lines are made into a "transmission voice", distinct from the narration timbre |
| Memory / imagination | Per sentence | Dissolve in and out over 0.8-1.2 seconds | Add reverb or cut the highs |
| Chapter transition | 1.5-2.5 seconds | White field, whole-screen pan (style B), clear and redraw (style A) | Page turn, paper or a light whoosh |

### 4.3 From the table to the shot contract

The Director fills in a contract for each shot from the two tables above. The contents of a contract are defined by the stage definitions; field names follow the actual schema of `spec/shots.json`, and below only the meaning is shown. The first example is "writing the contract for this shot of Series 1 by this manual" (form: first-person monologue):

```
Shot Series 1-S17 "Slow is fast"
Narration covered: sentences 16-17
Shot intent: Key line (L2)
Dramatic purpose: the core sentence of the whole film lands
Shot size and composition: big type + big white space, centered; "fast" in orange
Camera move: still (the climax rests on stopping)
Must appear: "Slow is fast." type height >= 120 px, fully legible within 0.75 seconds after sentence 17 starts
Hold after landing: >= 2 seconds (intensity 5, 9 in v0.2)
Simultaneous focal points: 1
Energy range: 5 (highest in the film)
Way out: change inside the shot; the big type moves up and shrinks, making room for the two lines "What slows down..." below
Sound: two single piano notes landing 0.05 and 0.75 seconds after sentence 17 starts; no subtitle
Subjective rubric: "Did this moment make people stop?"
Alternative recipe card: the letter-by-letter version
```

Compared with what Series 1 actually did: the big type is fully legible at about 98.2 seconds and starts moving up at 99.4 seconds to give way to the two lines of the next sentence, holding alone for about 1.2 seconds. By the default of this manual, "intensity 5 (9 in v0.2) holds 2-4 seconds", the next film must either lengthen this hold or state the violation in the film notes.

The second example is a number shot without narration (form: data story; the numbers are fictional, following the data-story logline of `short-script-playbook.md` 3.3):

```
Shot S03 "9 out of 40"
Units covered: U3 (reading timing 6 seconds); no narration
Shot intent: Chart and data growth (I18) -> Number reveal (I07)
Dramatic purpose: let the audience see "40" first, then "9", and read the gap
Shot size and composition: wide, straight on; the 40-dot matrix takes the left 60% of the frame, the right side is left for "9" and the basis
Camera move: still
Must appear: "9 / 40" type height >= 3x text_min_px, fully legible within 2.5 seconds after U3 starts; one line of basis "Basis: last quarter's POC register (sample)" >= text_min_px
Hold after landing: >= 2.5 seconds (must be understood)
Simultaneous focal points: 1 (the matrix first, then the number)
Energy range: 3-4
Way out: grow-from; the 9 lit dots in the matrix stay and become the 9 cards of the next shot
Sound: a light tone for each dot that lights, quiet after the 9th; a low impact as the number lands
Subjective rubric: "Does the audience read 40 first, then 9?"
Alternative: recipe card dot-matrix-ratio (candidate); HyperFrames block mk-progress-stat
```

Checks for unit anchors (`U(id)`) are not implemented yet (stage definitions, chapter 0, section 4); before M2 write this shot with a marker anchor or a sentence anchor, and at G2 state which checks cannot measure it.

## 5. Camera-move parameters and motivation (2.5 Director writes, 3.2 Motion Designer implements)

### 5.1 Parameter table [default]

| Camera move | Canvas method | Duration | Amount | Easing |
|---|---|---|---|---|
| Breathing push | The scene slowly enlarges | Whole shot | 1.00->1.03-1.06 | May be constant speed; start and end hidden in the transitions |
| Emphasis push | Enlarge per layer: near layer x 1.0, middle x 0.6, far x 0.3 | 1.2-2.0 seconds | 1.0->1.08-1.16 | easeInOutCubic |
| Reveal pull | Pull back from a detail to the whole | 2.0-4.0 seconds | 1.6-1.8->1.0 | easeInOutCubic |
| Pan / sweep | Each layer translates by its parallax factor | 2-6 seconds | 10-30% of the frame width | easeInOutCubic |
| Tilt / crane | Each layer moves vertically by its parallax factor | 2-4 seconds | 10-25% of the frame height | easeInOutCubic |
| Focus shift | The blur of one layer goes from 0 to 6-10 px while another goes the other way | 0.6-1.0 seconds | - | easeInOutCubic |
| Whip-pan transition | Whole-screen translation plus motion blur | 0.3-0.6 seconds | One screen | easeInOutQuart |

The measured values of Series 1 can serve as a reference (form: first-person monologue): act 1 first pushes 4% in 14.5 seconds, and after the character is stumped pushes another 12% in 5.5 seconds; act 3 pushes 6% at constant speed in about 26 seconds; act 5 pulls back from 1.7x to 1.0 in 3.8 seconds. References for other forms: a UI walkthrough's push-in must make each state fill the frame (form survey 4.10), at half the speed, with pushes and pulls of 1.5-3 seconds (`jake11moran-414633` "aim for half the speed you'd default to"); a scale journey uses constant-rate exponential zoom, with each segment's duration proportional to log(zoom ratio) (`koldo2k-778767`), the motion named `zoom-through` (`../shots/camera-moves.md`).

### 5.2 Rules

1. **There are only five motivations** (GOTS item 10): follow, reveal, emphasize, relate, breathe. If the contract cannot say which one it is, do not move.
2. **Flat spaces are not layered**: for hand-drawn whiteboard and flat infographic, scaling the whole is right; cinematic story and realistic drama must be layered (GOTS item 9).
3. **The text layer does not follow the camera**: subtitles and text to be read do not take part in camera scaling, or are controlled separately, so the text height meets the limit when it lands.
4. **Zoom center**: when pushing on a person, put the zoom center near the eyes or slightly lower, so the head is not pushed out of frame; when pushing on a number, put it on the number.
5. **Start and end**: after a camera move ends, hold >= 0.5 seconds on the end composition before cutting; a push toward a keyword arrives 0.2-0.5 seconds before the keyword is spoken.
6. **One shot does one thing**: compound moves (push while panning) <= 2 per film.
7. **Only one main motion at a time**: when the camera moves, keep the elements in the picture still where possible; when an element makes the main action, the camera only breathes.
8. **Move or cut** follows the decision table of Katz item 9: from whole to part, cause and effect on the same picture, emotional build-up -> move; change of topic, time jump, sudden reversal -> cut; the same subject changing by less than 1.5x -> move. In group D cuts land on the beat (`beat-cut` in section 6); UI films of group C often use "no cut", the camera pushing and pulling continuously over one desktop (`jake11moran-414633` "one continuous camera over one Mac desktop, no hard cuts").

## 6. Transition selection (2.5 Director writes the way out, 3.4 Editor finalizes)

**First look at the form group** (section 1 of `../shots/transitions.md` has the full first-choice table by group):
- Group A: choose by emotional function, using the table in 6.1.
- Groups B, C, D: the first choice is "the next picture grows out of the previous one" (`grow-from`): an element of the previous shot becomes the structure of the next shot, instead of replacing the whole screen with another card (form survey, section 6, item 4: `howdevelop-733090` "Every transition should visually demonstrate a feature, rather than simply replace one title card with another."; in `daniel-haida-636937` the line of a chart becomes the edge of a document; `twoclipping-496100` "Every scene is made out of the previous one: nothing fades, blurs or cuts.").
- Group D and the loop type of group C: cuts land on the beat (`beat-cut`), the first beat of the bar is the strongest, and a transition is no longer than half a beat (`../worlds/brand-beat.md`).
- Native HyperFrames films can use the registry transition blocks directly (`transitions-dissolve`, `transitions-push`, `sdf-iris`, `flash-through-white`, `whip-pan`, `beat-freeze-cut` and so on); the mapping from our transition names to blocks is in section 6 of `../shots/transitions.md`. Shader transitions count toward the full-frame impacts <= 3 (R4).

### 6.1 Selection table [default] (group A by emotional function; the last two rows are for groups B, C, D)

| Emotional function | First choice | Parameters | Sound | Alternative | Avoid |
|---|---|---|---|---|---|
| Continue (the next step of the same thought) | Hard cut; or no cut, change inside the shot | Cut 0.15-0.4 seconds after the sentence | Music continues | Push or pan inside the shot | Dissolve (reads as time passing) |
| Change of topic or chapter | Chapter card; style B white field or whole-screen pan; style A clear and redraw | Pan 0.4-0.6 seconds; white field 6-9 frames | Page turn, paper or a light whoosh | Hard cut plus a change of breadcrumb | 3D flip, cube, page curl |
| Time passing | Dissolve | 0.8-1.5 seconds | Ambience crossfades | A change of light in the same picture over 2-4 seconds; objects such as a calendar page turning | Hard cut (reads as the same moment) |
| Emotional sinking, reflection | Slow dissolve; or fade to black and back in | Slow dissolve 1.0-2.0 seconds; fade out 0.6 seconds + full black 0.3-0.5 seconds + fade in 0.6 seconds | The music thins | Darken first, then cut | Fast cut, white flash |
| Emotional lift, reveal | Push-through (pushing into an object enters the next scene); shape match; light spreading | 1.0-1.5 seconds | riser -> impact | White flash (counts toward <= 3 per film) | Slow dissolve (deflates) |
| Interruption, surprise | Hard cut plus a sudden change of sound (cut to silence, or cut to loud) | Cut on a punctuation mark inside a sentence | Sound and picture change on the same frame | - | Any soft transition |
| Echo, return to the opening | Match cut: the same composition and element positions as the opening | Subject position difference <= 2% of the frame | The opening's musical motif returns | - | - |
| Ending | Fade to black | After a still frame >= 3 seconds, fade out over 1.5-2.5 seconds | Sound and picture fade together, or the sound ends 0.5 seconds later | - | Hard cut to black |
| Smooth scene change (can be added to any function) | Sound leads or lags | The next scene's ambience or music enters 0.3-1.0 seconds early; or the previous scene's sound continues for 0.3-1.0 seconds | - | - | - |
| The next picture comes out of the previous one (first choice for groups B, C, D) | `grow-from`: an element of the previous shot becomes the structure of the next (a line becomes an edge; a circle opens out of a button into a dark scene) | 0.4-1.0 seconds; no new text during the morph | A light whoosh or none | `match-cut`, adding a layer to the same picture in place | Replacing the whole screen with a card (like flipping a slide) |
| Changing segments with the music (group D; loop type of group C) | `beat-cut`: cut on the beat, the first beat of the bar strongest | Error <= 1 frame; transition <= half a beat (0.25 seconds at 120 BPM) | The drum hit is the cut point | `push-slide` (half-beat version), `beat-freeze-cut` | A slow dissolve spanning beats |

Three transitions used in Series 1 worth referencing (form: first-person monologue): the projection screen shrinks into an orange light dot in 1.3 seconds (shape match, carrying the "answer" into the next act); a dissolve of about 1.2 seconds between acts 2 and 3 (emotional sinking); the desk lamp clicks and warm light spreads ring by ring from the bulb in 1.3 seconds (light spreading, the main sync point).

### 6.2 Rules

1. Apart from hard cuts, a film has <= 3-4 kinds of transition; the same emotional function always uses the same transition.
2. The duration of a transition is taken from the two shots around it and **must not eat the hold of key information**.
3. Transitions across acts belong to the Editor; adjacent acts are best done by the same Motion Designer, or two designers share one border frame.
4. Check the focal position before and after a transition against the cross-cut distance in section 2.
5. White flashes and whole-screen impact transitions count toward the <= 3 per film quota (R4).

## 7. Defaults for animation easing and rhythm (3.2, Motion Designer)

### 7.1 Easing presets (one set for the whole film, written into the world tokens)

| Use | Easing | Duration |
|---|---|---|
| Element entrance (decelerate into place) | easeOutCubic | Small elements 10-15 frames; cards, titles 15-24 frames; whole screen 24-36 frames |
| Element exit (accelerate away) | easeInCubic | 60-70% of the entrance |
| Displacement, camera move | easeInOutCubic | 45-120 frames |
| A settle with weight | easeOutBack, c1 = 0.8 / 1.0 / 1.2 / 1.4 -> overshoot of about 2% / 4% / 5% / 7% of the change | 12-18 frames |
| Slam, drop to contact | easeInCubic | 5-8 frames |
| Fade in / fade out | easeOutCubic / easeInOutCubic | 9-36 frames |

The `index.html` of Series 1 (`series1-story-v2`) has implementations of these: `eOC`, `eIOC`, `eOB` (c1 = 1.4), `pop`, `fadeWin` (a code reference, independent of form; `K.ease` in `kit/kit.js` was distilled from it).

### 7.2 Duration levels

| Level | Frames | Seconds | Used for |
|---|---|---|---|
| Instant | 2-4 | 0.07-0.13 | Flashes, contact squash, click feedback |
| Fast | 6-10 | 0.2-0.33 | Small icons, chips, exits |
| Medium | 12-18 | 0.4-0.6 | Cards, bubbles, a stamp landing |
| Slow | 24-36 | 0.8-1.2 | Titles, big type, whole-screen changes, focus shifts |
| Very slow | 45-120 | 1.5-4 | Camera moves, light changes, reveals |

World tone: hand-drawn whiteboard mostly "medium", slight bounce; flat infographic "fast" and "medium", bounce c1 = 0.8-1.2; cinematic story "slow" and "very slow", no bounce on text.

### 7.3 Holds and reading time

| Case | Rule |
|---|---|
| Key information (text card, number, the whole picture) | Still for >= 1 second after landing (R1) |
| Text on screen that the narration does not read | Hold >= 1 second + words / 3 seconds (Mandarin narration only: 1 second + characters / 5 seconds) |
| Text on screen that the narration reads | Already there 0.2 seconds before the keyword is spoken, held until at least 0.5 seconds after the sentence ends |
| Key line | 3-6 seconds |
| Ending | Still frame >= 3 seconds |
| Subtitles | Each >= 1.5 seconds |
| During a hold | Text to be read stays still; non-text elements may keep a very small secondary motion (breathing <= 0.6%, floating +/-4-8 px) |

### 7.4 Entrance, organization and detail motion

- **Stagger**: 0.3-0.6 seconds between elements of one group (measured on style B); a batch entrance gets faster (for example 9, 7, 5, 4 frames), and after everything is in place stay still for 0.5 seconds (R2).
- **Overlap**: the next element starts when the previous one is 40-60% done; inside a card the icon is 3 frames late, the title 5 frames, the shadow 2-3 frames.
- **Anticipation**: only for actions with weight, 4-6 frames before the main action, moving the opposite way by 5-10%.
- **Squash and stretch**: only for flat shapes, `sx x sy ~ 1`, squash for 2-3 frames, stretch <= 1.15; not for text or cut-outs.
- **Arcs**: a displacement over 200 px follows an arc, with the arc height 10-20% of the distance.
- **Secondary motion**: amplitude <= 1/3 of the main action; cut-out breathing 1.000->1.006 with a period of 3.5-4.5 seconds; expression change 8-12 frames.
- **Avoid marching in step**: the delay and amplitude of a group of elements each carry a deterministic +/-10% difference.
- **Rhythm within a scene** (measured on the three reference films): style A adds an element every 1-2 seconds and holds one screen for 10-20 seconds; style B about one element per second and a new large scene about every 6.5 seconds; style C at most 3 elements per screen, slow push.
- **The picture must not go "dead"**: apart from stated holds, check when the picture has no change at all for more than 4 seconds (style B), 6 seconds (style A) or 8 seconds (style C).
- **Beat sync**: only the element layer moves; a beat-pump burst is <= 4 beats at a time and <= 1 per film (R4); write the beat numbers into the timeline.

## 8. Edit priorities (2.7, 3.4, Editor)

### 8.1 Priority order by form group (the "Edit priority" row of the form card)

| Group | Priority order | What to protect first in a conflict |
|---|---|---|
| A follows the person | Emotion > story > rhythm (Murch's six criteria in the original order, see below) | Emotional holds are not cut |
| B follows the content | Legibility > rhythm > emotion | Text to be read is read through, units to be understood hold 2.5 seconds, one focal point per screen |
| C follows the interface | Legibility > rhythm | The result of each step is visible and held; the cursor and focus do not jump around |
| D follows the rhythm | Rhythm > energy > legibility | Cuts land on the beat; energy follows the bars; end-card text to be read is held long enough to be read |

"Legibility" is not among Murch's six; it means: text to be read stays on screen long enough (7.3 in section 7), the focal point is unique, and the order of reading matches the order of appearance.

**Murch's six criteria and weights (group A)**: emotion 51% > story 23% > rhythm 10% > eye trace 7% > two-dimensional plane of the screen 5% > three-dimensional space of the action 4%. In a conflict give up from the bottom; in group A, emotion yields to none of the items below it. Groups B, C, D replace the first item with the first item of the table above and use eye trace, two-dimensional plane and three-dimensional space as they are.

Our machine checks are best at the last three and worst at the first two. A fully green check wall only shows that the last three are probably fine.

### 8.2 The five editing steps

| Step | What to do | Basis | Output |
|---|---|---|---|
| 1 Rough cut, look at structure | Watch the whole film once at normal speed and first write the first-impression record (where attention wandered, where it was not understood, where it was moved); it may not be rewritten afterward | Murch item 8 | First-impression record |
| 2 Delete | First delete shots that do not advance the one-line core; then repeated information and repeated use of the same device as hero; only last consider compressing holds | Murch item 9, P4 | Deletion record |
| 3 Fine cut, work the rhythm | Set each cut by the cut table of 8.3; set holds by the intensity curve; check the distribution of shot durations | Murch items 3-5 | Cut table |
| 4 Align beat points | Important cuts land on the beat, error <= 1 frame | Murch item 5 | Cut table with beat numbers added |
| 5 Continuity and sound finish | Focal distance across cuts, character direction, element state; sound leads or lags; when the timeline changes, re-pin the whole sound-effects table | Murch items 6-7, Katz item 5, S3 | Continuity check record; notify the Composer to re-pin |

### 8.3 Cut-point positions

| Case | Cut point |
|---|---|
| Between declarative sentences | 0.15-0.4 seconds after the sentence ends |
| After an emotional sentence (group A) | 0.8-2.0 seconds after the sentence ends; for intensity >= 4 (0-5 scale) not less than 1.5 seconds |
| After the highest point of the film | 2-4 seconds |
| After a question | 1.0-1.5 seconds |
| Fast-paced information segment (style B) | About 0.1 seconds before the next sentence starts |
| List | The moment each ordinal word begins |
| Dialogue change of speaker | 0.1-0.3 seconds before the next person speaks |
| Interface state (group C) | After the result appears, hold long enough before cutting: 1-2 seconds if it only has to be seen, >= 2.5 seconds if it has to be understood |
| Beat-driven (group D, loop type of group C) | On the beat, the first beat of the bar strongest; error <= 1 frame |

A cut is attached to an anchor and not written as absolute seconds: "end of sentence n + offset", `B(bar, beat)`, "end of unit U(id)" (stage definitions, chapter 0, section 4; the check chain currently supports only sentence anchors).

### 8.4 Other rules

- Adjacent shot durations differ by >= 20%, except for deliberate regular rhythm; the shot durations in each segment have a trend (shorter in build-up segments, longer in relaxed ones).
- For two adjacent shots of the same subject, a scale difference >= 1.5x or crossing a third line; if that cannot be done, change it to a push.
- When over time: first delete shots, then repetition, and only last compress holds; **do not cut every hold evenly by a little**.
- After each round of changes, watch the whole act at normal speed, not only the changed places (Murch item 11).
- If the same check flips back and forth, stop and hand it to a human.

### 8.5 Cut table format [default]

```
Cut | Position (end of sentence n + offset) | Thought the audience moves to | Transition | Beat number | Six criteria (ok/no + note)
C07 | End of sentence 8 + 0.6s              | From self-question to conclusion | Hard cut | Bar 13 beat 1 | emotion ok, story ok, rhythm ok, eye trace no (focus jumps to the right, deliberately)
```

## 9. Sound design checklist (2.3, 2.4, 3.3, 3.5, Composer and Sound Designer)

### 9.1 2.3 Main music and beat points

- [ ] First look at the "Music role" row of the form card: group A bed; group B bed, with taking out the groove instead of a full stop; group C is the beat grid; group D is the main axis, BPM and beat grid already set at 1.7, before the picture.
- [ ] Choose the genre by world (style A low-volume piano bed, no drums; B light bed; C lyrical piano plus strings, Series 1 is 72 BPM, form: first-person monologue; brand beat 120 BPM, `sample-agent-30s`, form: launch reveal).
- [ ] Align the structure of the score with the intensity curve: in group A the biggest changes (modulation, strings in, drums in, full stop) land at the turn and the climax; in groups B, C the biggest change lands before the key step (take out the groove for 1-2 beats); in group D the drop and the reveal align (`twoclipping-000267` "The drop: a circle opens out of the button into a dark scene.").
- [ ] Fix the positions of music full stops (0-2, with reasons), and for each state what sound stays during the stop and how it comes back.
- [ ] Fit the beat grid (`tools/beats.py`) and hand it to the Director and the Editor.
- [ ] 2-3 candidate tracks, handed to the Editor at 2.7 for a forced-pairing low-resolution version (Chion item 12).
- [ ] Source: the company's licensed library first; free libraries checked track by track for license; programmatic synthesis only as a fallback.
- [ ] No music with lyrics under narration.
- [ ] Anempathetic score only in the places stated in the contract (Chion item 9).

### 9.2 2.4 Sound-effects list

- [ ] Sync-point table: a main sync point about every 15-30 seconds (in group D by bar, denser), the strongest at the highest point of the intensity curve (group A climax, groups B/C the most critical step, group D the reveal or drop), the same set of moments as the full-frame impacts (<= 3).
- [ ] Each entry of the sound-effects list: anchor (sentence + offset, or shot start + offset, or beat number), on-screen action, sound category, attack/decay/bright-dark/dry-wet, volume, duration, main/secondary.
- [ ] Recognizable actions get real Foley; camera-move whoosh, landing impact, build-up riser, light-effect sparkle (S1, S4).
- [ ] No game-prompt-sound texture (S1).
- [ ] For abstract events choose the sound by the feeling to be rendered (Chion item 10).
- [ ] Off-screen ambience establishes the space (Chion item 8).
- [ ] State how character lines are handled: off-screen, relayed by the narration, or made into a transmission voice.

### 9.3 3.3 Score and sound effects

- [ ] Pin frames precisely only after the picture timeline is basically locked (S3).
- [ ] Impact-type effect peaks align with the contact frame: 0-1 frame late, never earlier than the picture; pipeline offset and the lag of the source peak compensated from measurement (S5).
- [ ] Repeated effects: two samples alternating, decreasing volume (for example 0.40->0.27), accelerating spacing (S2).
- [ ] Effect duration equals the action duration (S4).
- [ ] Library music is edited only on bar lines, adding or removing by phrase.
- [ ] Every time the picture changes the timeline, re-pin the whole table.

### 9.4 3.5 Mix

- [ ] Overall loudness within `loudness.target +/- tol` of `spec/film.json` (default -15 +/- 1.5 LUFS), true peak <= -1.0 dBTP (`loudness.true_peak_max`).
- [ ] With narration, under each narration sentence the music is 12-15 dB below the voice; pushed down about 5 dB when narration is present (Series 1: envelope smoothing 0.25 seconds, ducking smoothing 0.5 seconds, pushed down to at most 55%; form: first-person monologue). In a music-driven film the music is the main body and the narration (if any) sits above the music.
- [ ] No loud effect on keywords (numbers, conclusions, key lines).
- [ ] Narration centered; effect panning <= +/-30%.
- [ ] During a music full stop keep ambience; no digital silence.
- [ ] Fade out over the last 2-3 seconds of the ending.
- [ ] One version with music and one without (4.3).
- [ ] State which items were measured (loudness, peak, voice-to-music difference, sync offset) and which are "to be listened to by a human" (emotion, texture, balance).

## 10. Final-review scoring sheet (4.1, Final Reviewer)

Score = **85 points of general dimensions** (scored for any form) + **15 points of form dimensions** (converted from the "Form scoring items" of the form card). The form scoring items are the same set the 1.8 script review uses (`short-script-playbook.md` 8.2); 4.1 re-scores them on the finished film.

### 10.1 Input

The form card, the one-line core, the shot contracts, the intensity-curve table, the visual components table, the finished film, a contact sheet of key frames of the whole film, a silent low-resolution version, the check-wall report, and `knowledge/judgments/` (only what applies to this film's form). The final review uses a clean context and does not read the discussions during production (Murch item 8).

### 10.2 Hard vetoes (if any one fails, send back directly without scoring)

| Code | Item | Send back to |
|---|---|---|
| H1 | Red-line content such as company names, customer names, product names or real people's names appears (accounts, window titles and notification contents in interface screenshots count too) | Screenwriter / material check |
| H2 | A number on screen has no stated basis; a synthetic case or sample interface is not labeled | Material check / Motion Designer |
| H3 | A typo in the subtitles, or subtitles and narration inconsistent (when there is narration) | Voice Director |
| H4 | The effective height of text to be read is below the limit in `spec/film.json` (subtitles `subtitle.min_px`, on-screen text `text_min_px`) | Motion Designer |
| H5 | A blank frame or a flaw in the picture (the crop edge of a cut-out showing, an element cut in half, layers misaligned) | Motion Designer |
| H6 | Picture-sound offset of a main sync point > 2 frames | Composer and Sound Designer |
| H7 | Loudness or true peak outside the range of `spec/film.json` | Composer and Sound Designer |
| H8 | Film length exceeds the hard limit | Editor |

### 10.3 Scoring dimensions (100 points in total)

Each dimension is scored 1-5; dimension score = score / 5 x weight; the total is the sum of the dimension scores.

**General dimensions (85 points)**:

| Dimension | Weight | 5 points | 3 points | 1 point | Evidence required |
|---|---|---|---|---|---|
| 1 Clear core | 35 | After watching one can state the one-line core; every shot has new information, nothing repeated; cause and effect or order is clear | The core can be stated but takes a moment; 1-2 repetitions or skipped steps | The core cannot be stated; many places not understood | Write the core as retold; list the repeated or not understood shots with frame numbers |
| 2 Rhythm | 15 | Holds are sufficient, neither rushed nor dragging; shot durations have a trend; trade-offs follow the "Edit priority" of the form card (8.1) | A few places too fast or too slow | Overall too fast (common in first versions) or overall dragging | Mark the time ranges that are too fast or too slow |
| 3 Visual structure and composition | 15 | Visual intensity peaks together with the intensity curve (group A also requires that the climax of the emotion curve is unique and at the planned position); one focal point per shot; the composition rules (safe area, headroom, look room, direction) are all kept | 1-3 places with unclear focus or composition problems; or the peak deviates from the plan | Focus generally unclear | One frame screenshot number per problem; mark the frame number of the highest point of the intensity curve |
| 4 Sound | 10 | All quantified items meet the target; sync points well distributed; a full stop, if any, is used at the most critical place; in group D the music structure aligns with the picture segments; the sound adds something to the picture | Quantified items meet the target, but the position of sync points or full stops is debatable | Voice is covered, sync is chaotic; or in group D cuts are not on the beat | Measured values; for the emotional part write "to be listened to by a human" |
| 5 Motion quality | 5 | No constant-speed displacement, no marching in step, unified easing, natural arcs, restrained exaggeration | A few mechanical places | Generally mechanical or overly bouncy | Frame numbers |
| 6 Consistency and continuity | 5 | The color script is kept; character direction, element state and style across acts are consistent; shots using HyperFrames blocks and shots made by hand look like one film | 1-2 drifts | Clearly looks made by several people | Mark the drifts on the contact sheet |

**Form dimension (15 points)**: score item by item by the "Form scoring items" of the form card (4-6 items, each 0 / 1 / 2 points); form dimension score = form item score / form item full score x 15. Example: `concept-explainer` with 5 items getting 8 / 10, form dimension = 12 points. An item marked as a veto in the form card is also a veto at 4.1. If the form card has no scoring items yet, write "form card gives no scoring items", do not score the form dimension, convert the total from the 85 points of general dimensions to 100, and state this on the G3 sign-off sheet.

The two dimensions of v0.2, "core and emotion 30, story clarity 20", were split: the half that differs by form (emotion, climax) moved into the form dimension, and the half independent of form (the core can be stated, every shot has new information) was merged into "Clear core".

**Release line** [default]:
- Pass (enter the 4.2 screening): total >= 75; Clear core >= 4 points; the other general dimensions all >= 3 points; form items >= 70% of full score; no veto item of the form card.
- Clear core <= 3: send back to the Director; if the problem lies in the script, the Director raises it to the human at the gate to decide whether to return to stage 1.
- Form items < 70% of full score, or a veto item of the form card scoring 0: send back to the Director; when the problem is that the form itself is unsuitable, raise it to the human at G3 to decide whether to return to G0.
- Another general dimension below 3: send back by who owns the problem.
- When the rounds of sending back are used up: stop at the Sign-off gate and hand it to the human.

### 10.4 Cross-check with the aesthetic rules

While scoring, also go through the video-shotcraft aesthetic rules one by one, outputting `code ok`, `code no (frame number)` or `code not applicable`; only go through those that apply to this film's form (the "Applies to forms" column of `../judgments/shotcraft-rules.md`; for example Q7, Q8 apply only to `launch-reveal` and the like). Correspondence: rhythm R1-R4 to dimension 2; texture, camera, composition Q1-Q11 to dimensions 3, 5; sound S1-S5 to dimension 4; copy C1-C3 to dimension 1; process P1-P4 to dimensions 1, 6.

### 10.5 Send-back format

```
Send back: <role>: <dimension or rule code>: <frame number or time>: <evidence>: <suggestion>
Example (fictional): Send back: Motion Designer: Q11: f2134 (71.1s): the basis note measures 26px, below text_min_px: raise it above the limit, or delete this line
Example (fictional, group A): Send back: Editor: dimension 2 rhythm: end of sentence 11: cut only 0.2 seconds after the sentence, the intensity-2 low is not held: hold 0.8 seconds after the sentence and shift everything after it
Example (fictional, group C): Send back: Editor: form item "2.5-second rule": f0630-f0690 (21.0-23.0s): "Environment ready" holds only 2.0 seconds: hold >= 2.5 seconds after the result appears, shorten the previous step by 0.5 seconds
```

## 11. Quick reference by agent

| Agent | Stage | Manual sections first | Then which items of which notes |
|---|---|---|---|
| Director | 2.1 | 3 (first 3.0 to choose the curve) | "Curve" of the form card; Block items 2, 10; Murch item 4; group A also the value change in the screenwriting playbook |
| Director | 2.5 | 4, 5, 6 | The recipe table of the form card; `../shots/_router.md` (intent x form group); GOTS items 1, 6, 8-10; Katz items 3, 4, 6, 9, 10; Chion items 2, 8 |
| Art Director | 2.2 | 2 | Block items 3, 5-7; GOTS item 5 (horizon); T&J items 9, 11, 12 |
| Art Director | 3.6 | 2, item 7 of 10 | Block items 6, 7: sample frames by act against the color script, average hue and brightness deviation within +/-10% (stated contrasts excepted); add a scene light-color overlay layer between figure and background to unify color temperature |
| Composer and Sound Designer | 2.3, 2.4, 3.3, 3.5 | 9 | "Music role" of the form card; all of Chion; Murch item 5 |
| Motion Designer | 2.6 | 4, 2 | GOTS items 2-4; Katz item 2; T&J item 3 (silhouette check) |
| Motion Designer | 3.2 | 5, 7 | All of T&J; GOTS items 8, 9, 11; Katz items 3, 5 |
| Editor | 2.7 | 8, step 1 | Murch item 8; Katz items 1, 7; Chion item 12 |
| Editor | 3.4 | 6, 8 (first 8.1 to choose the priority order) | "Edit priority" of the form card; all of Murch (group A in the original order); Katz items 5, 9; GOTS items 6, 7 |
| Final Reviewer | 4.1 | 10 | "Form scoring items" of the form card; the checklists at the end of each note (use only entries that apply to this film's form) |

## 12. How to record a deliberate violation; what does not apply

### 12.1 Record format

Write it in the film notes:

```
Violation: <manual section number or rule code> <original rule>
Location: <shot number or time>
Why: <one sentence>
Approved by: <Director / human at some gate>
```

Example: `Violation: 2 Focus, focal distance across a cut <= 384px | Location: C12 (72-hour decay -> not applied) | Why: the focus jumps to the opposite side to mean "a different thought" | Approved by: Director`

### 12.2 What in the six books does not apply to us (summary)

| Content | Why | Our substitute |
|---|---|---|
| Lens focal length, aperture, focus, exposure, equipment | There is no real camera | Layered scaling, parallax factors, layer blur |
| On-set lighting | There are no lights | Gradients, vignettes, overlay layers; light direction of figure and background kept consistent |
| Actor blocking, performance, lip sync | There are no actors, and cut-outs do not move their mouths | Position, size, layering, entrance order, expression change; lines by off-screen voice or relayed by the narration |
| Choosing and building locations | There is no set | Background assets plus a level diagram |
| Shooting coverage, picking the best of several takes | The picture is drawn directly on the timeline | Alternative recipe cards; two versions of key shots |
| Hand-drawn in-betweens, coloring | Animation is computed by code | Easing functions, programmatic simulation |
| Cinema multichannel, big-screen scale | We play on laptops, in meeting rooms and on phones | Stereo; check legibility in a 480 px small window |
| The books' analyses of specific films | Not checked one by one | Not cited |
