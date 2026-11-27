---
title: "assets/sfx: sources, processing, measured problems and per-file list of the CC0 sound-effects library"
date: 2026-11-01T18:57:16+08:00
lastmod: 2026-11-01T18:57:16+08:00
tags: [ai-dlc, reference]
status: draft
---

# assets/sfx: sources of the CC0 sound-effects library

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version: copied 109 CC0 files (including the 6 of the default kit) from the sound-effects skill of Barty-Bart/motion-graphics; dropped the 12 files that are byte-identical to teardown `sfx/samples/`; registered them in `assets/manifest.json` (`type: sfx`, all `draft`) |

## Where the files come from

- **All files** come from [Barty-Bart/motion-graphics](https://github.com/Barty-Bart/motion-graphics) `skills/sound-effects/sfx/`, commit `3d83d987d658601d8a1269eb691622bdcd427335` (2026-10-13). The repository code is MIT; according to the author's `LICENSES.md` the sound files are all **CC0 1.0**:
  - Freesound sounds: the author states "only sounds whose page shows CC0 were used, verified per sound on 12 Oct 2026". The files are Freesound HQ previews (not the original uploads).
  - Kenney sounds: five packs (Interface Sounds, UI Audio, Digital Audio, Impact Sounds, Sci-fi Sounds); the License.txt of each pack says CC0.
- **The 12 teardown samples** ([elvarofficial/teardown](https://github.com/elvarofficial/teardown) `sfx/samples/`, commit `a91262ac1109051e014662d42ecb0b7bc1f113b1`) are byte-identical to files above (md5 match), so they are not copied twice. The "Notes" column below marks them "same file as the teardown sample". The teardown `SOURCES.md` says that on 2026-10-18 it checked these 12 Freesound pages again, page by page, and found CC0.
- **Processing done by the original author** (from motion-graphics `LICENSES.md`): leading silence removed; length capped at 4 seconds (riser 6 seconds, ambience 20 seconds with 1-second fades at both ends); single sound effects peak-normalised to -3 dBFS, ambience normalised to -35 LUFS; converted to 48 kHz WAV, then silence below -60 dB removed from the tail and encoded as OGG Vorbis (q4, ambience q3); files whose two channels are identical are stored as mono.
- **Not copied**: the typing sound of the default kit (Mixkit #1392), the 40 Mixkit `runtime` entries in the manifest, and the Mixkit tracks recommended in `MUSIC.md`. The Mixkit license allows use in videos but not redistribution on their own and not inclusion in tools or templates, so they are not in the repository.

## What we measured (`tools/assets.py check --type sfx` and `kit/sfx/library.py`, 2026-11-01)

- 109 files, 184.6 seconds in total; 6 of them are the default kit chosen by the original author (file names start with `kit-`, `tags.kit: true`).
- By category: ambience 3, click 9, ding 9, glitch 7, impact 12, pop 16, riser 13, tick 4, transition 12, typing 5, ui-blip 11, whoosh 8.
- By source: freesound 56, kenney-digital-audio 13, kenney-impact-sounds 4, kenney-interface-sounds 27, kenney-sci-fi-sounds 5, kenney-ui-audio 4.
- **42 files have a true peak >= 0 dBFS** (they fail the automatic `clip` check): the author's "peak normalised to -3 dBFS" does not hold for every file; decoded to float, many sit around 0 dBFS. kit/sfx mixes in float and then multiplies by the volume (usually 0.1-0.35), so it does not clip; when a file goes straight into a HyperFrames `<audio>`, keep `data-volume` below 0.5.
- **1 file has a defect**: `pop/kenney-interface-maximize-002.ogg` decodes with a spike of +/-3.2 (+10 dBFS) in the last 2 milliseconds, an OGG tail problem. It is recorded in `tags.defect`; `pick()` skips it; the default 10 ms fade-out of `Mix.sample()` also suppresses it; do not put the file into HyperFrames as it is.
- **18 game-style tones**: Kenney Digital Audio (phaserUp, powerUp, pepSound, threeTone, twoTone) and Sci-fi Sounds (computerNoise, lowFrequency_explosion). Under aesthetic rule S1 "no game tones", they have `tags.tone: game` and empty `worlds`, and `pick()` does not choose them by default; give a reason if you use one.
- Peak positions differ a lot, so **aligning by peak is more reliable than aligning by start**: `tags.peak_s` is the number of seconds from the file start to the loudest point, e.g. `impact/fs-177242-cinematic-impact` at 3.05 seconds, `whoosh/fs-264777-swoosh` at 3.58 seconds (placed by start it would land more than 90 frames late), `riser/kit-...` at 1.95 seconds (the file is 2.01 seconds). `tags.attack_ms` is the number of milliseconds to reach the peak minus 20 dB.
- The peaks of the three ambience files are 18.5-24.4 dB above their loudness (`fs-329533` has a 24.4 dB bump), so next to a click sound they read as transients; use `fs-329569` (18.5 dB) first.

## Worlds and status

- `worlds` holds initial values (given per category; a person can change them): whoosh, transition, riser, impact, click, tick, pop, ding and typing get all six worlds; glitch gets brand-beat, flat-infographic and launch-keynote; ui-blip (Kenney UI rollover) also gets whiteboard-doodle; ambience gets cinematic-story and realistic-drama; game tones stay empty.
- All are `status: draft`. Only a person accepts: `python3 tools/assets.py accept <ID...> --by <name>`.
- File paths are recorded relative to `assets/` (`sfx/<category>/<file>`), so the repository works wherever it is moved.

## Usage

```
PYTHONPATH=<video-dlc>/kit python3 -m sfx --library [category]     # lists: id, seconds, default kit or not, game tone, status, author
```

In a cue sheet: `mix.sample(tl.M("reveal"), mix.pick("impact", 0), 0.35, align="peak")`; `pick(category, i)` takes the i-th take (default kit first, wrapping around); change the take when sounds repeat. Rules are in `knowledge/books/practice-sound-design.md`.

## All files

All licenses are CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/); attribution is optional; the table names the author as the original author does.

| File | Category | Seconds | Author | Source | License | Notes |
|---|---|---|---|---|---|---|
| `ambience/fs-329533-room-tone-in-an-apartment-livi.ogg` | ambience | 17.31 | leonelmail | https://freesound.org/people/leonelmail/sounds/329533/ | CC0 | same file as the teardown sample; peak 14.007 s |
| `ambience/fs-329569-roomtone-bedroom-yew.ogg` | ambience | 20.0 | leonelmail | https://freesound.org/people/leonelmail/sounds/329569/ | CC0 | same file as the teardown sample; peak 4.204 s |
| `ambience/fs-426767-apartment-room-tone-wav.ogg` | ambience | 20.0 | cMilan | https://freesound.org/people/cMilan/sounds/426767/ | CC0 | same file as the teardown sample; peak 18.868 s |
| `click/kit-fs-671105-classic-click.ogg` | click | 0.09 | adh.dreaming | https://freesound.org/people/adh.dreaming/sounds/671105/ | CC0 | default kit: "Classic Click"; peak 0.002 s |
| `click/fs788933.ogg` | click | 0.12 | Mediasaur | https://freesound.org/people/Mediasaur/sounds/788933/ | CC0 | peak 0.005 s |
| `click/kenney-interface-click-001.ogg` | click | 0.1 | Kenney | https://kenney.nl/assets/interface-sounds | CC0 | original file kenney_interface-sounds.zip -> Audio/click_001.ogg; peak 0.001 s |
| `click/kenney-interface-select-001.ogg` | click | 0.04 | Kenney | https://kenney.nl/assets/interface-sounds | CC0 | original file kenney_interface-sounds.zip -> Audio/select_001.ogg; peak 0.002 s |
| `click/kenney-interface-select-002.ogg` | click | 0.04 | Kenney | https://kenney.nl/assets/interface-sounds | CC0 | original file kenney_interface-sounds.zip -> Audio/select_002.ogg; peak 0.001 s |
| `click/kenney-interface-select-003.ogg` | click | 0.21 | Kenney | https://kenney.nl/assets/interface-sounds | CC0 | original file kenney_interface-sounds.zip -> Audio/select_003.ogg; peak 0.009 s |
| `click/kenney-interface-tick-001.ogg` | click | 0.01 | Kenney | https://kenney.nl/assets/interface-sounds | CC0 | original file kenney_interface-sounds.zip -> Audio/tick_001.ogg; peak 0.001 s |
| `click/kenney-interface-toggle-001.ogg` | click | 0.1 | Kenney | https://kenney.nl/assets/interface-sounds | CC0 | original file kenney_interface-sounds.zip -> Audio/toggle_001.ogg; peak 0.004 s |
| `click/kenney-interface-toggle-002.ogg` | click | 0.1 | Kenney | https://kenney.nl/assets/interface-sounds | CC0 | original file kenney_interface-sounds.zip -> Audio/toggle_002.ogg; peak 0.006 s |
| `ding/fs-349504-triangle-open-04.ogg` | ding | 3.54 | cabled_mess | https://freesound.org/people/cabled_mess/sounds/349504/ | CC0 | same file as the teardown sample; peak 0.001 s |
| `ding/fs-571513-soft-notifications-bell-ding-d.ogg` | ding | 0.69 | LegitCheese | https://freesound.org/people/LegitCheese/sounds/571513/ | CC0 | peak 0.153 s |
| `ding/fs-634690-lil-pip.ogg` | ding | 0.06 | adh.dreaming | https://freesound.org/people/adh.dreaming/sounds/634690/ | CC0 | peak 0.001 s |
| `ding/kenney-interface-bong-001.ogg` | ding | 0.12 | Kenney | https://kenney.nl/assets/interface-sounds | CC0 | original file kenney_interface-sounds.zip -> Audio/bong_001.ogg; peak 0.001 s |
| `ding/kenney-interface-confirmation-001.ogg` | ding | 0.29 | Kenney | https://kenney.nl/assets/interface-sounds | CC0 | original file kenney_interface-sounds.zip -> Audio/confirmation_001.ogg; peak 0.001 s |
| `ding/kenney-interface-confirmation-002.ogg` | ding | 0.53 | Kenney | https://kenney.nl/assets/interface-sounds | CC0 | original file kenney_interface-sounds.zip -> Audio/confirmation_002.ogg; peak 0.003 s |
| `ding/kenney-interface-confirmation-003.ogg` | ding | 0.32 | Kenney | https://kenney.nl/assets/interface-sounds | CC0 | original file kenney_interface-sounds.zip -> Audio/confirmation_003.ogg; peak 0.001 s |
| `ding/kenney-interface-glass-001.ogg` | ding | 0.28 | Kenney | https://kenney.nl/assets/interface-sounds | CC0 | original file kenney_interface-sounds.zip -> Audio/glass_001.ogg; peak 0.001 s |
| `ding/kenney-interface-glass-002.ogg` | ding | 0.12 | Kenney | https://kenney.nl/assets/interface-sounds | CC0 | original file kenney_interface-sounds.zip -> Audio/glass_002.ogg; peak 0.001 s |
| `glitch/fs-144546-touchs-wav.ogg` | glitch | 3.99 | garogourou | https://freesound.org/people/garogourou/sounds/144546/ | CC0 | peak 3.148 s |
| `glitch/fs-339521-vhs-rewind-forward-and-eject.ogg` | glitch | 3.98 | lucaslima | https://freesound.org/people/lucaslima/sounds/339521/ | CC0 | same file as the teardown sample; peak 1.13 s |
| `glitch/fs-402451-fast-forward.ogg` | glitch | 3.99 | plasterbrain | https://freesound.org/people/plasterbrain/sounds/402451/ | CC0 | peak 1.102 s |
| `glitch/kenney-interface-glitch-002.ogg` | glitch | 0.03 | Kenney | https://kenney.nl/assets/interface-sounds | CC0 | original file kenney_interface-sounds.zip -> Audio/glitch_002.ogg; peak 0.002 s |
| `glitch/kenney-sci-computernoise-000.ogg` | glitch | 4.0 | Kenney | https://kenney.nl/assets/sci-fi-sounds | CC0 | game tone; original file kenney_sci-fi-sounds.zip -> Audio/computerNoise_000.ogg; peak 2.193 s |
| `glitch/kenney-sci-computernoise-001.ogg` | glitch | 4.0 | Kenney | https://kenney.nl/assets/sci-fi-sounds | CC0 | game tone; original file kenney_sci-fi-sounds.zip -> Audio/computerNoise_001.ogg; peak 3.552 s |
| `glitch/kenney-sci-computernoise-002.ogg` | glitch | 4.0 | Kenney | https://kenney.nl/assets/sci-fi-sounds | CC0 | game tone; original file kenney_sci-fi-sounds.zip -> Audio/computerNoise_002.ogg; peak 3.81 s |
| `impact/kit-fs-841274-soft-impact3.ogg` | impact | 0.27 | peoplearehappy | https://freesound.org/people/peoplearehappy/sounds/841274/ | CC0 | default kit: "soft_impact3"; peak 0.058 s |
| `impact/fs-177242-cinematic-impact.ogg` | impact | 4.0 | deleted_user_3277771 | https://freesound.org/people/deleted_user_3277771/sounds/177242/ | CC0 | peak 3.054 s |
| `impact/fs-222517-dramatic-hit.ogg` | impact | 3.98 | qubodup | https://freesound.org/people/qubodup/sounds/222517/ | CC0 | peak 0.322 s |
| `impact/fs-347561-micheal-bay-hit.ogg` | impact | 4.0 | Kinoton | https://freesound.org/people/Kinoton/sounds/347561/ | CC0 | peak 1.653 s |
| `impact/fs524817.ogg` | impact | 0.75 | DeVern | https://freesound.org/people/DeVern/sounds/524817/ | CC0 | peak 0.035 s |
| `impact/fs745291.ogg` | impact | 0.26 | SamsterBirdies | https://freesound.org/people/SamsterBirdies/sounds/745291/ | CC0 | peak 0.004 s |
| `impact/kenney-impact-impactpunch-heavy-000.ogg` | impact | 0.53 | Kenney | https://kenney.nl/assets/impact-sounds | CC0 | original file kenney_impact-sounds.zip -> Audio/impactPunch_heavy_000.ogg; peak 0.024 s |
| `impact/kenney-impact-impactpunch-heavy-001.ogg` | impact | 0.44 | Kenney | https://kenney.nl/assets/impact-sounds | CC0 | original file kenney_impact-sounds.zip -> Audio/impactPunch_heavy_001.ogg; peak 0.02 s |
| `impact/kenney-impact-impactsoft-heavy-000.ogg` | impact | 0.51 | Kenney | https://kenney.nl/assets/impact-sounds | CC0 | original file kenney_impact-sounds.zip -> Audio/impactSoft_heavy_000.ogg; peak 0.005 s |
| `impact/kenney-impact-impactsoft-heavy-001.ogg` | impact | 0.57 | Kenney | https://kenney.nl/assets/impact-sounds | CC0 | original file kenney_impact-sounds.zip -> Audio/impactSoft_heavy_001.ogg; peak 0.005 s |
| `impact/kenney-sci-lowfrequency-explosion-000.ogg` | impact | 1.99 | Kenney | https://kenney.nl/assets/sci-fi-sounds | CC0 | game tone; original file kenney_sci-fi-sounds.zip -> Audio/lowFrequency_explosion_000.ogg; peak 0.221 s |
| `impact/kenney-sci-lowfrequency-explosion-001.ogg` | impact | 0.99 | Kenney | https://kenney.nl/assets/sci-fi-sounds | CC0 | game tone; original file kenney_sci-fi-sounds.zip -> Audio/lowFrequency_explosion_001.ogg; peak 0.075 s |
| `pop/kit-fs-776016-pop-sfx-neutral.ogg` | pop | 0.12 | ethernel0 | https://freesound.org/people/ethernel0/sounds/776016/ | CC0 | default kit: "POP SFX Neutral"; peak 0.004 s |
| `pop/fs-258269-mouth-pop.ogg` | pop | 0.26 | jcallison | https://freesound.org/people/jcallison/sounds/258269/ | CC0 | same file as the teardown sample; peak 0.004 s |
| `pop/fs-447910-plop.ogg` | pop | 0.24 | Breviceps | https://freesound.org/people/Breviceps/sounds/447910/ | CC0 | same file as the teardown sample; peak 0.004 s |
| `pop/fs-467951-ui-button-click.ogg` | pop | 0.1 | benzix2 | https://freesound.org/people/benzix2/sounds/467951/ | CC0 | peak 0.009 s |
| `pop/fs-514833-user-interface-menu-sounds-wav.ogg` | pop | 3.79 | oussamaben | https://freesound.org/people/oussamaben/sounds/514833/ | CC0 | peak 1.196 s |
| `pop/fs-824189-pop-in-sfx.ogg` | pop | 0.21 | Sadiquecat | https://freesound.org/people/Sadiquecat/sounds/824189/ | CC0 | same file as the teardown sample; peak 0.064 s |
| `pop/fs202230.ogg` | pop | 0.2 | deraj | https://freesound.org/people/deraj/sounds/202230/ | CC0 | peak 0.003 s |
| `pop/fs323738.ogg` | pop | 0.08 | Reitanna | https://freesound.org/people/Reitanna/sounds/323738/ | CC0 | peak 0.023 s |
| `pop/fs527522.ogg` | pop | 0.08 | Narjara | https://freesound.org/people/Narjara/sounds/527522/ | CC0 | peak 0.004 s |
| `pop/kenney-interface-drop-001.ogg` | pop | 0.11 | Kenney | https://kenney.nl/assets/interface-sounds | CC0 | original file kenney_interface-sounds.zip -> Audio/drop_001.ogg; peak 0.001 s |
| `pop/kenney-interface-drop-002.ogg` | pop | 0.19 | Kenney | https://kenney.nl/assets/interface-sounds | CC0 | original file kenney_interface-sounds.zip -> Audio/drop_002.ogg; peak 0.001 s |
| `pop/kenney-interface-drop-003.ogg` | pop | 0.19 | Kenney | https://kenney.nl/assets/interface-sounds | CC0 | original file kenney_interface-sounds.zip -> Audio/drop_003.ogg; peak 0.001 s |
| `pop/kenney-interface-maximize-001.ogg` | pop | 0.25 | Kenney | https://kenney.nl/assets/interface-sounds | CC0 | original file kenney_interface-sounds.zip -> Audio/maximize_001.ogg; peak 0.251 s |
| `pop/kenney-interface-maximize-002.ogg` | pop | 0.25 | Kenney | https://kenney.nl/assets/interface-sounds | CC0 | defect: spike at the tail; original file kenney_interface-sounds.zip -> Audio/maximize_002.ogg; peak 0.253 s |
| `pop/kenney-interface-pluck-001.ogg` | pop | 0.1 | Kenney | https://kenney.nl/assets/interface-sounds | CC0 | original file kenney_interface-sounds.zip -> Audio/pluck_001.ogg; peak 0.001 s |
| `pop/kenney-interface-pluck-002.ogg` | pop | 0.12 | Kenney | https://kenney.nl/assets/interface-sounds | CC0 | original file kenney_interface-sounds.zip -> Audio/pluck_002.ogg; peak 0.001 s |
| `riser/kit-fs-859482-cinematic-riser-3-subtle.ogg` | riser | 2.01 | BeaconStudio | https://freesound.org/people/BeaconStudio/sounds/859482/ | CC0 | default kit: "Cinematic Riser #3 subtle"; peak 1.952 s |
| `riser/fs-174363-rewind.ogg` | riser | 6.0 | kasa90 | https://freesound.org/people/kasa90/sounds/174363/ | CC0 | peak 5.005 s |
| `riser/fs-396160-scary-hits-risers-002.ogg` | riser | 5.98 | Xinematix | https://freesound.org/people/Xinematix/sounds/396160/ | CC0 | peak 3.227 s |
| `riser/fs-396161-scary-hits-risers-001.ogg` | riser | 5.97 | Xinematix | https://freesound.org/people/Xinematix/sounds/396161/ | CC0 | peak 2.907 s |
| `riser/fs-464250-echo-chromatic-riser-wav.ogg` | riser | 5.96 | DylanTheFish | https://freesound.org/people/DylanTheFish/sounds/464250/ | CC0 | peak 4.266 s |
| `riser/fs-685256-riser-sound-effect-short-wav.ogg` | riser | 2.46 | syntheffects | https://freesound.org/people/syntheffects/sounds/685256/ | CC0 | peak 2.149 s |
| `riser/fs867126.ogg` | riser | 2.02 | Diim_1 | https://freesound.org/people/Diim_1/sounds/867126/ | CC0 | peak 1.049 s |
| `riser/kenney-digital-phaserup1.ogg` | riser | 0.39 | Kenney | https://kenney.nl/assets/digital-audio | CC0 | game tone; original file kenney_digital-audio.zip -> Audio/phaserUp1.ogg; peak 0.073 s |
| `riser/kenney-digital-phaserup2.ogg` | riser | 0.32 | Kenney | https://kenney.nl/assets/digital-audio | CC0 | game tone; original file kenney_digital-audio.zip -> Audio/phaserUp2.ogg; peak 0.002 s |
| `riser/kenney-digital-phaserup3.ogg` | riser | 0.38 | Kenney | https://kenney.nl/assets/digital-audio | CC0 | game tone; original file kenney_digital-audio.zip -> Audio/phaserUp3.ogg; peak 0.134 s |
| `riser/kenney-digital-powerup1.ogg` | riser | 0.95 | Kenney | https://kenney.nl/assets/digital-audio | CC0 | game tone; original file kenney_digital-audio.zip -> Audio/powerUp1.ogg; peak 0.008 s |
| `riser/kenney-digital-powerup2.ogg` | riser | 0.18 | Kenney | https://kenney.nl/assets/digital-audio | CC0 | game tone; original file kenney_digital-audio.zip -> Audio/powerUp2.ogg; peak 0.08 s |
| `riser/kenney-digital-powerup3.ogg` | riser | 0.86 | Kenney | https://kenney.nl/assets/digital-audio | CC0 | game tone; original file kenney_digital-audio.zip -> Audio/powerUp3.ogg; peak 0.549 s |
| `tick/kit-fs-683048-click-tick.ogg` | tick | 0.02 | Squirrel_404 | https://freesound.org/people/Squirrel_404/sounds/683048/ | CC0 | default kit: "Click / Tick"; peak 0.001 s |
| `tick/fs384187.ogg` | tick | 0.08 | malle99 | https://freesound.org/people/malle99/sounds/384187/ | CC0 | peak 0.029 s |
| `tick/fs528561.ogg` | tick | 0.08 | Jummit | https://freesound.org/people/Jummit/sounds/528561/ | CC0 | peak 0.001 s |
| `tick/fs721514.ogg` | tick | 0.02 | BaggoNotes | https://freesound.org/people/BaggoNotes/sounds/721514/ | CC0 | peak 0.002 s |
| `transition/fs-683096-woosh.ogg` | transition | 1.5 | florianreichelt | https://freesound.org/people/florianreichelt/sounds/683096/ | CC0 | peak 0.83 s |
| `transition/fs-702773-swipe-wav.ogg` | transition | 0.84 | LilMati | https://freesound.org/people/LilMati/sounds/702773/ | CC0 | peak 0.114 s |
| `transition/fs-786514-swoosh-v2.ogg` | transition | 0.3 | migoreng1 | https://freesound.org/people/migoreng1/sounds/786514/ | CC0 | peak 0.183 s |
| `transition/fs-816262-broomstick-whoosh-3-quiet-okm1.ogg` | transition | 0.36 | Sadiquecat | https://freesound.org/people/Sadiquecat/sounds/816262/ | CC0 | peak 0.026 s |
| `transition/fs-850347-swipe-various.ogg` | transition | 3.67 | Gravy42 | https://freesound.org/people/Gravy42/sounds/850347/ | CC0 | peak 1.264 s |
| `transition/fs-856168-cyberpunk-glitch-hologram-tran.ogg` | transition | 1.8 | brktkrgll | https://freesound.org/people/brktkrgll/sounds/856168/ | CC0 | peak 0.766 s |
| `transition/kenney-interface-maximize-005.ogg` | transition | 0.5 | Kenney | https://kenney.nl/assets/interface-sounds | CC0 | original file kenney_interface-sounds.zip -> Audio/maximize_005.ogg; peak 0.454 s |
| `transition/kenney-interface-maximize-006.ogg` | transition | 0.37 | Kenney | https://kenney.nl/assets/interface-sounds | CC0 | original file kenney_interface-sounds.zip -> Audio/maximize_006.ogg; peak 0.065 s |
| `transition/kenney-interface-minimize-001.ogg` | transition | 0.25 | Kenney | https://kenney.nl/assets/interface-sounds | CC0 | original file kenney_interface-sounds.zip -> Audio/minimize_001.ogg; peak 0.004 s |
| `transition/kenney-interface-minimize-002.ogg` | transition | 0.26 | Kenney | https://kenney.nl/assets/interface-sounds | CC0 | original file kenney_interface-sounds.zip -> Audio/minimize_002.ogg; peak 0.002 s |
| `transition/kenney-interface-scroll-001.ogg` | transition | 0.96 | Kenney | https://kenney.nl/assets/interface-sounds | CC0 | original file kenney_interface-sounds.zip -> Audio/scroll_001.ogg; peak 0.551 s |
| `transition/kenney-interface-scroll-002.ogg` | transition | 1.0 | Kenney | https://kenney.nl/assets/interface-sounds | CC0 | original file kenney_interface-sounds.zip -> Audio/scroll_002.ogg; peak 0.501 s |
| `typing/fs-323432-typing.ogg` | typing | 3.99 | Alivvie | https://freesound.org/people/Alivvie/sounds/323432/ | CC0 | same file as the teardown sample; peak 2.106 s |
| `typing/fs-416777-digital-typing-wav.ogg` | typing | 1.0 | Sky_Motion | https://freesound.org/people/Sky_Motion/sounds/416777/ | CC0 | same file as the teardown sample; peak 0.801 s |
| `typing/fs-447909-keyboard-typing.ogg` | typing | 3.8 | Breviceps | https://freesound.org/people/Breviceps/sounds/447909/ | CC0 | same file as the teardown sample; peak 3.023 s |
| `typing/fs-511418-data-reveal-sound.ogg` | typing | 2.03 | Sky_Motion | https://freesound.org/people/Sky_Motion/sounds/511418/ | CC0 | peak 1.165 s |
| `typing/fs-79388-keyboard-typing-wav.ogg` | typing | 3.99 | j1987 | https://freesound.org/people/j1987/sounds/79388/ | CC0 | same file as the teardown sample; peak 2.931 s |
| `ui-blip/kenney-digital-pepsound1.ogg` | ui-blip | 0.32 | Kenney | https://kenney.nl/assets/digital-audio | CC0 | game tone; original file kenney_digital-audio.zip -> Audio/pepSound1.ogg; peak 0.072 s |
| `ui-blip/kenney-digital-pepsound2.ogg` | ui-blip | 0.37 | Kenney | https://kenney.nl/assets/digital-audio | CC0 | game tone; original file kenney_digital-audio.zip -> Audio/pepSound2.ogg; peak 0.212 s |
| `ui-blip/kenney-digital-pepsound3.ogg` | ui-blip | 0.32 | Kenney | https://kenney.nl/assets/digital-audio | CC0 | game tone; original file kenney_digital-audio.zip -> Audio/pepSound3.ogg; peak 0.061 s |
| `ui-blip/kenney-digital-threetone1.ogg` | ui-blip | 0.49 | Kenney | https://kenney.nl/assets/digital-audio | CC0 | game tone; original file kenney_digital-audio.zip -> Audio/threeTone1.ogg; peak 0.112 s |
| `ui-blip/kenney-digital-threetone2.ogg` | ui-blip | 0.57 | Kenney | https://kenney.nl/assets/digital-audio | CC0 | game tone; original file kenney_digital-audio.zip -> Audio/threeTone2.ogg; peak 0.238 s |
| `ui-blip/kenney-digital-twotone1.ogg` | ui-blip | 0.36 | Kenney | https://kenney.nl/assets/digital-audio | CC0 | game tone; original file kenney_digital-audio.zip -> Audio/twoTone1.ogg; peak 0.015 s |
| `ui-blip/kenney-digital-twotone2.ogg` | ui-blip | 0.38 | Kenney | https://kenney.nl/assets/digital-audio | CC0 | game tone; original file kenney_digital-audio.zip -> Audio/twoTone2.ogg; peak 0.065 s |
| `ui-blip/kenney-ui-rollover1.ogg` | ui-blip | 0.18 | Kenney | https://kenney.nl/assets/ui-audio | CC0 | original file kenney_ui-audio.zip -> Audio/rollover1.ogg; peak 0.061 s |
| `ui-blip/kenney-ui-rollover2.ogg` | ui-blip | 0.05 | Kenney | https://kenney.nl/assets/ui-audio | CC0 | original file kenney_ui-audio.zip -> Audio/rollover2.ogg; peak 0.019 s |
| `ui-blip/kenney-ui-rollover3.ogg` | ui-blip | 0.07 | Kenney | https://kenney.nl/assets/ui-audio | CC0 | original file kenney_ui-audio.zip -> Audio/rollover3.ogg; peak 0.038 s |
| `ui-blip/kenney-ui-rollover4.ogg` | ui-blip | 0.07 | Kenney | https://kenney.nl/assets/ui-audio | CC0 | original file kenney_ui-audio.zip -> Audio/rollover4.ogg; peak 0.022 s |
| `whoosh/kit-fs-60013-whoosh.ogg` | whoosh | 0.43 | qubodup | https://freesound.org/people/qubodup/sounds/60013/ | CC0 | default kit: "Whoosh"; peak 0.084 s |
| `whoosh/fs-127197-fast-simple-chop-5-aif.ogg` | whoosh | 0.48 | dave.des | https://freesound.org/people/dave.des/sounds/127197/ | CC0 | peak 0.089 s |
| `whoosh/fs-169867-swoosh.ogg` | whoosh | 2.14 | Halgrimm | https://freesound.org/people/Halgrimm/sounds/169867/ | CC0 | peak 0.996 s |
| `whoosh/fs-264777-swoosh.ogg` | whoosh | 4.0 | Shinplaster | https://freesound.org/people/Shinplaster/sounds/264777/ | CC0 | peak 3.579 s |
| `whoosh/fs-683101-quick-woosh.ogg` | whoosh | 0.28 | florianreichelt | https://freesound.org/people/florianreichelt/sounds/683101/ | CC0 | peak 0.027 s |
| `whoosh/fs393811.ogg` | whoosh | 0.17 | deleted_user_6479820 | https://freesound.org/people/deleted_user_6479820/sounds/393811/ | CC0 | peak 0.036 s |
| `whoosh/fs810485.ogg` | whoosh | 0.57 | CVLTIV8R | https://freesound.org/people/CVLTIV8R/sounds/810485/ | CC0 | peak 0.017 s |
| `whoosh/fs830856.ogg` | whoosh | 0.4 | MeanRaccoon | https://freesound.org/people/MeanRaccoon/sounds/830856/ | CC0 | peak 0.096 s |
