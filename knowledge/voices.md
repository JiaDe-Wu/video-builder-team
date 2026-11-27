---
title: "Voiceover voice list"
date: 2026-11-02T19:30:00+08:00
lastmod: 2026-11-27T05:00:00+08:00
tags: [ai-dlc, reference]
status: draft
---

# Voiceover voice list

| Version | Date | Main changes |
|---|---|---|
| v0.3 | 2026-11-27 | Engine order generative, long-form, neural; Gregory and Danielle added; Edge returned HTTP 403 from this Mac |
| v0.2 | 2026-11-27 | Polly asks for the generative engine first, neural as the fallback (`starters/video/tools/polly_tts.py`) |
| v0.1 | 2026-11-02 | First version: all 8 voices were tested with the same sentence on `seed-tts-2.0` and all synthesize. The character of each voice comes only from its name and common sense; **nobody has listened to them**. Once one is chosen, a person's listening decides |

## English narration (default)

Films are made in English. The default voiceover service is Amazon Polly (`provider: polly`), default voice `Matthew`, at rate 0. Each line is requested from Polly's generative engine first (in us-east-1 it works for Matthew, Ruth, Stephen, Joanna and Amy, SSML speed included, checked 2026-11-27) then the long-form engine (built for long narration: Gregory, Patrick, Danielle, Ruth; us-east-1 only), then the neural engine (Kendra and Arthur, for example). Ten-second samples of each candidate, made from the same English lines, are in the owner's sample-output folder for listening; nobody has chosen one yet. Generative lines ran 1-33% longer than neural ones at the same rate in that check (Matthew +12%, Stephen +33%), so the read-through measures the real length. The same list is in `knowledge/styles.json` (`voices`).

| speaker | Voice | Suited to |
|---|---|---|
| `Matthew` | US male | Default; explainers, product and method, calm authority |
| `Joanna` | US female | Explainers, warm and clear |
| `Gregory` | US male, long-form engine | Longer narration, calm; us-east-1 only |
| `Danielle` | US female, generative or long-form | Explainers, warm and clear |
| `Ruth` | US female | Storytelling, a softer reading |
| `Stephen` | US male | Launches, a brighter pace |
| `Amy`, `Brian` | UK female, UK male | Explainers in British English |

Estimated speed at rate 0: about 2.5 words per second, about 14 characters per second including spaces (an estimate; nobody has measured these voices on our scripts yet, so the 1.7 read-through measures the real value). Estimate the target duration as "words / 2.5 + gaps between lines". Polly does not support tone instructions (`acts`).

## Mandarin voices (Volcano Doubao), Mandarin narration only

The 8 voices below are Mandarin voices. They are optional and not suitable for English narration.

Write the `speaker` into `tools/script.json`: at the top level for the whole film, or on a single line (to switch speaker in a dialogue). Tone is set with a one-sentence instruction per act in `acts` (example: "lower your voice, like a late-night radio host speaking softly to a friend who cannot sleep"); with an instruction, the same voice can carry a different warmth.

| speaker | Voice (from the name, not listened to) | Suited to |
|---|---|---|
| `zh_male_wennuanahu_uranus_bigtts` | Warm male voice | Mandarin default; storytelling, personal experience, gentle narration |
| `zh_male_m191_uranus_bigtts` | Mature male voice | Late-night radio, steady, a slightly more serious narration |
| `zh_male_dongfanghaoran_uranus_bigtts` | Clear male voice | Launches, announcements, an energetic opening |
| `zh_male_shaonianzixin_uranus_bigtts` | Young male voice | Upbeat, colleague tone, dry humor |
| `zh_female_vv_uranus_bigtts` | Natural female voice | General purpose; friendly telling |
| `zh_female_xiaohe_uranus_bigtts` | Bright female voice | Explainers, upbeat explanation |
| `zh_female_meilinvyou_uranus_bigtts` | Warm-friendly female voice | Like a friend talking at the dinner table |
| `zh_female_tianmeixiaoyuan_uranus_bigtts` | Sweet female voice | Relaxed scenes with a smile in them |

How to choose a voice: first ask "who is telling this story, and what is their relationship to the audience?", then pick the closest one and leave the rest to the tone instruction in `acts`. If unsure, use the default and write "voice waiting for a listener" in the reply.

## Measured speaking speed, Mandarin narration only (upbeat sample film, 2026-11-02)

Mandarin narration only: `zh_female_xiaohe_uranus_bigtts` at rate 0 is about 4.5 Chinese characters/second, at rate +8 about 5.0 characters/second. Estimate the target duration as "characters / speed + gap between lines"; do not use 3.1 characters/second alone. Other voices were not measured. (English: about 2.5 words/second, see above.)

## Pronunciation problems

TTS can misread abbreviations, acronyms, numbers, product names and homographs, and the subtitle and the voiceover can use different text: every line in `script.json` has `tts` (the text sent to synthesis) and `sub` (the subtitle; defaults to `tts` when absent). If something is misread, write it out phonetically or spelled out in `tts` and keep the real text in `sub`. Examples: `sub` "AWS" with `tts` "A W S"; `sub` "$1.2M" with `tts` "one point two million dollars"; `sub` "SQL" with `tts` "sequel" (or "S Q L", whichever the team says aloud); `sub` "Kubernetes" with `tts` "koo-ber-net-eez"; the homograph "read" (past tense) with `tts` "red", and "lead" (the metal) with `tts` "led". After writing the narration, have a person listen to the lines with many of these.

Mandarin narration only: polyphonic characters work the same way. Doubao reads "量一量、量完" (liáng) as liàng, so write the homophone "梁一梁、梁完" in `tts` and keep the original in `sub`.

## Voiceover services (2026-11-05)

The default is **Amazon Polly** (`provider: polly`, voice `Matthew`, neural, English); `volc` (the 8 Mandarin voices above) and `edge` (`en-US-AndrewNeural` and others; `zh-CN-YunxiNeural` for Mandarin) can also be chosen. Mandarin narration only: Polly's `Zhiyu` synthesizes in both us-east-1 and us-west-2; at rate 0 its speed is about 3.7 characters/second (Doubao is about 4.5-5 characters/second), so the same lines run longer with Polly; estimate duration at 3.7 characters/second. Polly and edge do not support tone instructions (`acts`). Nobody has listened to the voices, so please listen. The new-film form shows, for each service, what data leaves your machine and what it needs (the `egress` and `needs` fields in `knowledge/styles.json`).
