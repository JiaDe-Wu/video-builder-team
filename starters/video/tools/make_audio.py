# -*- coding: utf-8 -*-
"""
Score example: read tools/timeline.json and tools/music.json, arrange with sound_kit, mix in the narration, write assets/mix_raw.wav and build/cues.json.
Adapt this for each film: chord progressions, pauses and accents all hang on the narration lines (S(id)/E(id)/D(id)), so picture and sound share one clock.

tools/music.json (optional):
  {"file": "/absolute/path/licensed-track.wav", "gain_db": -6, "at": 0, "until": null}   use it when there is a licensed track; the synthesized part is then only an accent
  {"cuts": [{"from": 18.2, "to": 21.9}]}                                  ranges where the music drops out completely
"""
import json
import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))
from sound_kit import Score  # noqa: E402

TLJ = json.loads((HERE / "timeline.json").read_text())
TL = {l["id"]: l for l in TLJ["lines"]}
S, E, D = (lambda i: TL[i]["start"]), (lambda i: TL[i]["end"]), (lambda i: TL[i]["dur"])
DUR = TLJ["duration"]
MUS = json.loads((HERE / "music.json").read_text()) if (HERE / "music.json").exists() else {}

sc = Score(DUR, bpm=MUS.get("bpm", 72))
if MUS.get("file"):
    sc.place_file(MUS["file"], at=MUS.get("at", 0), gain_db=MUS.get("gain_db", -6), until=MUS.get("until"))
else:
    sc.progression(["Am", "F", "C", "G"], 0.0, DUR - 1.0, "arp", 0.2, 0.08)
for c in MUS.get("cuts", []):
    sc.cut_music(c["from"], c["to"])
LR = sc.mix_voice(TLJ["lines"], ROOT / "build/voice")
(ROOT / "build").mkdir(exist_ok=True)
sc.write(ROOT / "assets/mix_raw.wav", LR, ROOT / "build/cues.json")
print(f"mix_raw.wav {DUR}s, {len(sc.cues)} sound effects and pauses")
