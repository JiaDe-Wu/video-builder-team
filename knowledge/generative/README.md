---
title: "Generated pictures: image generation, image editing, image-to-video"
date: 2026-11-01T21:00:00+08:00
lastmod: 2026-11-01T21:00:00+08:00
tags: [ai-dlc, reference]
status: draft
---

# Generated pictures: image generation, image editing, image-to-video

| Version | Date | Main changes |
|---|---|---|
| v0.1 | 2026-11-01 | First version. Source: in verification run r1101ed44 (the shepherd fable, 90 seconds, 8 shots), the storyboard in 2.6 hand-drew the people and flock in SVG, and 30 minutes and 110 tool calls did not finish; the same day image generation and Ray2 image-to-video were tested on Bedrock, and the conclusions are in section 3 |

## 1. When to use it

There are three sources of pictures; the Art Director decides in 2.2 and writes it into `visuals` in `project.json`:

| `visuals` | Where the picture comes from | Suits |
|---|---|---|
| `library` | The `accepted` standing portraits, backgrounds and icons in the asset library, plus HyperFrames layout and motion | Films with ready-made characters and scenes: CDE realistic people, product interfaces, data charts |
| `native` | Drawn in code: HyperFrames shapes, text, charts, blocks, canvas components | Films that follow the content, the interface or the rhythm: concept explanations, data, launches, text manifestos. What is drawn is geometry, text and interfaces, not people and animals |
| `generated` | This card: generate images first, then use image-to-video for the shots that must move, and HyperFrames composes the camera moves, light changes and text | Films that need characters and scenes the asset library does not have: fables, small stories about people, a "cinematic" feel, people and animals that really move |

Rules of judgment:
- If the picture needs people, animals or real scenes that the asset library does not have, choose `generated` (or change to a world and form that do not need them). **Do not hand-draw people, animals or landscapes in code**: they do not look right and cannot be finished (P-11).
- Films with only text, shapes and interfaces need no generation; `native` is faster, more accurate, and the text is readable.
- **Put no text to be read** in a generated picture: leave the text in the HyperFrames DOM, overlaid on top.

## 2. Where files go

| What | Path | Who writes it |
|---|---|---|
| Style sample, character sheet | `assets/gen/look/` (`look.jpg` a style sample of a whole scene, `cast.jpg` the character sheet) | Art Director (2.2); if 2.2 did not produce them, the storyboard adds them at the start of 2.6 |
| Key frame of each shot | `assets/gen/keys/<shot>[-<index>].jpg`, one for each picture in a shot | Motion Designer (2.6) |
| Image-to-video clips | `assets/gen/clips/<shot>[-<index>].mp4` | Motion Designer (3.2) |
| Record of each generation | A `.json` of the same name beside the output (model, prompt, seed, time taken, estimated price); the film-wide ledger `build/gen/ledger.jsonl` | Written automatically by the tool |
| Drafts from trial and error | `build/tmp/` (a shared directory, not in git, not counted as an out-of-scope change) | Anyone |

The chosen images and clips go into git (committed together with the `.json`); those not chosen stay in `build/tmp/`.

## 3. Test conclusions (2026-11-01, Bedrock us-west-2)

Tool: `python3 <video-dlc>/tools/gen.py <subcommand>` (`--help` shows all parameters).

**Image generation (Stability, 15-20 seconds per image)**

| Method | Result | Conclusion |
|---|---|---|
| `image --model ultra`, text only | Composition roughly right; once the prompt is long, "gouache / illustration" is ignored and a live-action photo comes out | Put the style words first and keep the prompt short |
| `style --ref character sheet` (a white-background sheet) | The white background was learned too; the proportions and composition of the people do not follow the prompt; at `fidelity 0.8` several extra dogs appeared | For a style reference use a style sample of a **whole scene**, not a white-background sheet |
| `structure --image storyboard composition` (the composition comes from a simple shape layout in 2.6) | The composition follows the sketch exactly: positions and sizes of the people, the ridge and the gate posts all right | **Use this to control composition**, `--strength 0.6` |
| `structure` + a short prompt, style words first | The hand-painted style comes out in one step and the composition mostly holds; but the old man was drawn as a youth and there was one dog too many | If one try does not work, change the seed and generate 2-3 more to choose from |
| `structure` (live action) -> `transfer --ref style sample --strength 0.8 --composition 0.95 --change 0.6` | The style is right and the composition holds; small objects (the dog on the beam) were lost | Put lost small objects back with `inpaint` or `replace` |

**Image-to-video (Luma Ray2, `video`)**
- Only 1 can run at a time on the same account (quota 1, cannot be raised); one 5-second clip takes about 80-150 seconds. The tool queues with a file lock, and when several roles call it at the same time they run in turn.
- Two lengths, 5 seconds and 9 seconds. In a 9-second clip the last 1-2 seconds often cut by themselves to a new scene: the cut points the tool finds are written in `cuts` of the `.json`; use only the part before `usable_s`. Prefer 5 seconds.
- It does not obey "the camera does not move" and by default pushes in slowly. For a fixed camera: counter it in the composition by scaling the clip in reverse over time, or write the motion you want directly (push, pan, follow).
- A close-up face changes within 5 seconds. Keep people in medium shots, wide shots, from behind or as silhouettes; when a close-up is a must, use only the first 2-3 seconds.
- The first frame is the key frame (`--image`); when `--end` gives a last frame it fills in the motion between the two images, which suits "same camera, light changed" and "from pose A to pose B".

## 4. How to do it

### 2.2 (Art Director): set the style and the characters

1. One style sample `look.jpg`: use the most typical shot of this film (a big wide shot), `image --model ultra`, style words first and content after, generate 3 and choose 1.
2. One character sheet `cast.jpg`: all characters full-body side by side, on a white background, with the same set of style words.
3. In `docs/2.2` fix the **character description words** (in English, used word for word in the prompt of every shot, example: `an old shepherd in a long weathered grey-blue wool coat, flat cap, grey beard, plain wooden walking staff`) and the **style words**, then write the chosen seed.
4. Use the world's color values as they are: write the main color of each segment of the color script as English color words into the prompt (`muted slate blue, warm grey, dusty peach`).

### 2.6 (Motion Designer): key frames per shot

1. For each shot (one per different picture within a shot), first draw a **composition sketch** in HTML or SVG: only color blocks and simple shapes, giving the positions, sizes and gaze directions of the people and things and the horizon (5-10 minutes per shot, no details). Capture it as a 1920x1080 PNG into `build/tmp/`.
2. `structure --image sketch --strength 0.6 --prompt "<style words>. <the content of this shot>, <character description words>"` to generate 2-3; if the style is wrong, run `transfer --ref assets/gen/look/look.jpg` once.
3. Choose one; fix small errors with `inpaint` (mask and redraw), `replace` (find by text and swap) and `erase`. **At most 6 generations per shot**; if it still does not work, change the composition or write in `docs/2.6` that it is handed to the Director.
4. Contact sheet: `python3 <video-dlc>/tools/gen.py sheet assets/gen/keys --out docs/sheets/2.6-contact-sheet.jpg` (with shot numbers).
5. Self-check: compare each image with the character sheet to see whether it is the same person and the same dog; whether the positions of people follow the contract's composition; whether the picture has stray text, extra people or animals, or deformed hands.
6. In the composition put the key-frame image first for each shot (`<img data-asset="gen.key.C01">`), add the camera moves from the contract, and the animatic uses it.

### 3.2 (Motion Designer): make the shots that should move move

1. Generate video only for the shots whose `motion` in the contract says a person or animal must act; for shots with only camera moves (push, pull, parallax), do them in the composition with the key-frame image, and do not generate.
2. Write one `video` call per clip: the prompt writes the **action** (who, doing what, how fast), the style to keep (`hand-painted gouache animation, painted texture stays the same`) and the camera. For a shot longer than 5 seconds, split it into several clips, with the first frame of the next clip taken from the last frame of the previous one (`ffmpeg -sseof -0.1 -i a.mp4 -frames:v 1 b.jpg`), or change the shot size within the shot.
3. To run several together use batch: write a plan file, `nohup python3 <video-dlc>/tools/gen.py batch build/tmp/clips.json > build/gen/batch.log 2>&1 &`, then watch progress with `gen.py batch-status build/tmp/clips.json`; clips that already have output are skipped, so it can be resumed after an interruption.
4. After each clip finishes, look at `warnings` in the `.json` and the strip image `<clip>.strip.jpg`: where there is a cut point use only what comes before; for changed faces, extra people or wrong action, change the prompt and rerun, **at most 3 times per clip**; if it still does not work, fall back to making the camera move with the key-frame image, and write that in `docs/3.2`.
5. Composition: in the sub-composition put `<video src="assets/gen/clips/C01.mp4" data-start="..." data-duration="..." data-media-start="0" data-track-index="..." muted>`; if the duration is short, slow it with `data-playback-rate` (not below 0.6) or hold on the last frame; when Ray2's own push-in must be countered, add a reverse scale timeline to the video. All sound comes from the Composer and Sound Designer; the clips are muted.

## 5. When something goes wrong

| Symptom | What to do |
|---|---|
| `... produced no image: ['CONTENT_FILTERED']` and the like | Content filter: change the wording (do not write violence, injury, real names or brands) |
| `Ray2 keeps being throttled` | Another Ray2 job is running elsewhere; wait a few minutes and rerun, or do other shots first |
| Credential errors (`ExpiredToken`, `Unable to locate credentials`) | Stop, and state in the reply: the AWS credentials on this machine are not usable, handed to a person |
| The same character looks different in every shot | Check that the character description words in the prompt of every shot are word for word the same; use the character sheet as the style reference of `transfer`; if still inconsistent, put the character farther away or turn them away |
