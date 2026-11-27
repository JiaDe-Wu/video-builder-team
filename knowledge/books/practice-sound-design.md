---
title: "Practical sound design rules: which sound for which on-screen event, levels, density, alignment, mixing and mastering (kit/sfx and the CC0 sound library, taken from three open-source repositories)"
date: 2026-11-01T18:58:57+08:00
lastmod: 2026-11-01T18:58:57+08:00
tags: [ai-dlc, reference]
status: draft
---

# Practical sound design rules (practice-sound-design)

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: collected from the sound parts of the three repositories claude-motion, teardown and motion-graphics, rewritten for our 4 form groups and for with/without narration; for the 9 places where they conflict with our existing rules, a recommendation each; numbers come from the originals and from measurements made on `kit/sfx` for this note |

**Who reads this note**: mainly the Composer and Sound Designer (2.4, 3.3, 3.5); the Editor (3.4), technical QA (3.7) and the final review (4.1) use it when checking sync and loudness. For the concepts of the picture-sound relation and the "why", see `craft-playbook.md` section 9; this note covers only "what to put, how loud, on which frame, how to measure".

**Marker conventions**: [CM] = whaleyxbt/claude-motion (`.claude/skills/sound-design/SKILL.md`, `sfx/`, commit e627941); [TD] = elvarofficial/teardown (the Sound section of `SKILL.md`, `sfx/`, commit a91262a); [MG] = Barty-Bart/motion-graphics (`skills/sound-effects/`, commit 3d83d98); [ours] = existing rules (`craft-playbook.md` section 9, `../judgments/shotcraft-rules.md` S1-S5); [measured] = measured on `kit/sfx` on 2026-11-01, commands and files in section 9. All three repositories are MIT, and the sound files are CC0 (`assets/sfx/SOURCES.md`).

## 1. What the three repositories say, and what cannot be copied

| Repository | Method | Target film | Mastering |
|---|---|---|---|
| [CM] | All sound synthesized in Python (click, pop, whoosh, riser, impact, pad ...); the cue sheet reads the same `timeline.json` as the picture | Short motion films without narration; the example is 22 seconds with 128 sounds | -14 LUFS, WAV true peak <= -2 dBFS (headroom for AAC) |
| [TD] | The same engine, plus 12 CC0 recorded samples (keyboard, room tone) and a lo-fi bed (e-piano, bass, soft drums) | Mechanical-structure explainers (engine, wind beast) | Same as [CM] |
| [MG] | **No synthesis**, recordings only; 109 CC0 files sorted into 12 categories; librosa measures the music beats and checks them; one sound per cue; at the end it gives the human 5 time points to listen to on headphones | Motion films for YouTube / Reels | -16 LUFS, MP4 true peak < -4 dBFS |

What cannot be copied: all three are 10-60 second films **without narration**; ours are 1-5 minute internal films, most of groups A and B have narration, and they are projected in meeting rooms. So levels and density are written separately for "with narration / without narration" (section 4), and panning, loudness and ducking follow ours (section 8).

One point on which all three agree: the agent cannot hear. What can be quantified (moments, offsets, level differences, loudness, true peak, density) is guaranteed to meet the target; whether it sounds good is written as "to be listened to by a human". The practice of [MG] is worth following: at delivery, list the 5 riskiest points for a human to listen to on headphones (the largest offset, long sounds such as typing and risers, the reveal hit).

## 2. Ten rules at a glance

| # | Rule | Number | Source | Versus ours |
|---|---|---|---|---|
| 1 | **Accent, do not narrate**: not every action needs a sound; continuous motion (drift, grain, rotation, breathing scale, slow push) is silent | - | [CM] "Accent, don't narrate"; [TD] "Accent, never narrate" | Consistent (2.4 "one light sound when an element appears, quiet the rest of the time") |
| 2 | **Take moments only from anchors**, never write seconds; an offset from an anchor may be written (`tl.M("reveal") + 0.05`) | - | [CM] "`t` always comes from `tl`, never a typed number" | Consistent (S3, the four kinds of anchor) |
| 3 | **One key**: pitched sounds (synthesized chime, blip, pop, bed chords) are all in the same key; pitch rises with progress and resolves at the landing point | - | [CM]; its own example breaks it (bed in D major, pop and chime of scene 3 in C major), and the original says "Don't copy that" | New. Recorded samples (ding, Kenney confirmation) have their own pitch and are not guaranteed to be in key: for accents that must be in key use synthesized `chime(freqs)` |
| 4 | **One big riser and one impact per film** | 1 + 1 | [CM] | Does not contradict "full-frame impacts <= 3" [ours]: 1 within 60 seconds; at most 2-3 in 2-5 minutes, all placed at the highest moments of the intensity curve |
| 5 | **Align by peak**: for impacts, pops and clicks, put the loudest point on the event frame (0-1 frame late, never earlier than the picture); the loudest point of a whoosh lands on the cut; the peak (or end) of a riser lands on the hit | The peak of an impact in the library is 0.004-3.05 seconds from the file start | [ours] 9.3, S5; [MG] whoosh "starts 2 frames early", riser "ends on the next hit"; [CM] riser "end exactly on the hit" | Measurement in section 5: placed by start, `impact/fs-177242` would be 3.05 seconds (92 frames) late |
| 6 | **Make repeats vary**: change take, raise pitch step by step, lower volume, sweep the pan | Example: 5 list items, +2 semitones per item, 0.30 -> 0.20 | [CM] "raise pitch across a sequence"; [MG] "Vary takes within a category" | Consistent (S2: two samples alternating, 0.40 -> 0.27, accelerating spacing) |
| 7 | **Set levels by measurement, not by volume factors** (see section 4) | With narration: music 12-15 dB below the narration; without: bed 6-8 LU below the SFX lane | [ours]; [CM] example measured 7.9 LU; [MG] music about 12 dB below the SFX | The factors of [CM] (hero 0.25-0.35, support 0.08-0.2, pad about 0.03) hold only for its synthesizer; with a recorded library they must be re-measured |
| 8 | **Narrow panning** | <= +/-0.3 | [ours] 9.4; [CM] uses -1...+1 following the screen position | Conflict, ours is kept (a meeting-room speaker may sound on one side only); `kit/sfx` clamps to +/-0.3 by default |
| 9 | **Density by group** (section 3) | About 0.4 per second with narration; about 3 per second for a motion film without narration | [measured] `vdlc-hf-flat` 26 in 63.6 seconds; [CM] example 66 independent events in 22 seconds | New |
| 10 | **Master once, and measure the file that will be sent out** | WAV -2 dBTP; MP4 <= -1 dBTP | [CM] -2 dBFS for AAC; [MG] "Measure the exported MP4" | Partly in conflict (section 6) |

## 3. On-screen event -> sound category (category names of the library)

The volume is the starting gain of `Mix.sample()` (the file peaks in the library are mostly between -3 and 0 dBFS); in the end the measurement in section 4 decides.

| On-screen event | Category | How to place it | Starting gain | Source |
|---|---|---|---|---|
| A card, badge or label appears | `pop` | `align="peak"` on the appearance frame | 0.2-0.3 | [MG] appear->pop; [CM] |
| List items appear one after another | `pop`, `pick("pop", i)` to change take, `pitch=2*i` | peak | Start at 0.30, -0.025 per item | [CM] [MG], S2 |
| Click, button, switch | `click` (for a switch use the `toggle` take) | peak | 0.22-0.30 | [MG] click |
| Hover, small interaction | `tick`, `ui-blip` | peak | 0.10-0.15 (original: "very quiet") | [MG] |
| Typing | `typing` recording with `mix.loop(start, end, ...)`; or synthesized `mix.typing(start, end, characters)` with one stroke per character | start | 0.2-0.25 ([MG] -8 dB) | [MG] [TD] recording; [CM] synthesized |
| Camera move, slide-in, transition | `whoosh`, `transition` | Peak on the cut (measured: the attack is about 1.3 frames before the cut) | 0.25-0.32 ([MG] -4 dB) | [MG] [CM] |
| Success, done | `ding`; to be in key use synthesized `chime` | start | 0.15-0.22 | [MG] success->pop/ding |
| Error, technical feel | `glitch` | peak | 0.15-0.2 | [MG] error_or_tech |
| Build-up, tension | `riser`, one big one per film | Peak or end on the hit | 0.3 | [CM] [MG] |
| The strongest hit of a reveal or a number landing | `impact`, once per film (<= 3 for a long film) | peak, 0-1 frame late | 0.35 | [CM] [MG] [ours] |
| Number rolling | `tick` in rapid succession, spacing tightening, volume 0.10 -> 0.18 | peak | - | [ours] Chion example 2 |
| A line being drawn by hand | Synthesized `scratch(seconds)` | start | 0.12 | [CM] |
| Sense of space of the scene, during a full stop | `ambience` room tone, `bus="amb"` | `mix.loop` over the whole span | Keep the amb lane 12-16 LU below the SFX lane | [MG] bed; [ours] keep ambience during a full stop |
| Drift, grain, rotation, breathing, slow push | Silent | - | - | [CM] [TD] |

**By group** ([measured] numbers were measured; [suggested] are interpolations not verified on a finished film):

| Group | Main driver | SFX density | Main sync point | Watch for |
|---|---|---|---|---|
| A follows the person | Narration, dialogue | 0.2-0.5 per second ([measured] first-person monologue in `vdlc-hf-flat`: 0.41 per second) | One every 15-30 seconds [ours], the strongest at the climax | Mostly Foley (typing, paper, light); no loud sound on keywords; leave room tone during a full stop |
| B follows the content | Narration or on-screen text | One light sound per new block of information, about 0.5-1 per second [suggested] | The landing of the most important number | No full stop; take the groove out for one beat (form card "Music role") |
| C follows the interface | Interface actions + beat | One sound per action result, about 1-3 per second [suggested] | The key step | Most Foley (click, typing, pop, ding, S4); with a beat grid the actions land on the beat (`tl.B`) |
| D follows the rhythm | Music beat | One event per beat, up to about 3 per second ([measured] example of [CM] 3.0 per second, at most 12 in a 1-second window) | The reveal or the drop | Music is the main axis; separate layers with pitch and by muting that beat, to avoid a "machine gun" (S2) |

## 4. Levels: with and without narration

**With narration** (most of groups A and B, TTS)

- Priority: narration > SFX > music [MG].
- Music 12-15 dB below the narration [ours], and pushed down another ~5 dB while the narration is present [ours]. How `kit/sfx` measures it: look only at the 400 ms blocks where the narration is sounding (blocks where the instantaneous narration loudness is above its overall loudness -10 LU), compute LUFS for both lanes with K-weighting and subtract; `mix.duck("music")` uses the Series 1 parameters (envelope smoothing 0.25 seconds, ducking smoothing 0.5 seconds, pushed down to at most 55% = -5.2 dB), and `mix.balance(13)` sets the music 13 dB under the narration.
- [measured] 21 narration sentences of `series1-story-v2` (116.6 seconds; Mandarin narration only: 399 Chinese characters excluding punctuation, about 4.2 characters/second; median gap between sentences 0.73 seconds) + an arpeggio bed from `sound_kit`, with the `starter/tools/sound.py` template: music 13.0 dB below the narration, overall -15.0 LUFS, true peak -2.0 dBTP, limiting pushed down at most 2.8 dB.
- Put SFX in the gaps between sentences or the pauses inside sentences, and not on keywords (numbers, conclusions, key lines) [ours]; the median gap in Series 1 is 0.73 seconds, enough for an accent of up to 0.3 seconds.
- [MG] writes "music about 12 dB below the SFX, and while narration is present the music ducks another 8-12 dB". Conflict: our 12-15 dB is the difference between narration and music, with another 5 dB on top; its 8-12 dB is the ducking amount. Recommendation: keep ours (verified on the two Series 1 films) and do not add its ducking amount.

**Without narration** (group D, part of group C)

- Bed 6-8 LU below the SFX lane (`mix.balance(6~8, bus="music", ref="sfx")`). Basis: the 22-second example of [CM], pad lane -30.5 LUFS, SFX lane -22.6 LUFS, a difference of 7.9 LU (before mixing, [measured]); [MG] "music bed sits around -12 dB under the SFX" is a volume factor, not a measurement.
- [measured] The 25-second demo film of this note: the bed used the `sound_kit` pad with gain 0.05 (less than half the default 0.12), and measured **10.9-12.3 LU louder** than the SFX lane, which covered the clicks; after it was changed to 6 LU lower, each click became visible on the waveform. The `sound_kit` pad goes through the strings bus with a reverb of 0.42 and is louder than it looks; always measure once when using it as a bed.
- Too sparse a film cannot reach the loudness: the demo film with 33 sounds in 25 seconds reached only -16.2 LUFS after limiting at the 6 dB ceiling (target -15 +/- 1.5, within range). The remedy of [CM]: add continuous sounds (bed, room tone, long tails) rather than squashing harder. `kit/sfx` handles it this way: when the loudest hit would have to be pushed down by more than 6 dB to be loud enough, it stops at the lower loudness and prints a warning.
- Room tone can also compete with clicks: the peak of `ambience/fs-329533` is 24.4 dB above its loudness, and in the demo film it drowned 3 clicks with its bumps (the sync check read them as 85-91 ms early and 129 ms late); after changing to `fs-329569` (18.5 dB) with gain 0.5, and changing the switch to the toggle take (the former tick was only 10 ms), it disappeared.

## 5. Alignment and the sync check

**Placing** (`Mix.sample(t, name, gain, align=...)`)

- `align="peak"`: impacts, pops, clicks, whooshes. The `tags.peak_s` of each library file records the peak position: `impact/fs-177242-cinematic-impact` 3.05 seconds, `impact/fs-347561-micheal-bay-hit` 1.65 seconds (both have their own build-up, do not stack them with a riser), `whoosh/fs-264777-swoosh` 3.58 seconds, `riser/kit-...` 1.95 seconds (file length 2.01 seconds). Placed by start they would be that late.
- `align="end"`: the end of a riser lands on the hit ([CM] [MG]). [measured] The peak of the riser in the default kit is 58 ms before its end; with end alignment its loudest point is 45 ms before the hit and the sync check reads EARLY; changed to `align="peak"`, the offset at the hit is +17 ms (deliberately half a frame late). For a riser, first look at how far `peak_s` is from the file length and then choose the alignment.
- `align="start"`: for sounds whose start is the event, such as typing, room tone and ding.
- Impact-type sounds are deliberately placed 0-1 frame late: `tl.M("reveal") + 0.5 * tl.frame` [ours] 9.3.

**Checks** (`node <video-dlc>/checks/wave.mjs <file> --project .`)

1. Waveform plot: coral vertical lines = markers, blue = starts of narration sentences, white lines at the top = bar lines, yellow lines at the bottom = SFX landing points. Transients should sit on a line or slightly after; landing between two lines means seconds were hard-coded or the WAV is stale [CM] [TD]. For a long film use `--from --to` to look at one section (at 1800 pixels for 300 seconds, 1 pixel = 0.17 seconds, so frames cannot be seen).
2. Sync table: for each marker that has a sound, find the loudest point and its attack from 100 ms before to 150 ms after, and print the offset (milliseconds, frames). **Measure on the SFX lane alone** (`make_sound.py --stems` writes `<output>.sfx.wav`): [measured] on the SFX lane of the demo film, 15 markers placed by peak were all within +/-1 ms (the +17 ms of the reveal is a deliberate half frame late); the 3 placed by start (typing, ding, synthesized chime) have peaks 7-127 ms late, which is the file's own attack. On the full mix the same placement reads an "offset" of 85-129 ms at 3 clicks, because the bumps of the room tone stole the peak.
3. Verdict: a peak offset of -1 to +1 frames counts as aligned (0 to +1 frames for impact types); a main sync point off by more than 2 frames is a hard veto H6 of the final review [ours].
4. Finally measure once more on the final MP4: the audio-track offset of the render pipeline must be measured (S5). The offset of the native HyperFrames pipeline has **not yet been measured**.

**Beat matching** (groups C and D): [MG] puts large motions on the beat, changing the animation where it can and otherwise moving the start of the music, and reports the error of each cut in ms; it warns that librosa often locks onto the off-beat, so check with the kick drum below 120 Hz. We use `tools/beats.py` (not librosa): [measured] on synthesized pieces of known tempo, the original integer-frame period was off by 1.6-4.1% (120 -> 117.9, 96 -> 100.0, 140 -> 142.2 BPM); after changing to a comb search it was off by 0.02-0.1% (119.9, 96.0, 139.9), and beat 1 of bar 1 was off by 0-18 ms. A BPM off by a factor of two and locking on the off-beat still need a human to check the waveform plot.

## 6. Mixing and mastering

| Item | Rule | Basis |
|---|---|---|
| Overall loudness | `loudness.target +/- tol` of `spec/film.json` (default -15 +/- 1.5 LUFS) | [ours]; the -14 of [CM] [TD] and the -16 of [MG] are not adopted |
| WAV true peak | <= `true_peak_max - 1` (default -2 dBTP), leaving headroom for AAC encoding | Reason of [CM]; [measured] after AAC 192k encoding the true peak rises by 0.3 dB (demo film -2.0 -> -1.7) to 1.2 dB (example of [CM] -2.0 -> -0.8, which exceeds -1) |
| True peak of the final film | MP4 <= -1.0 dBTP; for films with dense transients lower the WAV ceiling to -3 (`--ceiling -3`) | [MG] "Measure the exported MP4"; our check now measures only `assets/mix.wav` and cannot see the value after AAC |
| Limiting | A look-ahead limiter that watches the true-peak envelope (3 ms look-ahead, 80 ms release), pushing down at most 6 dB; no tanh soft clipping | [CM] uses tanh to drive its search, and above a drive of 2 the narration distorts (a judgment, not measured); [measured] `kit/sfx` ran the original example of [CM]: -14.1 LUFS, -2.0 dBTP, LRA 5.0, against the original engine -14.0, -2.2, LRA 5.0 |
| Master only once | If `kit/sfx` did the mastering, do not run it through the `loudnorm` of `build.sh` again | [measured] the demo film at -16.2 LUFS, LRA 7.9, after one pass of `loudnorm=I=-15:TP=-1.5` became -14.3 LUFS, LRA 5.9, true peak -1.2: dynamics were squeezed by 2 LU and the loudness overshot the target |
| Mono | Measure the loudness and true peak of a mono downmix once | [MG]; `wave.mjs` prints it every time |
| Ending | The music fades out over the last 2-3 seconds (done in the cue sheet); mastering only adds 0.25 seconds as a pop guard | [ours] 9.4; [CM] |
| Two versions | One with music and one without (4.3): `--stems` writes every bus | [ours] |

## 7. How to pick a take from the library

- `python3 -m sfx --library [category]` lists, for each take, the length in seconds, whether it belongs to the default kit, whether it has a game timbre, its status and its author. `mix.pick("pop", i)` takes the i-th: the default kit comes first, cycling; it skips `deprecated`, files marked defective and game timbres.
- 18 game-timbre files (Kenney Digital Audio, Sci-fi Sounds) are not used by default (S1, general); `worlds` is left empty.
- 42 files decode to a true peak >= 0 dBFS (the original author says peaks are normalized to -3 dBFS, not entirely correct); `kit/sfx` mixes in floating point without clipping; when putting them directly into a HyperFrames `<audio>`, set `data-volume` <= 0.5. `pop/kenney-interface-maximize-002` has a +10 dBFS spike at the tail, and `pick()` skips it.
- The library holds OGG previews ([MG] "compressed previews"). When a close-up sound such as the reveal hit is not good enough, go to Freesound / Kenney by `license.url`, download the original file, put it into the project, and trim and level it the same way.
- **Recording or synthesis**: a conflict. [MG] "Never synthesize music or sound effects in code"; [CM] [TD] synthesize everything; [ours] licensed tracks first, synthesis as the fallback, Foley before decorative sounds (S4). Recommendation: use the recorded library for Foley and interface sounds; accents that must be in key (chime, blip) and the tick sequence of a number roll may be synthesized; for the bed use a licensed track or `sound_kit`. Synthesized sound tends to sound electronic (risk no. 3 of the approach evaluation), so use it little in narrative films.
- Sounds and tracks from Mixkit do not go into the repository (the license does not allow including them in tools or templates); download them into the project when needed and write the source and license into `docs/3.3`.

## 8. Conflicts with our existing rules, and recommendations

| # | Item | Theirs | Ours | Recommendation |
|---|---|---|---|---|
| 1 | Loudness target | -14 [CM] [TD], -16 [MG] | -15 +/- 1.5 (`film.json`) | Keep ours |
| 2 | True peak | WAV -2 dBFS [CM]; MP4 < -4 dBFS [MG] | `mix.wav` <= -1.0 dBTP | WAV -2, MP4 <= -1; add an item "measure the final MP4" to the check chain (M2) |
| 3 | Panning | -1...+1 following the screen position [CM] | <= +/-0.3 | Keep ours |
| 4 | Music under narration | Ducking 8-12 dB [MG] | 12-15 dB lower, then another ~5 dB | Keep ours |
| 5 | Bed without narration | Factor 0.03 [CM]; -12 dB [MG] | Not written | New: 6-8 LU below the SFX lane (measured value) |
| 6 | Recording or synthesis | No synthesis [MG]; all synthesis [CM] [TD] | Licensed tracks first, synthesis as the fallback | See section 7 |
| 7 | Number of mastering passes | One | `build.sh` always runs `loudnorm` again | For projects mastered with `kit/sfx`, `build.sh` skips `loudnorm` (needs a change to `starter/tools/build.sh`, not made this time) |
| 8 | Which file to measure | The final MP4 [MG] | `assets/mix.wav` | Measure both; judge H7 by the MP4 |
| 9 | Number of impacts | One [CM] | Full-frame impacts <= 3 | 1 within 60 seconds, <= 3 for long films |

## 9. Tools and commands

| To do | Command |
|---|---|
| Render the sound of this film (in a project) | `python3 tools/make_sound.py` (runs `tools/sound.py`, writes `assets/mix_raw.wav` and `build/cues.json`); `--stems` also writes every bus |
| Not in a project | `PYTHONPATH=<video-dlc>/kit python3 -m sfx cue.py --timeline t.json --marks m.json --out x.wav` |
| List synthesizers / the sound library | `python3 -m sfx --list` / `python3 -m sfx --library pop` |
| Anchors | `tl.S(id)`, `tl.E(id)`, `tl.D(id)` (`tools/timeline.json`); `tl.M("name")` (`tools/marks.json`); `tl.B(bar, beat)` (`tools/beats.json`); `tl.U(id)` |
| Beat timing | `python3 tools/beats.py <track> [--at seconds] [--offset seconds]` -> `tools/beats.json` (`bpm`, `start`, `beats_per_bar`, `sections`, `drop`) |
| Waveform, loudness, sync | `node <video-dlc>/checks/wave.mjs assets/mix.wav --project .`; for the final film `node ... renders/x.mp4 --project .`; for one section `--from 18 --to 21` |
| Asset register | `python3 <video-dlc>/tools/assets.py list --type sfx`; acceptance is done only by a human with `accept` |

The measurement files of this note (not in the repository): the cue sheet and anchors of the demo film are in the task's temporary directory `sound/showcase_proj/tools/`, the film is `sound/showcase.wav` and the waveform is `sound/showcase_wave.png`.

## 10. Not yet verified

- The SFX densities of groups B and C are interpolations, with no data from finished films.
- The audio-track offset of the native HyperFrames render pipeline has not been measured (S5).
- The demo film is a synthetic timeline; its texture, balance and mood are **to be listened to by a human**.
- The take selection from the recorded library (which pop suits which world) has only starting values by category, and nobody has listened to it.
