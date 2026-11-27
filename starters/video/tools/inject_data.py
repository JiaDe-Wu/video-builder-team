# -*- coding: utf-8 -*-
"""Write the marks, on-screen text, current version and aspect ratio into the composition (fetch is not allowed in a composition):

  /*MARKS-BEGIN*/…/*MARKS-END*/      <- tools/marks.json, written as {name: seconds}; sub-compositions read it with M("name")
  /*CONTENT-BEGIN*/…/*CONTENT-END*/  <- tools/content.json, written as {id: {text, alt}}; sub-compositions read it with HF.text(id)
  /*VARIANT-BEGIN*/…/*VARIANT-END*/  <- environment variable VDLC_VARIANT (variant in tools/versions.json); if unset it is null, meaning the original wording
  aspect ratio                        <- environment variable VDLC_ASPECT (16:9, 9:16, 1:1); if unset, taken from size in project.json (default 16:9):
                                        data-aspect and data-resolution on <html>, the viewport; full-frame composition nodes
                                        (with data-composition-id) in index.html and compositions/*.html get data-width / data-height changed and data-aspect added

A sub-composition's CSS switches layout with `[data-aspect="9:16"] #element { … }` (HyperFrames adds its own prefix to a
sub-composition's selectors, so the rule must sit on the composition node, not only on <html>); JS reads size and parameters with HF.frame() and HF.byAspect().
When tools/marks.json has a duration, a HyperFrames-native film (one with compositions/, or with engine set to hyperframes) also sets the
root composition's (data-composition-id="main") data-duration to it. If index.html lacks a pair of markers, that item is skipped and a note is printed.

  python3 tools/inject_data.py
  VDLC_VARIANT=B VDLC_ASPECT=9:16 python3 tools/inject_data.py      tools/steps.py versions runs it this way for each entry in versions.json

Rendering (render in tools/steps.py) always runs it first; running it once more without the environment variables returns to the defaults (original wording, project aspect ratio). Compatible with Python 3.9.
"""
from __future__ import annotations

import json
import os
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
FRAMES = {"16:9": (1920, 1080), "9:16": (1080, 1920), "1:1": (1080, 1080)}
RESOLUTION = {"16:9": "landscape", "9:16": "portrait", "1:1": "square"}


def jread(p: pathlib.Path):
    return json.loads(p.read_text(encoding="utf-8"))


def js(obj) -> str:
    """JSON written into <script>: non-ASCII text kept as is (the font subset is fetched from the characters in index.html), </ escaped."""
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")


def put(html: str, name: str, payload: str, notes: list[str]) -> str:
    pat = re.compile(rf"/\*{name}-BEGIN\*/.*?/\*{name}-END\*/", re.S)
    if not pat.search(html):
        notes.append(f"index.html has no /*{name}-BEGIN*/ marker, skipped (the starter index.html shows the syntax in its <head>)")
        return html
    return pat.sub(lambda _: f"/*{name}-BEGIN*/{payload}/*{name}-END*/", html, count=1)


def set_attr(tag: str, name: str, value: str) -> str:
    """Set an attribute in one opening tag: change the value if present, otherwise add it after the tag name."""
    pat = re.compile(rf'(\s{name}=")[^"]*(")')
    if pat.search(tag):
        return pat.sub(lambda g: g.group(1) + value + g.group(2), tag, count=1)
    return re.sub(r"^(<[a-zA-Z0-9-]+)", lambda g: f'{g.group(1)} {name}="{value}"', tag, count=1)


def frame_nodes(html: str, w: int, h: int, aspect: str) -> tuple[str, int]:
    """Opening tags with data-composition-id: if no size is given, or the size is that of some full frame, treat it as a full-frame node, set it to w x h and mark data-aspect."""
    full = set(FRAMES.values())
    n = 0

    def fix(m: re.Match) -> str:
        nonlocal n
        tag = m.group(0)
        mw, mh = re.search(r'\sdata-width="(\d+)"', tag), re.search(r'\sdata-height="(\d+)"', tag)
        if mw and mh and (int(mw.group(1)), int(mh.group(1))) not in full:
            return tag  # small partial compositions (lower third, corner badge) are left alone
        if mw:
            tag = set_attr(tag, "data-width", str(w))
        if mh:
            tag = set_attr(tag, "data-height", str(h))
        n += 1
        return set_attr(tag, "data-aspect", aspect)

    return re.sub(r"<[a-zA-Z][^<>]*\sdata-composition-id=\"[^\"]*\"[^<>]*>", fix, html), n


def main() -> int:
    notes: list[str] = []
    pj = jread(ROOT / "project.json") if (ROOT / "project.json").is_file() else {}
    comps = sorted((ROOT / "compositions").glob("*.html")) if (ROOT / "compositions").is_dir() else []
    hf_native = pj.get("engine") == "hyperframes" or bool(comps)

    # aspect ratio
    aspect = (os.environ.get("VDLC_ASPECT") or "").strip()
    if not aspect:
        size = tuple(pj.get("size") or (1920, 1080))
        aspect = next((a for a, wh in FRAMES.items() if wh == size), "16:9")
    if aspect not in FRAMES:
        print(f"✗ VDLC_ASPECT={aspect}: only {', '.join(FRAMES)} are accepted", file=sys.stderr)
        return 2
    w, h = FRAMES[aspect]

    # version
    variant = (os.environ.get("VDLC_VARIANT") or "").strip()
    variant = None if variant.lower() in ("", "none", "null", "-") else variant

    html = (ROOT / "index.html").read_text(encoding="utf-8")

    # marks
    marks_n = 0
    mf = ROOT / "tools" / "marks.json"
    if mf.is_file():
        m = jread(mf)
        obj = {x["name"]: x["t"] for x in m.get("marks") or []}
        marks_n = len(obj)
        html = put(html, "MARKS", js(obj), notes)
        if hf_native and m.get("duration"):
            html = re.sub(r'(<[^<>]*data-composition-id="main"[^<>]*\sdata-duration=")[\d.]+(")',
                          lambda g: g.group(1) + f'{float(m["duration"]):g}' + g.group(2), html, count=1)

    # on-screen text
    texts_n = 0
    cf = ROOT / "tools" / "content.json"
    if cf.is_file():
        try:
            c = jread(cf)
        except ValueError as e:
            print(f"✗ tools/content.json is not valid JSON: {e}", file=sys.stderr)
            return 2
        obj, dup = {}, []
        for x in c.get("texts") or []:
            tid, text = x.get("id"), x.get("text")
            if not isinstance(tid, str) or not isinstance(text, str):
                print(f"✗ tools/content.json has an entry without id or text: {json.dumps(x, ensure_ascii=False)[:80]}", file=sys.stderr)
                return 2
            if tid in obj:
                dup.append(tid)
            obj[tid] = {"text": text, **({"alt": x["alt"]} if isinstance(x.get("alt"), dict) and x["alt"] else {})}
        if dup:
            print(f"✗ tools/content.json has duplicate ids: {', '.join(dup)}", file=sys.stderr)
            return 2
        texts_n = len(obj)
        html = put(html, "CONTENT", js(obj), notes)
        if variant and not any(variant in (v.get("alt") or {}) for v in obj.values()):
            notes.append(f"No entry in content.json has an alt for version {variant}: the text of this version is the same as the original wording")
    html = put(html, "VARIANT", js(variant), notes)

    # aspect ratio: <html>, viewport, composition nodes
    html = re.sub(r"<html\b[^>]*>", lambda g: set_attr(set_attr(g.group(0), "data-resolution", RESOLUTION[aspect]), "data-aspect", aspect),
                  html, count=1)
    html = re.sub(r'(<meta\s+name="viewport"\s+content=")[^"]*(")', lambda g: f"{g.group(1)}width={w}, height={h}{g.group(2)}", html, count=1)
    html, nodes = frame_nodes(html, w, h, aspect)
    if aspect != "16:9" and re.search(r"<canvas\b[^>]*\bid=\"stage\"", html) and not hf_native:
        notes.append("This is a canvas-engine film: the whole film is drawn on a 1920x1080 canvas, so the aspect ratio cannot change (only HyperFrames-native films can produce portrait and square versions)")
    (ROOT / "index.html").write_text(html, encoding="utf-8")

    changed = 0
    for f in comps:
        s = f.read_text(encoding="utf-8")
        s2, k = frame_nodes(s, w, h, aspect)
        nodes += k
        if s2 != s:
            f.write_text(s2, encoding="utf-8")
            changed += 1

    print(f"{marks_n} marks, {texts_n} on-screen texts, version {variant or 'original wording'}, aspect ratio {aspect} ({w}x{h}, {nodes} composition nodes), "
          f"changed index.html{f' and {changed} sub-compositions' if changed else ''}")
    for n in notes:
        print("  Note: " + n)
    return 0


if __name__ == "__main__":
    sys.exit(main())
