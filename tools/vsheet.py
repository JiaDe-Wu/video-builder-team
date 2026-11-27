# -*- coding: utf-8 -*-
"""
Contact sheet of the final film: pull frames from a rendered video at chosen times, label each cell with the time (and the beat name), and tile them into a sheet. This is the reviewer's eyes: an agent cannot watch video, only look at frames.

  python3 tools/vsheet.py <video> --marks tools/marks.json          one frame 0.3 s after each mark (named moment) settles (change with --offset)
  python3 tools/vsheet.py <video> --beats tools/beats.json          beat grid (bpm, start, beats per bar): 0.3 s after beat 1 of every bar
  python3 tools/vsheet.py <video> --timeline tools/timeline.json    start and end of every narration line (+0.3 s each)
  python3 tools/vsheet.py <video> --every 2.5                       evenly spaced
  python3 tools/vsheet.py <video> --from 9.4 --to 10.6 --every 0.2  look at one transition every 0.2 s
  python3 tools/vsheet.py <video> --cuts [--top 12]               find the moments where the picture changes most (cuts, transitions); 0.4 s either side, one frame per 0.1 s
  python3 tools/vsheet.py <video> 2.3 4.5 6.9                       explicit times
  python3 tools/vsheet.py <video> --phone --marks tools/marks.json  phone size: every cell scaled to 360 px wide, to check whether the text is still readable

Options: --cols 4  --size 480 (long side of each cell: width for landscape, height for portrait; cells follow the video's own aspect ratio)  --out <dir> (default <video name>_sheets/)  --name <sheet name>
Portrait (1080x1920) and square (1080x1080) videos keep their ratio, nothing is squashed; --phone makes each cell 360 px wide, which for portrait is the size of a phone held upright.
At most --per 16 cells per sheet; more are split over several sheets. The path of each sheet is printed; the times are also written to <sheet>.json, to be quoted in the review report.

The method comes from the sheet.mjs of teardown / claude-motion (MIT, github.com/elvarofficial/teardown, github.com/whaleyxbt/claude-motion):
look after the beat has settled, scan transitions frame by frame, and look at the encoded film rather than the source files. The ffmpeg on this machine has no drawtext, so labels are drawn with Pillow.
"""
from __future__ import annotations

import argparse
import io
import json
import re
import subprocess
import sys
from pathlib import Path

# Mandarin labels only: the first two entries are CJK-capable macOS fonts (Latin text renders in them too); Arial is the Latin fallback
FONTS = ["/System/Library/Fonts/Hiragino Sans GB.ttc", "/System/Library/Fonts/STHeiti Medium.ttc",
         "/System/Library/Fonts/Supplemental/Arial.ttf",
         # Linux fallbacks (Latin; CJK-capable Noto first)
         "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
         "/usr/share/fonts/dejavu/DejaVuSans.ttf", "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf"]


def duration(video: Path) -> float:
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(video)],
                       capture_output=True, text=True)
    return float(r.stdout.strip() or 0)


def frame_size(video: Path) -> tuple[int, int]:
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height",
                        "-of", "csv=p=0", str(video)], capture_output=True, text=True)
    try:
        w, h = (int(x) for x in r.stdout.strip().splitlines()[0].split(",")[:2])
        return w, h
    except (ValueError, IndexError):
        return 1920, 1080


def frame(video: Path, t: float):
    from PIL import Image
    r = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{t:.3f}", "-i", str(video), "-frames:v", "1",
                        "-f", "image2pipe", "-vcodec", "png", "-"], capture_output=True)
    return Image.open(io.BytesIO(r.stdout)).convert("RGB") if r.stdout else None


def scene_cuts(video: Path, top: int = 12) -> list[float]:
    """The moments where the picture changes most: sample one 160x90 grayscale frame every 0.1 s, compute the mean difference between neighbouring frames,
    keep the peaks above 3x the median, at least 1 s apart, at most top of them. For motion films with a flat light background the ffmpeg scene score is very low (measured maximum 0.12), so its threshold is not used."""
    w, h = 160, 90
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(video), "-vf", f"fps=10,scale={w}:{h},format=gray",
                        "-f", "rawvideo", "-"], capture_output=True)
    n = w * h
    frames = [r.stdout[i:i + n] for i in range(0, len(r.stdout) - n + 1, n)]
    diffs = [sum(abs(x - y) for x, y in zip(a, b)) / n for a, b in zip(frames, frames[1:])]
    if not diffs:
        return []
    med = sorted(diffs)[len(diffs) // 2]
    floor = max(3 * med, 1.0)
    peaks = sorted(((d, (i + 1) / 10) for i, d in enumerate(diffs) if d >= floor), reverse=True)
    out: list[float] = []
    for d, t in peaks:
        if all(abs(t - u) >= 1.0 for u in out):
            out.append(round(t, 2))
        if len(out) >= top:
            break
    return sorted(out)


def font(size: int):
    from PIL import ImageFont
    for f in FONTS:
        try:
            return ImageFont.truetype(f, size)
        except OSError:
            continue
    return ImageFont.load_default()


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("video")
    ap.add_argument("times", nargs="*", type=float)
    ap.add_argument("--marks")
    ap.add_argument("--beats")
    ap.add_argument("--timeline")
    ap.add_argument("--every", type=float)
    ap.add_argument("--from", dest="t0", type=float, default=0.0)
    ap.add_argument("--to", dest="t1", type=float)
    ap.add_argument("--cuts", action="store_true")
    ap.add_argument("--top", type=int, default=12)
    ap.add_argument("--offset", type=float, default=0.3)
    ap.add_argument("--phone", action="store_true")
    ap.add_argument("--cols", type=int, default=4)
    ap.add_argument("--size", type=int, default=480)
    ap.add_argument("--per", type=int, default=16)
    ap.add_argument("--out")
    ap.add_argument("--name")
    a = ap.parse_args()

    from PIL import Image, ImageDraw
    video = Path(a.video)
    if not video.is_file():
        sys.exit(f"vsheet: cannot find {video}")
    dur = duration(video)
    picks: list[tuple[float, str]] = []
    name = a.name
    if a.times:
        picks = [(t, "") for t in a.times]
        name = name or "picked"
    elif a.marks:
        d = json.loads(Path(a.marks).read_text(encoding="utf-8"))
        picks = [(float(m["t"]) + a.offset, str(m.get("name", ""))) for m in d.get("marks", [])]
        name = name or "marks"
    elif a.beats:
        d = json.loads(Path(a.beats).read_text(encoding="utf-8"))
        bpm, start, per = float(d["bpm"]), float(d.get("start", 0)), int(d.get("beats_per_bar", 4))
        bar_s, k = 60.0 / bpm * per, 0
        while start + k * bar_s < dur:
            picks.append((start + k * bar_s + a.offset, f"bar {k + 1}"))
            k += 1
        name = name or "bars"
    elif a.timeline:
        d = json.loads(Path(a.timeline).read_text(encoding="utf-8"))
        for ln in d.get("lines", []):
            picks += [(float(ln["start"]) + a.offset, f"#{ln.get('id')} start"), (float(ln["end"]) - 0.1, f"#{ln.get('id')} end")]
        name = name or "lines"
    elif a.cuts:
        for c in scene_cuts(video, a.top):
            picks += [(round(c + k * 0.1, 3), f"cut {c:.2f}" if k == 0 else "") for k in range(-4, 5)]
        name = name or "cuts"
        if not picks:
            print("vsheet: no cuts found")
            return
    elif a.every:
        end = a.t1 if a.t1 is not None else dur
        t = a.t0
        while t <= end + 1e-6:
            picks.append((round(t, 3), ""))
            t += a.every
        name = name or (f"scrub-{a.t0:g}-{end:g}" if a.t1 is not None else f"every{a.every:g}")
    else:
        sys.exit("vsheet: give times, or one of --marks / --beats / --timeline / --every / --cuts")
    if a.phone:
        name += "-phone"
    eps = 0.05  # too close to the end of the film: ffmpeg cannot extract a frame
    seen, items = set(), []
    for t, lab in sorted(picks):
        t = round(min(max(t, 0.0), dur - eps), 2)
        if t not in seen:
            seen.add(t)
            items.append((t, lab))

    out_dir = Path(a.out) if a.out else video.with_name(video.stem + "_sheets")
    out_dir.mkdir(parents=True, exist_ok=True)
    vw, vh = frame_size(video)
    if a.phone:
        tw = 360
        th = round(tw * vh / vw)
    elif vh > vw:  # portrait: --size is the height of the cell
        th = a.size
        tw = round(th * vw / vh)
    else:
        tw = a.size
        th = round(tw * vh / vw)
    lab_font = font(max(14, tw // 22))
    sheets = []
    strip_h = max(22, tw // 14)  # the time label gets its own strip above the picture, so it does not cover the picture
    for s in range(0, len(items), a.per):
        chunk = items[s:s + a.per]
        rows = (len(chunk) + a.cols - 1) // a.cols
        pad = 6
        img = Image.new("RGB", (a.cols * (tw + pad) + pad, rows * (th + strip_h + pad) + pad), (40, 40, 44))
        d = ImageDraw.Draw(img)
        for i, (t, lab) in enumerate(chunk):
            fr = frame(video, t)
            x, y = pad + (i % a.cols) * (tw + pad), pad + (i // a.cols) * (th + strip_h + pad)
            d.rectangle((x, y, x + tw, y + strip_h), fill=(0, 0, 0))
            d.text((x + 6, y + (strip_h - lab_font.size) // 2 - 1), f"t={t:.2f}" + (f"  {lab}" if lab else ""), fill=(255, 255, 255), font=lab_font)
            if fr is not None:
                img.paste(fr.resize((tw, th)), (x, y + strip_h))
        path = out_dir / f"{name}-{s // a.per + 1}.jpg"
        img.save(path, quality=88)
        path.with_suffix(".json").write_text(json.dumps({"video": str(video), "times": [{"t": t, "label": l} for t, l in chunk]},
                                                        ensure_ascii=False, indent=1), encoding="utf-8")
        sheets.append(str(path))
    print(f"{len(items)} frames -> {len(sheets)} contact sheet(s):")
    for p in sheets:
        print(f"  {p}")


if __name__ == "__main__":
    main()
