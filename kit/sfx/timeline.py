# Video Builder team (not ported): the four anchor types (narration lines, marks, beats, units), read from a project's tools/.
# claude-motion's and teardown's cue sheets read one nested timeline JSON (tl["s1"]["title"]); that still works,
# because Timeline is the raw timeline dict plus anchor helpers.
"""Anchors for cue sheets: every time comes from a file the picture also reads, never a typed number.

  tl.S(id) / tl.E(id) / tl.D(id) / tl.at_line(id, frac)   narration line start / end / length   tools/timeline.json "lines"
  tl.M(name)                                               named moment (mark, at_mark)          tools/marks.json "marks"
  tl.B(bar, beat=1)  or  tl.B("3.2")                       bar.beat on the BPM grid (beat)       tools/beats.json
  tl.U(id, frac=0)                                         unit                                   tools/timeline.json "units"
  tl.section(name)                                         start of a beats.json section
  tl.duration, tl.lines, tl.marks (name -> t), tl.beats (the beats.json dict), tl.fps

beats.json (1.7 Timing, or starter/tools/beats.py from a track):
  {"bpm": 120, "start": 0.5, "beats_per_bar": 4, "sections": [{"name": "intro", "bar": 1, "t": 0.5}, ...], "drop": 16.5}
marks.json: {"duration": 25.0, "marks": [{"name": "reveal", "t": 18.4}, ...]}
"""

import json
from pathlib import Path


def bar_beat(beats, bar, beat=1):
    """Seconds of bar.beat (both 1-based; beat may be fractional, 2.5 = the and of 2) on a beats.json grid.

    Same formula as starter/tools/beats.py bar_beat(): start + ((bar - 1) * beats_per_bar + beat - 1) * 60 / bpm.
    """
    if isinstance(bar, str):
        b, _, k = bar.partition(".")
        bar, beat = int(b), float(k or 1)
    bpb = int(beats.get("beats_per_bar", 4))
    return float(beats.get("start", 0.0)) + ((bar - 1) * bpb + (beat - 1)) * 60.0 / float(beats["bpm"])


def _read(p):
    return json.loads(Path(p).read_text(encoding="utf-8")) if p and Path(p).exists() else None


class Timeline(dict):
    def __init__(self, raw=None, marks=None, beats=None, duration=None, fps=None):
        super().__init__(raw or {})
        self.lines = list(self.get("lines") or [])
        self._line = {l["id"]: l for l in self.lines if "id" in l}
        self.units = {u["id"]: u for u in (self.get("units") or []) if isinstance(u, dict) and "id" in u}
        self.marks = {}
        for src in (self.get("marks"), (marks or {}).get("marks") if isinstance(marks, dict) else marks):
            if isinstance(src, dict):
                self.marks.update({k: float(v) for k, v in src.items()})
            elif isinstance(src, list):
                self.marks.update({m["name"]: float(m["t"]) for m in src})
        self.beats = beats if beats and beats.get("bpm") else None
        self.fps = fps or self.get("fps") or 30
        d = duration or self.get("duration")
        if not d and isinstance(marks, dict):
            d = marks.get("duration")
        if not d and self.lines:
            d = max(l.get("end", l.get("start", 0) + l.get("dur", 0)) for l in self.lines) + 3.0
        if not d and self.beats:
            d = self.beats.get("duration")
        if not d:
            raise ValueError("no duration: give one in timeline.json, marks.json, beats.json, the cue sheet (DURATION) or --duration")
        self.duration = float(d)
        self["duration"] = self.duration

    # ---------------------------------------------------------------- anchors
    def _l(self, i):
        if i not in self._line:
            raise KeyError(f"line {i} not in tools/timeline.json (have {sorted(self._line)})")
        return self._line[i]

    def S(self, i):
        return float(self._l(i)["start"])

    def E(self, i):
        l = self._l(i)
        return float(l.get("end", l["start"] + l["dur"]))

    def D(self, i):
        l = self._l(i)
        return float(l.get("dur", self.E(i) - l["start"]))

    def at_line(self, i, frac=0.0):
        return self.S(i) + frac * self.D(i)

    def M(self, name):
        if name not in self.marks:
            raise KeyError(f"mark {name!r} not in tools/marks.json (have {sorted(self.marks)})")
        return self.marks[name]

    def B(self, bar, beat=1):
        if not self.beats:
            raise KeyError("no BPM grid: tools/beats.json is missing or has no bpm")
        return bar_beat(self.beats, bar, beat)

    def U(self, i, frac=0.0):
        u = self.units.get(i)
        if not u:
            raise KeyError(f"unit {i} not in tools/timeline.json units")
        start = float(u["start"])
        dur = float(u.get("dur", u.get("end", start) - start))
        return start + frac * dur

    def section(self, name):
        for s in (self.beats or {}).get("sections", []):
            if s.get("name") == name:
                return float(s["t"]) if "t" in s else self.B(int(s["bar"]))
        raise KeyError(f"section {name!r} not in tools/beats.json")

    @property
    def frame(self):
        return 1.0 / self.fps

    # ---------------------------------------------------------------- loading
    @classmethod
    def load(cls, timeline=None, marks=None, beats=None, duration=None, fps=None):
        return cls(_read(timeline), _read(marks), _read(beats), duration=duration, fps=fps)
