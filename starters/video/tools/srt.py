# -*- coding: utf-8 -*-
"""Generate the subtitle file renders/<id>.srt from tools/timeline.json (4.3 Multi-version export).
Lines that show no subtitle on screen (nosub) still appear in the .srt: the .srt is used for accessibility, sharing and re-editing, so it must be complete.
Dialogue lines (with "who") get the speaker in front, for example "CTO: ".
For lines whose on-screen subtitle is deliberately shortened (for example the keyword is left to the picture), put "srt" on the line in tools/script.json to give the full subtitle."""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
TL = json.loads((ROOT / "tools/timeline.json").read_text())
SRT = {l["id"]: l["srt"] for l in json.loads((ROOT / "tools/script.json").read_text())["lines"] if "srt" in l}
PID = json.loads((ROOT / "meta.json").read_text())["id"]
WHO = {"cto": "CTO"}


def ts(x):
    ms = int(round(x * 1000))
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


lines = TL["lines"]
out = []
for k, l in enumerate(lines):
    nxt = lines[k + 1]["start"] if k + 1 < len(lines) else TL["duration"]
    end = min(l["end"] + 0.4, nxt - 0.08 - 0.02)          # the next cue starts 0.08 s early; leave another 0.02 s here so they do not overlap
    who = WHO.get(l.get("who"), l.get("who"))
    out.append(f"{k + 1}\n{ts(max(0, l['start'] - 0.08))} --> {ts(end)}\n{(who + ': ') if who else ''}{SRT.get(l['id'], l['sub'])}\n")
(ROOT / "renders").mkdir(exist_ok=True)
p = ROOT / "renders" / f"{PID}.srt"
p.write_text("\n".join(out), encoding="utf-8")
print(f"{p.relative_to(ROOT)}: {len(out)} cues")
