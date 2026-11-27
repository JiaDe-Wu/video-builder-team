# -*- coding: utf-8 -*-
"""
This film's sound cue sheet (2.4 Sound-effects list put into practice, 3.3 Score and SFX, 3.5 Mix). Run: python3 tools/make_sound.py
Rules: knowledge/books/practice-sound-design.md in the app; sound library: python3 tools/make_sound.py --library

Take every moment from an anchor; do not write seconds:
  tl.S(id) / tl.E(id) / tl.D(id)   narration line (tools/timeline.json)     tl.M("Reveal")  mark (tools/marks.json)
  tl.B(bar, beat) / tl.B("9.1")      beat (tools/beats.json)                  tl.U(id)        unit
The loudness target comes from loudness in spec/film.json (or loudness_lufs in project.json if absent); the WAV true-peak ceiling = true_peak_max - 1 dB.
"""
import json
import pathlib

from sound_kit import Score            # this project's tools/sound_kit.py: music bed (piano, strings, pad, marimba)

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = "assets/mix_raw.wav"             # already mastered; build.sh only converts it to 48 kHz 16-bit assets/mix.wav, no loudnorm
CUES = "build/cues.json"               # the checks read this: cuts (music fully stopped) and cues (sound-effect moments)
SEED = 11


def score(mix, tl):
    mus = json.loads((ROOT / "tools/music.json").read_text()) if (ROOT / "tools/music.json").exists() else {}

    # 1 Music: a licensed track first (file in tools/music.json); otherwise a sound_kit synthesized bed
    if mus.get("file"):
        mix.file(mus["file"], at=mus.get("at", 0), gain_db=mus.get("gain_db", -6), until=mus.get("until"), offset=mus.get("offset", 0))
    else:
        sc = Score(tl.duration, bpm=mus.get("bpm", 72))
        sc.progression(["Am", "F", "C", "G"], 0.0, tl.duration - 1.0, "arp", 0.2, 0.08)
        mix.score(sc)
    for c in mus.get("cuts", []):     # ranges where the music drops out completely (must match music_cuts in spec/film.json)
        mix.cut(c["from"], c["to"])

    # 2 Narration: build/voice/NN.wav; the score ducks under the narration, then is set 13 dB below it (rule: 12-15 dB)
    if tl.lines and (ROOT / "build/voice").is_dir():
        mix.voice(tl.lines, ROOT / "build/voice")
        mix.duck("music", under="voice")
        mix.balance(13.0)

    # 3 Sound effects: one sound per on-screen event, pinned to an anchor; for repeated sounds of one kind, change the take, pitch and level
    # mix.sample(tl.M("Card1"), mix.pick("pop", 0), 0.30, align="peak")
    # mix.sample(tl.M("Transition1") - 2 * tl.frame, mix.pick("whoosh", 0), 0.25, align="peak")
    # mix.sample(tl.M("Reveal"), mix.pick("riser", 0), 0.22, align="end", dur=2.0)   # the riser ends on the hit
    # mix.sample(tl.M("Reveal"), mix.pick("impact", 0), 0.35, align="peak")          # once per film
    # mix.loop(tl.S(3), tl.E(3), mix.pick("ambience", 0), 0.5, bus="amb")          # room tone
