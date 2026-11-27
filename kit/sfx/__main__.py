# Ported from elvarofficial/teardown sfx/__main__.py @ a91262ac1109051e014662d42ecb0b7bc1f113b1
#   https://github.com/elvarofficial/teardown (from whaleyxbt/claude-motion sfx/__main__.py @ e627941)
# MIT License. Copyright (c) 2026 elvarofficial; Copyright (c) 2026 whaleyxbt. Full text: kit/sfx/LICENSE
# Changes for Video-DLC: finds the project (project.json above the cue sheet) and reads its tools/timeline.json,
# tools/marks.json, tools/beats.json; loudness target from spec/film.json, else project.json loudness_lufs, else -15;
# ceiling = true_peak_max - 1 dB; puts the project's tools/ on sys.path (sound_kit, beats); --stem, --stems, --cues,
# --library; prints ffmpeg's ebur128 reading of the written file next to the engine's own.
"""CLI: render a cue sheet, or list the generators / library sounds.

    cd <project> && PYTHONPATH=<video-dlc>/kit python3 -m sfx tools/sound.py
    python3 -m sfx cue.py --timeline t.json --marks m.json --out x.wav     (outside a project)
"""

import argparse
import importlib.util
import inspect
import json
import os
import re
import subprocess
import sys
from pathlib import Path

from . import library, score_kit, synth
from .mix import Mix
from .timeline import Timeline


def list_generators():
    for mod in (synth, score_kit):
        print(f"# {mod.__name__}")
        for name, fn in inspect.getmembers(mod, inspect.isfunction):
            if fn.__module__ != mod.__name__ or name.startswith("_"):
                continue
            doc = (fn.__doc__ or "").strip().splitlines()[0] if fn.__doc__ else ""
            print(f"{name}{inspect.signature(fn)}\n    {doc}")


def list_library(cat=None):
    xs = library.entries()
    if not xs:
        print(f"no sfx entries in {library.MANIFEST}")
        return
    cats = {}
    for a in xs:
        cats.setdefault((a.get("tags") or {}).get("category"), []).append(a)
    for c in sorted(cats, key=str):
        if cat and c != cat:
            continue
        items = sorted(cats[c], key=lambda a: (not a["tags"].get("kit"), a["id"]))
        print(f"# {c} ({len(items)})")
        for a in items:
            t = a.get("tags") or {}
            flag = ("kit " if t.get("kit") else "    ") + ("game" if t.get("tone") == "game" else "DEFECT" if t.get("defect") else "    ")
            print(f"  {a['id']:<58} {t.get('seconds', 0):>5.2f}s {flag} {a.get('status', ''):<10} {t.get('author', '')}")


def load_cues(path):
    spec = importlib.util.spec_from_file_location("cues", path)
    cues = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(cues)
    if not hasattr(cues, "score"):
        sys.exit(f"{path} needs a score(mix, tl) function")
    return cues


def find_project(start):
    p = Path(start).resolve()
    for d in [p] + list(p.parents):
        if (d / "project.json").exists():
            return d
    return None


def ebur128(path):
    try:
        r = subprocess.run([library.FFMPEG, "-hide_banner", "-nostats", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"],
                           capture_output=True, text=True)
    except FileNotFoundError:
        return None
    s = r.stderr[r.stderr.rfind("Summary"):]
    i, p = re.search(r"I:\s+(-?[\d.]+) LUFS", s), re.search(r"Peak:\s+(-?[\d.]+) dBFS", s)
    return (float(i.group(1)) if i else None, float(p.group(1)) if p else None)


def main():
    ap = argparse.ArgumentParser(prog="python3 -m sfx", description="Render a cue sheet to a mastered WAV.")
    ap.add_argument("cues", nargs="?", help="cue sheet: a .py file with score(mix, tl)")
    ap.add_argument("--project", help="project folder (default: the folder with project.json above the cue sheet)")
    ap.add_argument("--timeline", help="narration timeline JSON (default: the cue sheet's TIMELINE, else <project>/tools/timeline.json)")
    ap.add_argument("--marks", help="named moments JSON (default: MARKS, else <project>/tools/marks.json)")
    ap.add_argument("--beats", help="BPM grid JSON (default: BEATS, else <project>/tools/beats.json)")
    ap.add_argument("--duration", type=float, help="seconds (default: DURATION, else from the timeline / marks / beats)")
    ap.add_argument("--out", help="output WAV (default: the cue sheet's OUT, else <project>/build/sound.wav)")
    ap.add_argument("--cues-out", dest="cues_out", help="cues JSON (default: CUES, else <out>.cues.json)")
    ap.add_argument("--lufs", type=float, help="loudness target (default: spec/film.json, else project.json loudness_lufs, else -15)")
    ap.add_argument("--ceiling", type=float, help="true-peak ceiling of the WAV in dBTP (default: true_peak_max - 1 = -2)")
    ap.add_argument("--stem", action="store_true", help="no loudness normalisation, only the ceiling (a stem mixed elsewhere)")
    ap.add_argument("--stems", action="store_true", help="also write each bus as <out>.<bus>.wav (before mastering)")
    ap.add_argument("--list", action="store_true", help="list sound generators and exit")
    ap.add_argument("--library", nargs="?", const="", metavar="CATEGORY", help="list library sounds (one category) and exit")
    args = ap.parse_args()

    if args.list:
        list_generators()
        return
    if args.library is not None:
        list_library(args.library or None)
        return
    if not args.cues:
        ap.error("pass a cue sheet, --list or --library")

    cue_path = Path(args.cues).resolve()
    proj = Path(args.project).resolve() if args.project else find_project(cue_path.parent)
    if proj and (proj / "tools").is_dir():
        sys.path.insert(0, str(proj / "tools"))          # sound_kit.py, beats.py of this project
    cues = load_cues(str(cue_path))

    def pick(flag, var, default):
        if flag:
            return Path(flag).resolve()
        if getattr(cues, var, None):
            return (cue_path.parent / getattr(cues, var)).resolve()
        return default if default and default.exists() else None

    tools = proj / "tools" if proj else None
    timeline = pick(args.timeline, "TIMELINE", tools / "timeline.json" if tools else None)
    marks = pick(args.marks, "MARKS", tools / "marks.json" if tools else None)
    beats = pick(args.beats, "BEATS", tools / "beats.json" if tools else None)

    pj = json.loads((proj / "project.json").read_text(encoding="utf-8")) if proj else {}
    film = {}
    if proj and (proj / "spec/film.json").exists():
        film = json.loads((proj / "spec/film.json").read_text(encoding="utf-8"))
    loud = film.get("loudness") or {}
    if args.lufs is not None:
        target, src = args.lufs, "--lufs"
    elif loud.get("target") is not None:
        target, src = float(loud["target"]), "spec/film.json"
    elif "loudness_lufs" in pj:
        target, src = float(pj["loudness_lufs"]), "project.json"
    elif not proj and getattr(cues, "TARGET_LUFS", None) is not None:
        target, src = float(cues.TARGET_LUFS), "cue sheet"
    else:
        target, src = -15.0, "default"
    if proj and getattr(cues, "TARGET_LUFS", None) is not None and float(cues.TARGET_LUFS) != target:
        print(f"note: cue sheet TARGET_LUFS {cues.TARGET_LUFS} ignored; the project says {target} ({src})")
    tp_max = float(loud.get("true_peak_max", -1.0))
    ceiling = args.ceiling if args.ceiling is not None else getattr(cues, "CEILING_DB", tp_max - 1.0)

    tl = Timeline.load(timeline, marks, beats, duration=args.duration or getattr(cues, "DURATION", None), fps=pj.get("fps"))
    base = proj or Path.cwd()
    out = Path(args.out).resolve() if args.out else (base / getattr(cues, "OUT", "build/sound.wav")).resolve()
    cues_out = (Path(args.cues_out).resolve() if args.cues_out else
                (base / cues.CUES).resolve() if getattr(cues, "CUES", None) else out.with_suffix(".cues.json"))

    mix = Mix(tl.duration, seed=getattr(cues, "SEED", 11), pan_limit=getattr(cues, "PAN_LIMIT", 0.3), fps=tl.fps)
    cues.score(mix, tl)
    normalize = not (args.stem or getattr(cues, "MASTER", True) is False)
    st = mix.master(target_lufs=target, ceiling_db=ceiling, normalize=normalize)
    mix.write(str(out), cues_path=str(cues_out), stems_dir=str(out.parent) if args.stems else None)
    rel = lambda p: os.path.relpath(p, base) if p else "—"
    print(f"anchors: timeline {rel(timeline)}, marks {rel(marks)} ({len(tl.marks)}), beats {rel(beats)}; "
          f"{len(tl.lines)} lines, {tl.duration:.2f} s")
    print(f"wrote {rel(out)}: {mix.count} sounds, {len(mix.cues)} cues -> {rel(cues_out)}; "
          f"library takes {sum(mix.used.values())} ({len(mix.used)} distinct)")
    tgt = f"target {target} ({src})" if normalize else "stem: not normalised"
    mu = f", music {st['music_under_voice_db']} dB under voice" if st.get("music_under_voice_db") is not None else ""
    print(f"engine: {st['lufs']:.1f} LUFS ({tgt}), true peak {st['true_peak_db']:.1f} dBTP (ceiling {ceiling}), "
          f"gain {st['gain_db']:+.1f} dB, limiter {st['limiter_gr_db']:.1f} dB{mu}")
    if st.get("buses_lufs"):
        print("buses (LUFS at the master gain, before the limiter): " + ", ".join(f"{b} {v}" for b, v in st["buses_lufs"].items()))
    m = ebur128(str(out))
    if m:
        print(f"ffmpeg ebur128: {m[0]} LUFS, true peak {m[1]} dBFS")


if __name__ == "__main__":
    main()
