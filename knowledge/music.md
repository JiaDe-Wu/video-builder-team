---
title: "Music library"
date: 2026-11-27T10:00:00+08:00
lastmod: 2026-11-27T10:00:00+08:00
tags: [ai-dlc, reference]
status: draft
---

# Music library

**Score a film with a finished track from `<app dir>/assets/music/`, not with `sound_kit`.** Synthesized scores (marimba, piano, pad) sound thin; the owner rejected them after listening on 2026-11-06.

The app does not ship the tracks. Put MP3 files in `<app dir>/assets/music/` yourself, from a source whose licence allows you to use them in your films. The owner's own build uses the nine Pixabay tracks below (Pixabay Content License: free for commercial and non-commercial use, no attribution required, the audio may not be resold or redistributed on its own; downloaded 2026-11-06). Use the same file names so the Sound Designer can match them to this table.

| File | Length | Character (from the title and category; nobody has listened) | Source |
|---|---|---|---|
| `m-cinematic-explainer-552769.mp3` | 109 s | Explainer, cinematic, restrained | [Cinematic Corporate Explainer Video](https://pixabay.com/music/corporate-cinematic-corporate-explainer-video-552769/) |
| `m-minimal-technology-12327.mp3` | 119 s | Minimal technology, cool | [This Minimal Technology_Pure](https://pixabay.com/music/corporate-this-minimal-technology-pure-12327/) |
| `m-office-628023.mp3` | 166 s | Everyday office, light, not busy | [Office](https://pixabay.com/music/corporate-office-628023/) |
| `m-chill-warm-story-627308.mp3` | 115 s | Warm, advertising tone | [Chill Advertising Music (Warm Story)](https://pixabay.com/music/corporate-chill-advertising-music-warm-story-627308/) |
| `m-upbeat-628248.mp3` | 99 s | Light and bright | [Upbeat](https://pixabay.com/music/alternative-upbeat-upbeat-music-628248/) |
| `m-upbeat-happy-corporate-629149.mp3` | 93 s | Light, smiling | [Upbeat Happy Corporate](https://pixabay.com/music/corporate-upbeat-happy-corporate-629149/) |
| `m-marimba-presentation-563571.mp3` | 64 s | Marimba, closest to the old synthesized score | [Corporate Marimba Presentation Music](https://pixabay.com/music/corporate-corporate-marimba-presentation-music-563571/) |
| `m-business-growth-pitch-575874.mp3` | 35 s | Short: opening or ending only | [Business Growth Professional Pitch](https://pixabay.com/music/corporate-business-growth-professional-pitch-575874/) |
| `m-light-corporate-629148.mp3` | 36 s | Short: opening or ending only | [Light Corporate](https://pixabay.com/music/corporate-light-corporate-629148/) |

## Rules

- **One track per film**, for the whole film; no splicing, no looping; it must be at least as long as the film.
- Place it with `mix.file("<app dir>/assets/music/<file>", at=0.0, gain_db=-20, bus="music", fade_in=0.8, fade_out=2.0)`.
- Under the narration the music sits 12-15 dB lower (`mix.duck` and `mix.balance` as usual). For a silent beat, empty the track with `mix.cut()`.
- Hit points go to the sound effects (`sfx` bus). A finished track's beat will not line up with the picture: do not cut the music to hit a beat.
- If the folder is empty, write a chord-and-kick bed with `Score` (see `knowledge/examples/sound-agent-dlc-101.py`), never pads alone, and say so in your reply.
