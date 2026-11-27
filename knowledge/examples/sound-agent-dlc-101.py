# -*- coding: utf-8 -*-
"""
Example cue sheet: the sound of the sample film Agent-DLC 101 ("Thirty-Six Months", run r11036a5e, 2026-11-03),
translated from the Mandarin build. The owner signed this film off. Read it for the shape of a score that carries an
explainer; the scene ids and marks (open, demo, golden, hush, ...) belong to that film, so adapt them, do not copy them.

Design in one line: the narration is the lead; the sound is what the people inside the screen would hear.
  - Key: A minor. Pads and synthesized blips are in this key; recorded samples (alerts, clicks) keep their own pitch.
  - Arc: the opening has only room tone and one bubble alert, no music -> a low pad slips in under the demo -> when the
    reference answer slides in, the chords hang on the dominant (E) -> the turn: music and room tone drop out entirely,
    only one very low heartbeat -> one low piano note (A1) on "an agent's mistakes raise no error" -> a low rhythm comes in
    when the standard is defined (72 BPM, restrained) -> the rhythm is complete for the first time on the release stamp
    -> strings join when production problems feed back -> the rhythm leaves for the method and product, strings stay
    -> the music stops for the ending: back to the opening room tone and alert, one last piano note (A2).
  - Only one heavy hit in the film: gate.pass (the release stamp).
  - Every time comes from tools/marks.json; no absolute seconds.
Levels: the music sits about 12.5 dB under the narration (and ducks about 5 dB more when the voice comes in); accents go
between lines or never on a key word. Measured result: -15.0 LUFS, -2.0 dBTP, 76 sounds in 96 s.
"""
import json
import pathlib

from sound_kit import Score, hz       # this project's tools/sound_kit.py: piano, strings, rhythm, ambience
from sfx import library, synth        # kit/sfx: CC0 sound library, synthesizer

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = "assets/mix_raw.wav"
CUES = "build/cues.json"
SEED = 11

PROG = ["Am", "F", "C", "G"]
ACC_GAIN = {"piano": 0.09, "sfx": 0.45, "amb": 0.45}   # single piano notes, paper/glint, heartbeat on the sfx bus (set by measurement)


def lib(cat, key):
    """The entry of a library category whose id contains *key* (pin the take by name, not by order)."""
    for a in library.category(cat, include_game=True):
        if key in a["id"]:
            return a["id"]
    raise KeyError(f"{cat}/{key}")


def score(mix, tl):
    M, S, E = tl.M, tl.S, tl.E
    F = tl.frame
    sc = Score(tl.duration, bpm=72)
    beat, bar = sc.beat, sc.bar_s

    # ------------------------------------------------------------------ 1 Music
    # 1a demo all correct -> reference answer slides in: a very soft low pad, ending on the E dominant, unresolved
    sc.pad(["A2", "E3", "A3", "C4"], M("demo"), 4.2, gain=0.13, attack=2.4, release=1.8)
    sc.pad(["F2", "C3", "F3", "A3"], M("demo") + 3.9, 4.2, gain=0.13, attack=1.2, release=1.8)
    sc.pad(["D2", "A2", "D3", "F3"], M("golden"), 4.4, gain=0.13, attack=1.2, release=1.4)
    sc.pad(["E2", "B2", "E3", "G#3", "B3"], M("golden") + 4.0, 2.2, gain=0.13, attack=0.8, release=1.0)
    # 1b from the red row to "mistakes raise no error": the music drops out completely (the hush scene is empty)
    sc.cut_music(M("golden-end") - 0.4, M("wrong-end") - 0.2, ramp=0.4)

    # 1c from "define the standard": a low rhythm at 72 BPM. Bars start on the scene start and are counted per scene.
    state = {"i": 0}

    def bars(t0, t1, style, vel, sgain=0.0):
        t = t0
        while t < t1 - 0.3:
            ln = min(bar, t1 - t)
            sc.bar(PROG[state["i"] % 4], t, ln, style, vel, sgain)
            state["i"] += 1
            t += ln

    def kicks(t0, t1, g1=0.26, g3=0.16):
        t, k = t0, 0
        while t < t1 - 0.2:
            sc.kick(t, g1 if k % 4 == 0 else g3)
            t += 2 * beat
            k += 2

    def shaker(t0, t1, g=0.05):
        t, k = t0, 0
        while t < t1 - 0.1:
            sc.shaker(t + beat / 2, g * (1.0 if k % 2 == 0 else 0.7))     # offbeat
            t += beat
            k += 1

    pas = M("gate.pass")
    bars(M("define"), M("trace"), "hold", 0.13)                          # define: held chords + kick
    kicks(M("define"), M("trace"), 0.24, 0.14)
    bars(M("trace"), M("gate"), "sparse", 0.15)                          # follow the trace: sparse piano, rhythm goes on
    kicks(M("trace"), M("gate"))
    bars(M("gate"), pas, "sparse", 0.17)                                 # four checks: still half a groove (no shaker)
    kicks(M("gate"), pas, 0.28, 0.17)
    bars(pas, M("loop"), "arp", 0.2)                                     # released: arpeggio + shaker, the groove is complete
    kicks(pas, M("loop"), 0.3, 0.2)
    shaker(pas, M("loop"))
    bars(M("loop"), M("core"), "arp", 0.2, sgain=0.16)                   # feeding back: strings join
    kicks(M("loop"), M("core"), 0.3, 0.2)
    shaker(M("loop"), M("core"))
    bars(M("core"), E(23) + 0.1, "hold", 0.12, sgain=0.2)                # method and product: the rhythm fades, strings stay
    kicks(M("core"), M("core") + 2 * bar, 0.22, 0.14)
    # 1d ending: the music stops (only room tone, the alert and one piano note remain)
    sc.cut_music(E(23) + 0.05, tl.duration + 1, ramp=0.7)
    mix.score(sc)

    # ------------------------------------------------------------------ 2 Narration, music ducked under it
    if tl.lines and (ROOT / "build/voice").is_dir():
        mix.voice(tl.lines, ROOT / "build/voice")
        mix.duck("music", under="voice")
        mix.balance(12.5)

    # ------------------------------------------------------------------ 3 Ambience: room tone
    # opening -> gone before the red row; back for "mistakes raise no error"; gives way to the music at define; the ending returns to the opening layer
    room = lib("ambience", "329569")
    AMB = 1.0
    mix.loop(0.0, M("golden-end") - 0.1, room, AMB, bus="amb", fade=0.7)
    mix.loop(M("wrong"), M("define") + 0.9, room, AMB * 0.9, bus="amb", fade=0.9, start=3.0)
    mix.loop(M("end"), tl.duration, room, AMB * 0.8, bus="amb", fade=1.0, start=7.0)

    # ------------------------------------------------------------------ 4 Sound effects (one sound per picture event)
    bell = lib("ding", "soft-notifications-bell")
    # open: a soft alert as the customer bubble lands; very light typing as the agent answers; three faint ticks for three 200 OK lines
    mix.sample(M("open.bubble"), bell, 0.20, pan=-0.1, align="peak", note="bubble alert")
    mix.loop(M("open.reply"), M("open.reply") + 1.9, lib("typing", "447909"), 0.35, bus="sfx", fade=0.12, kind="typing", start=0.2)
    for i in range(3):
        mix.sample(M("open.ok") + 0.3 * i, mix.pick("tick", i + 1), 0.10 + 0.01 * i, pan=0.15 * (i - 1), align="peak", note="200 OK")

    # demo: one clean alert per green tick (pitch steps up); the "ready to ship" stamp is a soft, grey thud (not the film's hit)
    conf = [lib("ding", "confirmation-001"), lib("ding", "confirmation-002"), lib("ding", "confirmation-003")]
    for i in range(5):
        mix.sample(M("demo.ticks") + 0.42 * i, conf[i % 3], 0.13, pan=-0.12 + 0.06 * i, align="peak",
                   pitch=[0, 2, 3, 5, 7][i], note=f"tick {i + 1}")
    mix.sample(M("demo.stamp"), lib("impact", "soft-impact3"), 0.22, align="peak", pitch=-3, note="grey stamp, soft")

    # golden: paper as the card slides in; a very light click as "1 year" and "36 months" line up (light, so it does not cover the words)
    acc = Score(tl.duration, bpm=72)
    acc.paper(M("golden.slide"), g=0.30)
    mix.sample(M("golden.align"), lib("click", "toggle-001"), 0.16, align="peak", note="align click")

    # hush: the quietest moment of the film. One very low heartbeat as the row turns red
    acc.heartbeat(M("hush.red"), g=1.0)
    # wrong: a low piano note (A1) as the title appears; the two lines after it get no sound: silence
    acc.piano("A1", M("wrong.title") - 0.14, vel=0.55, length=7.0)

    # define: a light pluck per highlighted field (rising); a rising run as six stage nodes appear (A minor pentatonic)
    pl = [lib("pop", "pluck-001"), lib("pop", "pluck-002")]
    for i, off in enumerate((0.0, 0.9, 2.0)):
        mix.sample(M("define.fields") + off, pl[i % 2], 0.20, align="peak", pitch=2 * i, note=f"field {i + 1}")
    for i, n in enumerate(["A4", "C5", "D5", "E5", "G5", "A5"]):
        mix.put(M("define.ring") + 0.11 * i, synth.blip(hz(n), dur=0.5, tau=0.16), 0.11 - 0.009 * i,
                pan=-0.2 + 0.08 * i, kind="blip", note=f"stage {i + 1} {n}")

    # trace: a small dull hit on the failed row; three sinking drops as three panels open (on "session, trace, step");
    #        the step block lights; a few keystrokes for the edit; a clean confirmation on "evaluate again"
    mix.sample(M("trace.fail"), lib("impact", "fs745291"), 0.16, align="peak", pitch=-4, note="fail")
    for i, k in enumerate(("drop-001", "drop-002", "drop-003")):
        mix.sample(M(f"trace.drill{i + 1}"), lib("pop", k), 0.20 - 0.015 * i, align="peak", pitch=-2 * i, note=f"drill {i + 1}")
    mix.sample(M("trace.step"), lib("ui-blip", "rollover1"), 0.18, align="peak", note="step block")
    mix.typing(M("trace.edit"), M("trace.edit") + 0.7, 5, gain=(0.05, 0.09))
    mix.sample(M("trace.rerun") - 0.02, lib("click", "click-001"), 0.20, align="peak", note="button")
    mix.sample(M("trace.rerun"), lib("ding", "confirmation-001"), 0.14, align="peak", pitch=2, note="confirm")

    # gate: 17 cards flip (ticks get denser and louder); four checks, each higher; a light sound as the score settles;
    #       the release stamp = the film's only heavy hit; the failed card floats up
    t = M("gate.cards")
    mix.sample(t + 0.16, mix.pick("tick", 0), 0.16, pan=-0.2, align="peak", note="card 1, warranty")
    for i in range(1, 17):
        mix.sample(t + 1.0 + 0.075 * (i - 1) + 0.09, mix.pick("tick", i), 0.10 + 0.08 * i / 16, pan=(-0.2, 0.2)[i % 2], align="peak", pitch=(i % 3) - 1, note=f"card {i + 1}")
    for i, (m, n) in enumerate(zip(("gate.gate1", "gate.gate2", "gate.gate3", "gate.gate4"), ("A4", "C5", "E5", "A5"))):
        mix.put(M(m), synth.blip(hz(n), dur=0.45, tau=0.14), 0.12 + 0.012 * i, pan=-0.15 + 0.1 * i, kind="blip", note=f"check {i + 1} {n}")
    mix.sample(M("gate.score"), lib("pop", "kit-fs-776016"), 0.15, align="peak", note="score")
    mix.sample(pas + 0.5 * F, lib("impact", "impactsoft-heavy-000"), 0.34, align="peak", note="release, heavy hit")
    mix.sample(M("gate.lift"), lib("transition", "broomstick-whoosh-3"), 0.12, align="peak", note="float up")

    # loop: a new case flows back along the arc (a slide); two versions stack, the second thicker; one glint as the ring turns
    mix.put(M("loop.inflow"), synth.whoosh(0.9, 420, 1900, peak=0.7), 0.45, pan=0.1, kind="whoosh", note="flow back")
    mix.sample(M("loop.v1"), lib("impact", "impactsoft-heavy-001"), 0.16, align="peak", pitch=-2, note="version 1")
    mix.sample(M("loop.v2"), lib("impact", "impactsoft-heavy-001"), 0.19, align="peak", pitch=-4, note="version 2")
    acc.glint(M("loop.spin"), g=0.5, f=hz("E6"))

    # core: a light pluck per product tag, rising; two blocks line up = the answer to the opening click, this time with a confirmation
    t = M("core.labels")
    for i in range(6):
        mix.sample(t + 0.55 * i, pl[i % 2], 0.17, pan=-0.2 + 0.08 * i, align="peak", pitch=i, note=f"tag {i + 1}")
    mix.sample(M("core.pair"), lib("click", "toggle-001"), 0.14, align="peak", note="align click")
    mix.sample(M("core.pair") + 0.03, lib("ding", "confirmation-002"), 0.09, align="peak", pitch=-2, note="landed")

    # end: the same alert returns (two steps higher: fixed); one piano note (A2) on the second line, ringing to the end
    mix.sample(M("end.fixed"), bell, 0.22, pan=-0.1, align="peak", pitch=2, note="fixed")
    acc.piano("A2", M("end.line2") - 0.10, vel=0.5 * 0.08 / ACC_GAIN["piano"], length=6.6)

    # single piano notes, heartbeat, paper, glint: with reverb, on the sfx bus
    L, R = acc.music_stems(reverb=True)
    sl, sr = acc.buses["sfx"]
    al, ar = acc.buses["amb"]
    mix.put_stereo(0.0, L, R, ACC_GAIN["piano"], bus="sfx", kind="piano", note="A1 @wrong.title / A2 @end.line2")
    mix.put_stereo(0.0, sl, sr, ACC_GAIN["sfx"], bus="sfx", kind="paper/glint", note="paper @golden.slide, glint @loop.spin")
    mix.put_stereo(0.0, al, ar, ACC_GAIN["amb"], bus="sfx", kind="heartbeat", note="@hush.red")
    mix.cue("piano", M("wrong.title"), "A1")
    mix.cue("piano", M("end.line2"), "A2")
    mix.cue("heartbeat", M("hush.red"), "")
