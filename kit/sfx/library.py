# Video-DLC (not ported): the CC0 sample library in <video-dlc>/assets/sfx/, registered in assets/manifest.json
# as type "sfx" (tools/assets.py). Decoding with ffmpeg follows teardown's sample() (elvarofficial/teardown sfx/synth.py
# @ a91262a, MIT); category picking with variation follows Barty-Bart/motion-graphics sound-effects (@ 3d83d98, MIT):
# "Use one sound per cue. Vary takes within a category so repeats don't sound robotic."
"""Find and decode library sounds.

Names a cue sheet can pass to Mix.sample() / synth.sample():
  "sfx.pop.kit-fs-776016-pop-sfx-neutral"   manifest id
  "pop/fs-447910-plop.ogg"                  path inside assets/sfx/
  "fs-447910-plop.ogg"                      bare file name (teardown style), searched in assets/sfx/*/
  "/abs/path/to/file.wav"                   any file ffmpeg can read
pick("pop", i) returns the i-th take of a category (default-kit take first, then the others, cycling), skipping
deprecated entries, entries tagged with a defect, and game-tone sounds (shotcraft S1) unless asked.
"""

import json
import os
import subprocess
from pathlib import Path

import numpy as np

SR = 48000
FFMPEG = os.environ.get("FFMPEG", "ffmpeg")
ROOT = Path(__file__).resolve().parents[2]                    # <video-dlc>
ASSETS = Path(os.environ.get("VDLC_ASSETS", ROOT / "assets"))
SFX_DIR = Path(os.environ.get("VDLC_SFX", ASSETS / "sfx"))
MANIFEST = ASSETS / "manifest.json"

_cache = {}
_entries = None


def entries():
    """Library entries (type sfx) from assets/manifest.json, as a list of dicts with an absolute 'path'."""
    global _entries
    if _entries is None:
        out = []
        if MANIFEST.exists():
            for a in json.loads(MANIFEST.read_text(encoding="utf-8")).get("assets", []):
                if a.get("type") != "sfx":
                    continue
                p = Path(a["file"])
                a = dict(a, path=str(p if p.is_absolute() else ASSETS / p))
                out.append(a)
        _entries = out
    return _entries


def by_id(i):
    for a in entries():
        if a["id"] == i:
            return a
    return None


def category(cat, include_game=False, include_deprecated=False):
    """Entries of one category, default-kit take first, then by id."""
    xs = [a for a in entries() if (a.get("tags") or {}).get("category") == cat
          and (include_deprecated or a.get("status") != "deprecated")
          and (include_game or (a.get("tags") or {}).get("tone") != "game")
          and not (a.get("tags") or {}).get("defect")]
    return sorted(xs, key=lambda a: (not (a.get("tags") or {}).get("kit"), a["id"]))


def pick(cat, i=0, include_game=False):
    """Manifest id of the i-th take in a category (cycles), so repeated events get different takes."""
    xs = category(cat, include_game=include_game)
    if not xs:
        raise KeyError(f"no sfx in category {cat!r} (python3 -m sfx --library lists them)")
    return xs[i % len(xs)]["id"]


def resolve(name):
    """Path for an id, a path inside assets/sfx, a bare file name, or an absolute path."""
    name = str(name)
    p = Path(name)
    if p.is_absolute():
        return p
    a = by_id(name)
    if a:
        return Path(a["path"])
    if (SFX_DIR / name).exists():
        return SFX_DIR / name
    hits = sorted(SFX_DIR.glob(f"*/{name}"))
    if hits:
        return hits[0]
    if p.exists():
        return p.resolve()
    raise FileNotFoundError(f"sound {name!r} not found (id, category/file in {SFX_DIR}, file name, or a path)")


def meta(name):
    """Manifest entry for a name if it is a library sound, else None."""
    a = by_id(str(name))
    if a:
        return a
    try:
        path = str(resolve(name))
    except FileNotFoundError:
        return None
    for a in entries():
        if a["path"] == path:
            return a
    return None


def load(name, start=0.0, dur=None, channels=1):
    """Decode to float64 at 48 kHz: shape (n,) for mono, (2, n) for stereo. Cached per (path, start, dur, channels)."""
    path = resolve(name)
    key = (str(path), float(start), dur, channels)
    if key not in _cache:
        cmd = [FFMPEG, "-v", "error", "-ss", str(start), "-i", str(path)]
        if dur is not None:
            cmd += ["-t", str(dur)]
        cmd += ["-ac", str(channels), "-ar", str(SR), "-f", "f32le", "-"]
        raw = subprocess.run(cmd, check=True, capture_output=True).stdout
        x = np.frombuffer(raw, dtype=np.float32).astype(np.float64)
        _cache[key] = x if channels == 1 else x.reshape(-1, channels).T.copy()
    return _cache[key].copy()


def peak_time(x, smooth=0.002):
    """Seconds from the start of x to its loudest point (2 ms RMS envelope); x mono or (2, n)."""
    x = np.asarray(x)
    m = np.abs(x) if x.ndim == 1 else np.abs(x).max(axis=0)
    n = max(1, int(smooth * SR))
    env = np.convolve(m * m, np.ones(n) / n, mode="same")
    return float(np.argmax(env)) / SR


def onset_time(x, thresh_db=-20.0):
    """Seconds from the start of x to where it first comes within thresh_db of its peak (attack start)."""
    x = np.asarray(x)
    m = np.abs(x) if x.ndim == 1 else np.abs(x).max(axis=0)
    pk = m.max() if len(m) else 0.0
    if pk <= 0:
        return 0.0
    return float(np.argmax(m >= pk * 10 ** (thresh_db / 20))) / SR
