# -*- coding: utf-8 -*-
"""
Sample library: from the portfolio knowledge/portfolio.md, generate knowledge/samples.json and the poster frame and still frames of every film (assets/previews/samples/).
The "sample library" card of the production-team app reads samples.json; rerun this when the portfolio changes (a new film registered in 4.5).

  python3 tools/samples.py          regenerate (existing poster frames are not re-extracted if the final film has not changed)
  python3 tools/samples.py --force  re-extract everything

Per film: form, world, engine, status and date from the portfolio's film-list section; angle, hook and payoff from its direction-register section; title and one-line description from its sample-library-display section.
The final film is the newest file in renders/: names containing "delivery" first, then "sound", then those without "draft". Paths are relative to the samples root (the parent of the Video-DLC repository).
Poster frame: one frame each at 20%, 35%, 50% and 65% of the duration; the frame with the most picture content is used (largest grayscale standard deviation, to avoid black and blank frames).

The portfolio sections are found by keyword in the "## " heading (case-insensitive): "film list", "direction register", "display".
"""
from __future__ import annotations

import io
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SAMPLES_ROOT = ROOT.parent
OUT = ROOT / "knowledge/samples.json"
PREV = ROOT / "assets/previews/samples"
sys.path.insert(0, str(ROOT / "tools"))
from capabilities import form_cards  # noqa: E402


def table(md: str, heading: str) -> list[list[str]]:
    """Data rows of the first table in a section (header and separator rows removed), each row split into cells.
    `heading` is a keyword matched case-insensitively against the "## " headings."""
    m = re.search(r"^## [^\n]*" + re.escape(heading) + r"[^\n]*\n", md, re.M | re.I)
    if not m:
        return []
    rows = []
    for line in md[m.end():].split("\n## ", 1)[0].splitlines():
        if not line.startswith("|") or set(line.replace("|", "").strip()) <= set("-: "):
            continue
        rows.append([c.strip() for c in line.strip().strip("|").split("|")])
    return rows[1:]  # drop the header row


def code(cell: str) -> str:
    m = re.search(r"`([^`]+)`", cell)
    return m.group(1) if m else cell.strip()


def pick_video(d: Path) -> Path | None:
    vids = [v for v in (d / "renders").glob("*.mp4") if v.is_file()] if (d / "renders").is_dir() else []
    if not vids:
        return None
    rank = lambda v: (("delivery" in v.name) * 4 + ("sound" in v.name) * 2 + ("draft" not in v.name) * 1, v.stat().st_mtime)  # noqa: E731
    return max(vids, key=rank)


def duration(v: Path) -> float:
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(v)],
                       capture_output=True, text=True)
    try:
        return round(float(r.stdout.strip()), 1)
    except ValueError:
        return 0.0


def frame(v: Path, t: float):
    from PIL import Image
    r = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{t:.2f}", "-i", str(v), "-frames:v", "1", "-f", "image2pipe",
                        "-vcodec", "png", "-"], capture_output=True)
    return Image.open(io.BytesIO(r.stdout)).convert("RGB") if r.stdout else None


def stills(v: Path, dur: float, sid: str, force: bool) -> tuple[str | None, list[str]]:
    from PIL import ImageStat
    PREV.mkdir(parents=True, exist_ok=True)
    poster = PREV / f"{sid}.jpg"
    shots = [PREV / f"{sid}-{i}.jpg" for i in range(4)]
    stamp = PREV / f"{sid}.src"
    key = f"{v.name}:{v.stat().st_mtime:.0f}:{v.stat().st_size}"
    if not force and poster.exists() and all(s.exists() for s in shots) and stamp.exists() and stamp.read_text() == key:
        return rel(poster), [rel(s) for s in shots]
    frames = []
    for k, f in enumerate((0.2, 0.35, 0.5, 0.65)):
        im = frame(v, max(0.0, dur * f))
        if im is None:
            continue
        score = ImageStat.Stat(im.convert("L")).stddev[0]
        frames.append((score, k, im))
        small = im.copy()
        small.thumbnail((480, 270))
        small.save(shots[k], quality=82)
    if not frames:
        return None, []
    best = max(frames, key=lambda x: x[0])[2].copy()
    best.thumbnail((960, 540))
    best.save(poster, quality=85)
    stamp.write_text(key)
    return rel(poster), [rel(s) for s in shots if s.exists()]


def rel(p: Path) -> str:
    return str(p.resolve().relative_to(SAMPLES_ROOT.resolve()))


def main() -> None:
    force = "--force" in sys.argv
    md = (ROOT / "knowledge/portfolio.md").read_text(encoding="utf-8")
    films = table(md, "film list")
    directions = {code(r[1]): r for r in table(md, "direction register") if len(r) >= 6}
    shown = {code(r[0]): r for r in table(md, "display") if len(r) >= 3}
    forms = form_cards()
    out = []
    for r in films:
        if len(r) < 9:
            continue
        sid = code(r[1])
        d = SAMPLES_ROOT / sid
        v = pick_video(d)
        if v is None:
            print(f"skipping {sid}: no mp4 in renders/", file=sys.stderr)
            continue
        dur = duration(v)
        poster, shots = stills(v, dur, sid, force)
        form = code(r[3]) if "`" in r[3] else ""
        fc = forms.get(form, {})
        dr = directions.get(sid)
        disp = shown.get(sid)
        out.append({
            "id": sid, "n": int(r[0]) if r[0].isdigit() else len(out) + 1, "date": r[2],
            "title": disp[1] if disp else sid, "line": disp[2] if disp else "",
            "form": form, "form_name": fc.get("name", ""), "group": fc.get("group", ""),
            "world": code(r[4]), "engine": code(r[5]), "duration_s": dur, "status": r[7],
            "angle": dr[2] if dr else "", "hook": dr[4] if dr else "", "payoff": dr[5] if dr else "",
            "video": rel(v), "poster": poster, "stills": shots, "bytes": v.stat().st_size,
        })
    out.sort(key=lambda s: -s["n"])  # newest first
    OUT.write_text(json.dumps({"root": str(SAMPLES_ROOT), "samples": out}, ensure_ascii=False, indent=1) + "\n",
                   encoding="utf-8")
    print(f"wrote {OUT.relative_to(ROOT)}: {len(out)} sample films, poster frames in {PREV.relative_to(ROOT)}/")


if __name__ == "__main__":
    main()
