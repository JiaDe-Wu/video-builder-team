"""Material library: the asset library, the component library, form capabilities and run statistics, for the board's "Material library" window.

All of it is read from the repository (``VDLC_REPO`` in the team file's ``starter_vars``):

* Assets: ``assets/manifest.json``. ``file`` is an absolute path (CDE material lives outside the repository) or a path relative to the repository's ``assets/``. The list the board gets has no
  paths; the original file and the thumbnail (image: 320 px JPEG, audio: waveform PNG) are fetched through ``/library/assets/<id>/file|thumb``, and only the one file registered in the manifest
  entry is served, and only images and audio. Review (accept / reject / deprecate) is a decision a person makes on the board; it is written back to the manifest through the repository's ``tools/assets.py``;
  the app itself never edits the manifest.
* Components: the component table in section 2 of ``kit/hf/README.md``; the recipe card ``knowledge/recipes/hf-<name>.md``; the still frame is taken from the component sample film ``vdlc-hf-kit-demo``
  at the moment where the component shows best (the moment follows the structure table of the sample's ``docs/README.md`` and the marks in ``tools/marks.json``).
* Form capabilities: ``tools/capabilities.py --json``, cached for 60 seconds.
* Run statistics: ``tools/runstats.py --json --runs <the app's runs directory>``, cached for 60 seconds.

Thumbnails and still frames are cached under ``data_dir/library/``; the key carries the source file's mtime and size, so a changed source is extracted again.
"""

from __future__ import annotations

import asyncio
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import time
from pathlib import Path
from typing import Any, Callable

from . import safefs, sandbox
from .constants import APP_ROOT, TEAM_FILE, read_team_text
from .httpkit import AppError

FFMPEG = os.environ.get("KIROCREW_TEAM_FFMPEG") or shutil.which("ffmpeg") or next(
    (p for p in ("/opt/homebrew/bin/ffmpeg", "/usr/local/bin/ffmpeg") if Path(p).exists()), "ffmpeg")

ASSET_ID = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._-]{0,159}$")  # an ID in the manifest; the * wildcard of tools/assets.py is not accepted
NAME_RE = re.compile(r"^[a-z][a-z0-9-]{0,40}$")
IMAGE = {".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif",
         ".svg": "image/svg+xml"}
AUDIO = {".ogg": "audio/ogg", ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".wav": "audio/wav", ".aac": "audio/aac",
         ".flac": "audio/flac"}
VIDEO = (".mp4", ".mov", ".webm")
TYPE_KIND = {"character": "image", "background": "image", "logo": "image", "icon": "image", "music": "audio", "sfx": "audio"}
DECISIONS = {"accept": "accepted", "reject": "deprecated", "deprecate": "deprecated"}
STATUSES = ("draft", "accepted", "deprecated")
LIMIT_DEFAULT, LIMIT_MAX = 60, 500
CACHE_S = 60.0
FF_SLOTS = 3  # ffmpeg runs at the same time: a board page asks for dozens of thumbnails at once

# The moment where each component shows best in the component sample film: (mark in tools/marks.json, seconds after the mark). Chosen from the "sample" column in section 2 of kit/hf/README and the "structure" table of the sample's
# docs/README.md; checked by extracting frames on 2026-11-02. The seconds are taken from marks.json, so after the sample is re-cut they follow the marks; if the mark does not fall in the scene where the component appears,
# it falls back to a mark whose note names the component, then to the midpoint of that scene.
SAMPLE_ID = "vdlc-hf-kit-demo"
PREVIEW_HINTS = {
    "spring": ("w4", 0.3),             # s1: the full stop of "Measure it first" settles
    "mask-reveal": ("title", 0.3),     # s4: the end title slides up out of the crop box
    "roll-number": ("roll", 0.3),      # s3: the score rolling from 0 to 86
    "drift-grid": ("open", 0.3),       # root composition: the dot grid and glow in the background
    "grain-boil": ("w3", 0.3),         # s1: the line jitter on "Going by gut feeling?"
    "cursor-click": ("click", 0.1),    # s2: the cursor clicks "Start assessment"
    "state-morph": ("run", 0.35),      # s2: the button turns into "Assessing"
    "beat-type": ("w1", 0.3),          # s1: the first word of the opening
    "traveler": ("reveal", 0.8),       # s3: pulling back to see the whole journey
    "ui-camera": ("glide", 0.6),       # s2: the camera pushes in to the input box and the button
    "type-caret": ("type", 0.5),       # s2: typing character by character, with the caret
    "highlight-sweep": ("highlight", 0.3),  # s4: the background color sweeps over "Measure it first"
    "blur-dissolve": ("console", 0.2),      # s2: the sample interface fades in with blur
}

# Thumbnail: scaled to fit 320 x 320 keeping the aspect ratio (small images are not enlarged), on a light-gray backing under transparency (same as the asset library's contact sheet)
THUMB_FILTER = ("[0:v]scale='min(320,iw)':'min(320,ih)':force_original_aspect_ratio=decrease,format=rgba,split[a][b];"
                "[a]drawbox=c=0xe2ded6@1:t=fill,format=rgb24[bg];[bg][b]overlay=format=auto,format=yuvj420p")
WAVE_FILTER = "aformat=channel_layouts=mono,showwavespic=s=640x120:colors=0x6e8fbf:scale=sqrt"


def repo_from_team(team_file: Path | None = None) -> Path | None:
    """The repository: ``starter_vars.VDLC_REPO`` of the team file (default: the app's team/team-video.json); None when it is not set or not a directory."""
    for f in ([Path(team_file)] if team_file else [TEAM_FILE, APP_ROOT / "team" / "team-video.json"]):
        try:
            raw = (json.loads(read_team_text(f)).get("starter_vars") or {}).get("VDLC_REPO")
        except (OSError, ValueError, AttributeError):
            continue
        if isinstance(raw, str) and raw.strip():
            p = Path(raw.strip()).expanduser()
            if p.is_dir():
                return p.resolve()
    return None


def _run_raw(cmd: list[str], cwd: Path, timeout: float) -> tuple[int, bytes, str]:
    """(exit code, stdout, stderr) of *cmd* in Kiro Crew's sandbox. The library's tools are files of the app's folder,
    and ffmpeg reads the files the asset manifest names: a role session can write both, so neither runs with the
    owner's rights. Where there is no sandbox, nothing runs (exit code 126)."""
    env = dict(os.environ)
    env["PATH"] = os.pathsep.join([env.get("PATH", ""), "/opt/homebrew/bin", "/usr/local/bin", "/usr/bin", "/bin"])
    try:
        r = sandbox.run_sync(cmd, env=env, cwd=str(cwd), timeout=timeout)
    except sandbox.SandboxUnavailable as exc:
        return 126, b"", f"not run: {exc}"
    except subprocess.TimeoutExpired:
        return 124, b"", f"timed out ({timeout:g} seconds)"
    except OSError as exc:
        return 127, b"", f"cannot run: {exc}"
    return r.returncode, r.stdout or b"", (r.stderr or b"").decode("utf-8", "replace")


def _run(cmd: list[str], cwd: Path, timeout: float) -> tuple[int, str]:
    rc, out, err = _run_raw(cmd, cwd, timeout)
    return rc, out.decode("utf-8", "replace") + err


def _tail(text: str, n: int = 6) -> str:
    return "\n".join([ln for ln in text.splitlines() if ln.strip()][-n:])


def _int(raw: Any, default: int, lo: int, hi: int, name: str) -> int:
    if raw in (None, ""):
        return default
    try:
        v = int(str(raw))
    except ValueError:
        raise AppError(f"{name} must be an integer", "invalid_query")
    return max(lo, min(hi, v))


def strip_frontmatter(text: str) -> tuple[str, str]:
    """(title, body without frontmatter): the title is the frontmatter's title, else the first # heading."""
    title, body = "", text
    if text.startswith("---\n"):
        end = text.find("\n---", 4)
        if end != -1:
            m = re.search(r'^title:\s*"?(.*?)"?\s*$', text[4:end], re.M)
            title = m.group(1) if m else ""
            body = text[end + 4:].lstrip("\n")
    if not title:
        m = re.search(r"^#\s+(.+)$", body, re.M)
        title = m.group(1).strip() if m else ""
    return title, body


# ---------------------------------------------------------------- assets

def asset_path(repo: Path, entry: dict[str, Any]) -> Path | None:
    """The registered file: an absolute path is used as is, a relative path is relative to the repository's assets/ (it may not leave assets/)."""
    f = entry.get("file")
    if not isinstance(f, str) or not f.strip():
        return None
    p = Path(f).expanduser()
    if p.is_absolute():
        return p
    if ".." in p.parts:
        return None
    base = (repo / "assets").resolve()
    p = (base / p).resolve()
    try:
        p.relative_to(base)
    except ValueError:
        return None
    return p


def kind_of(entry: dict[str, Any]) -> str:
    ext = Path(str(entry.get("file") or "")).suffix.lower()
    if ext in IMAGE:
        return "image"
    if ext in AUDIO:
        return "audio"
    if ext in VIDEO:
        return "video"
    return TYPE_KIND.get(str(entry.get("type") or ""), "other")


def checks_summary(entry: dict[str, Any]) -> dict[str, Any] | None:
    """Automatic check (the checks written by tools/assets.py check): {ok, n, failed: [{key, msg}]}; None when it was never checked."""
    c = entry.get("checks")
    if not isinstance(c, dict):
        return None
    failed = [{"key": k, "msg": str(v.get("msg") or "")} for k, v in c.items() if isinstance(v, dict) and not v.get("ok")]
    return {"ok": not failed, "n": len(c), "failed": failed}


def asset_item(repo: Path, entry: dict[str, Any]) -> dict[str, Any]:
    lic = entry.get("license") if isinstance(entry.get("license"), dict) else {}
    review = entry.get("review") if isinstance(entry.get("review"), dict) else None
    p = asset_path(repo, entry)
    kind = kind_of(entry)
    has_file = bool(p is not None and p.is_file())
    return {
        "id": entry.get("id"), "type": entry.get("type"), "status": entry.get("status") or "draft",
        "worlds": list(entry.get("worlds") or []), "license": lic.get("name"), "license_url": lic.get("url"),
        "attribution": lic.get("attribution"),
        "note": str(entry.get("notes_human") or entry.get("notes_auto") or ""),
        "review": {"by": review.get("by"), "at": review.get("at"), "note": review.get("note") or ""} if review else None,
        "checks": checks_summary(entry), "has_file": has_file, "kind": kind,
        "thumb": has_file and kind in ("image", "audio") and Path(str(entry.get("file"))).suffix.lower() != ".svg",
        "ext": Path(str(entry.get("file") or "")).suffix.lower().lstrip("."),
        "size": entry.get("size"), "tags": entry.get("tags") if isinstance(entry.get("tags"), dict) else {},
        "concept": list(entry.get("concept") or []), "source": entry.get("source") or "",
    }


def _haystack(entry: dict[str, Any]) -> str:
    tags = entry.get("tags") if isinstance(entry.get("tags"), dict) else {}
    lic = entry.get("license") if isinstance(entry.get("license"), dict) else {}
    parts = [entry.get("id"), entry.get("type"), entry.get("source"), entry.get("notes_auto"), entry.get("notes_human"),
             lic.get("name"), *(entry.get("concept") or []), *(entry.get("worlds") or []),
             *(f"{k}={v}" for k, v in tags.items() if v is not None)]
    return " ".join(str(x) for x in parts if x).lower()


# ---------------------------------------------------------------- components

# [ZH] the section headings are looked up in English and in the original Chinese
COMPONENT_HEADINGS = ("## 2. Component list", "## 二、组件清单")
STRUCTURE_HEADINGS = ("## Structure", "## 结构")


def _section(text: str, headings: tuple[str, ...]) -> str:
    """The body of the first of *headings* that *text* has, up to the next ``## `` heading; "" when there is none."""
    for h in headings:
        if h in text:
            return text.split(h, 1)[-1].split("\n## ", 1)[0]
    return ""


def parse_components(readme: str) -> list[dict[str, str]]:
    """The component table in section 2 of kit/hf/README.md: [{name, what, params, forms, source, sample}] (cells as they are, with Markdown backticks)."""
    sec = _section(readme, COMPONENT_HEADINGS)
    out = []
    for row in sec.splitlines():
        cells = [c.strip() for c in row.strip().strip("|").split("|")]
        if len(cells) < 6 or not cells[0].startswith("`"):
            continue
        names = re.findall(r"`([a-z][a-z0-9-]*)`", cells[0])
        if not names:
            continue
        out.append({"name": names[0], "what": cells[1], "params": cells[2], "forms": cells[3], "source": cells[4],
                    "sample": cells[5]})
    return out


def parse_scenes(doc: str, duration: float) -> list[dict[str, Any]]:
    """The "Structure" table of the sample's docs/README.md: [{file, start, end, components}]; a row without a time span (the root composition) covers the whole film."""
    sec = _section(doc, STRUCTURE_HEADINGS)
    out = []
    for row in sec.splitlines():
        cells = [c.strip() for c in row.strip().strip("|").split("|")]
        if len(cells) < 3 or not cells[0].startswith("`"):
            continue
        comps = re.findall(r"`hf-([a-z][a-z0-9-]*)`", cells[2])
        if not comps:
            continue
        m = re.search(r"(\d+(?:\.\d+)?)\s*[–-]\s*(\d+(?:\.\d+)?)\s*s", cells[1])
        start, end = (float(m.group(1)), float(m.group(2))) if m else (0.0, duration)
        out.append({"file": cells[0].strip("`"), "start": start, "end": end, "components": comps})
    return out


def preview_times(names: list[str], scenes: list[dict[str, Any]], marks: dict[str, Any]) -> dict[str, dict[str, Any]]:
    """Component -> {at, mark, scene}: the moment to extract a still frame from the sample film. A component that is not in the sample's structure table is left out."""
    duration = float(marks.get("duration") or 0) or max([s["end"] for s in scenes] or [0.0])
    by_name = {m.get("name"): m for m in marks.get("marks") or [] if isinstance(m, dict) and isinstance(m.get("t"), (int, float))}
    out = {}
    for name in names:
        hosts = [s for s in scenes if name in s["components"]]
        if not hosts:
            continue
        inside = lambda t: next((s for s in hosts if s["start"] <= t <= s["end"]), None)  # noqa: E731
        at, mark, scene = None, None, None
        hint = PREVIEW_HINTS.get(name)
        if hint and hint[0] in by_name:
            t = float(by_name[hint[0]]["t"]) + hint[1]
            if inside(t):
                at, mark, scene = t, hint[0], inside(t)
        if at is None:
            for m in by_name.values():
                t = float(m["t"]) + 0.3
                if name in str(m.get("note") or "") and inside(t):
                    at, mark, scene = t, m.get("name"), inside(t)
                    break
        if at is None:
            scene = hosts[0]
            at = (scene["start"] + scene["end"]) / 2
        at = max(0.0, min(at, duration - 0.05)) if duration else max(0.0, at)
        out[name] = {"at": round(at, 2), "mark": mark, "scene": scene["file"]}
    return out


# ---------------------------------------------------------------- material library

class Library:
    """Blocking: the routes call the slow parts (ffmpeg, the repo's tools) in a thread."""

    def __init__(self, repo: Path | None, data_dir: Path, runs_dir: Path, *, python: str | None = None,
                 clock: Callable[[], float] = time.monotonic) -> None:
        self.repo = Path(repo).resolve() if repo else None
        self.cache_dir = Path(data_dir) / "library"
        self.runs_dir = Path(runs_dir)
        self.python = python or sys.executable or "python3"
        self.clock = clock
        self._manifest: tuple[tuple[int, int], dict[str, Any]] | None = None
        self._tools: dict[str, tuple[float, Any]] = {}

    # ---- repository
    def need_repo(self) -> Path:
        if self.repo is None or not self.repo.is_dir():
            raise AppError("Cannot find the repository: VDLC_REPO in the team file's starter_vars is not set, or the directory does not exist", "no_repo", 503)
        return self.repo

    # ---- assets
    def manifest(self) -> dict[str, Any]:
        """{"assets": [...], "by_id": {...}, "hay": {...}, "updated": ...}; read again when the manifest changes (mtime, size)."""
        p = self.need_repo() / "assets" / "manifest.json"
        try:
            st = p.stat()
        except OSError:
            raise AppError(f"There is no asset-library manifest: {p}", "no_manifest", 404)
        key = (st.st_mtime_ns, st.st_size)
        if self._manifest is None or self._manifest[0] != key:
            try:
                data = json.loads(p.read_text(encoding="utf-8"))
            except (OSError, ValueError) as exc:
                raise AppError(f"Cannot read the asset-library manifest: {exc}", "bad_manifest", 500)
            rows = [a for a in (data.get("assets") or []) if isinstance(a, dict) and isinstance(a.get("id"), str)]
            self._manifest = (key, {"assets": rows, "by_id": {a["id"]: a for a in rows},
                                    "hay": {a["id"]: _haystack(a) for a in rows}, "updated": data.get("updated")})
        return self._manifest[1]

    def entry(self, aid: str) -> dict[str, Any]:
        if not ASSET_ID.match(aid or ""):
            raise AppError("Invalid asset ID", "invalid_id")
        a = self.manifest()["by_id"].get(aid)
        if a is None:
            raise AppError(f"The asset library has no {aid}", "not_found", 404)
        return a

    def assets(self, query: Any) -> dict[str, Any]:
        m = self.manifest()
        q = lambda k: str(query.get(k) or "").strip()  # noqa: E731
        typ, status, world, text = q("type"), q("status"), q("world"), q("q").lower()
        offset = _int(query.get("offset"), 0, 0, 10 ** 6, "offset")
        limit = _int(query.get("limit"), LIMIT_DEFAULT, 1, LIMIT_MAX, "limit")
        words = text.split()
        scope = [a for a in m["assets"] if (not world or world in (a.get("worlds") or []))
                 and all(w in m["hay"][a["id"]] for w in words)]
        counts: dict[str, dict[str, int]] = {}
        for a in scope:
            row = counts.setdefault(str(a.get("type") or "?"), {})
            s = str(a.get("status") or "draft")
            row[s] = row.get(s, 0) + 1
        hits = [a for a in scope if (not typ or a.get("type") == typ) and (not status or (a.get("status") or "draft") == status)]
        worlds: dict[str, int] = {}
        for a in m["assets"]:
            for w in a.get("worlds") or []:
                worlds[w] = worlds.get(w, 0) + 1
        repo = self.need_repo()
        return {"total": len(hits), "offset": offset, "limit": limit,
                "items": [asset_item(repo, a) for a in hits[offset:offset + limit]],
                "counts": counts, "worlds": dict(sorted(worlds.items(), key=lambda kv: -kv[1])),
                "statuses": list(STATUSES), "updated": m["updated"]}

    def asset_file(self, aid: str) -> tuple[Path, str]:
        a = self.entry(aid)
        p = asset_path(self.need_repo(), a)
        ext = Path(str(a.get("file") or "")).suffix.lower()
        ctype = IMAGE.get(ext) or AUDIO.get(ext)
        if p is None or ctype is None or p.suffix.lower() != ext or not p.is_file():
            raise AppError("This asset has no file to view (only registered images and audio are served)", "not_found", 404)
        return p, ctype

    def thumb(self, aid: str) -> tuple[Path, str]:
        """Image: 320 px JPEG; audio: waveform PNG. 404 when it cannot be extracted."""
        p, ctype = self.asset_file(aid)
        if ctype == "image/svg+xml":
            raise AppError("An SVG has no thumbnail; view the original", "not_found", 404)
        image = ctype.startswith("image/")
        st = p.stat()
        key = hashlib.sha1(f"{aid}:{p}:{st.st_mtime_ns}:{st.st_size}".encode()).hexdigest()[:20]
        out = self.cache_dir / "thumbs" / f"{key}.{'jpg' if image else 'png'}"
        args = ["-filter_complex", THUMB_FILTER, "-q:v", "3"] if image else ["-filter_complex", WAVE_FILTER]
        if not self._ffmpeg(["-i", str(p), *args, "-frames:v", "1"], out):
            raise AppError("Cannot extract a thumbnail" if image else "Cannot draw a waveform", "not_found", 404)
        return out, "image/jpeg" if image else "image/png"

    def _ffmpeg(self, args: list[str], out: Path) -> bool:
        """*out* (in the cache) made by ffmpeg in the sandbox: the picture comes back on its standard output and the app
        writes the file, below the data folder, without following a link (library/ is an agentReadOnlyDirs folder)."""
        root = self.cache_dir.parent
        try:
            if safefs.kind(root, out) == "file":
                return True
            safefs.make_dir(root, out.parent)
        except OSError:
            return False
        codec = "png" if out.suffix.lower() == ".png" else "mjpeg"
        rc, data, _ = _run_raw([FFMPEG, "-nostdin", "-v", "error", *args, "-f", "image2pipe", "-c:v", codec, "pipe:1"],
                               out.parent, 60)
        if rc != 0 or not data:
            return False
        try:
            safefs.write_bytes(root, out, data)
        except OSError:
            return False
        return True

    def review(self, ids: list[str], decision: str, note: str, by: str) -> dict[str, Any]:
        """A person's review decision: runs the repository's tools/assets.py accept|reject|deprecate and returns the changed entries."""
        repo = self.need_repo()
        m = self.manifest()
        missing = [i for i in ids if i not in m["by_id"]]
        if missing:
            raise AppError(f"Not in the asset library: {', '.join(missing[:5])}" + ("…" if len(missing) > 5 else ""), "not_found", 404)
        tool = repo / "tools" / "assets.py"
        if not tool.is_file():
            raise AppError(f"The repository has no {tool}", "no_tool", 503)
        cmd = [self.python, str(tool), decision, *ids, f"--by={by}"] + ([f"--note={note}"] if note else [])
        rc, out = _run(cmd, repo, 120)
        if rc != 0:
            raise AppError(f"tools/assets.py {decision} did not succeed: {_tail(out)}", "review_failed", 500)
        self._manifest = None  # written back within the same time slice, so the mtime may not have changed
        fresh = self.manifest()["by_id"]
        return {"decision": decision, "status": DECISIONS[decision], "by": by, "note": note,
                "items": [asset_item(repo, fresh[i]) for i in ids if i in fresh], "output": _tail(out, 3)}

    # ---- components
    def components(self) -> list[dict[str, Any]]:
        repo = self.need_repo()
        try:
            readme = (repo / "kit" / "hf" / "README.md").read_text(encoding="utf-8")
        except OSError:
            raise AppError("There is no component library list kit/hf/README.md", "not_found", 404)
        rows = parse_components(readme)
        times = self.preview_map([r["name"] for r in rows])
        has_video = self.sample_video() is not None
        out = []
        for r in rows:
            card = repo / "knowledge" / "recipes" / f"hf-{r['name']}.md"
            at = times.get(r["name"])
            out.append(dict(r, card=f"knowledge/recipes/hf-{r['name']}.md" if card.is_file() else None,
                            preview=bool(at and has_video), preview_at=at["at"] if at else None,
                            preview_mark=at["mark"] if at else None, preview_scene=at["scene"] if at else None))
        return out

    def card(self, name: str) -> dict[str, Any]:
        if not NAME_RE.match(name or ""):
            raise AppError("Invalid component name", "invalid_name")
        rel = f"knowledge/recipes/hf-{name}.md"
        try:
            text = (self.need_repo() / rel).read_text(encoding="utf-8")
        except OSError:
            raise AppError(f"There is no recipe card {rel}", "not_found", 404)
        title, body = strip_frontmatter(text)
        return {"name": name, "card": rel, "title": title, "text": body}

    def sample_dir(self) -> Path | None:
        """The project directory of the component sample film: two levels above the final film registered in knowledge/samples.json, else vdlc-hf-kit-demo next to the repository."""
        repo = self.need_repo()
        try:
            data = json.loads((repo / "knowledge" / "samples.json").read_text(encoding="utf-8"))
            s = next((x for x in data.get("samples") or [] if isinstance(x, dict) and x.get("id") == SAMPLE_ID), None)
            if s and isinstance(s.get("video"), str):
                v = Path(str(data.get("root") or repo.parent)) / s["video"]
                if v.parent.name == "renders" and v.parent.parent.is_dir():
                    return v.parent.parent
        except (OSError, ValueError, AttributeError):
            pass
        d = repo.parent / SAMPLE_ID
        return d if d.is_dir() else None

    def sample_video(self) -> Path | None:
        d = self.sample_dir()
        if d is None:
            return None
        for name in (f"{SAMPLE_ID}-sound.mp4", f"{SAMPLE_ID}.mp4"):
            if (d / "renders" / name).is_file():
                return d / "renders" / name
        return None

    def preview_map(self, names: list[str]) -> dict[str, dict[str, Any]]:
        d = self.sample_dir()
        if d is None:
            return {}
        try:
            marks = json.loads((d / "tools" / "marks.json").read_text(encoding="utf-8"))
            doc = (d / "docs" / "README.md").read_text(encoding="utf-8")
        except (OSError, ValueError):
            return {}
        return preview_times(names, parse_scenes(doc, float(marks.get("duration") or 0)), marks)

    def preview(self, name: str) -> tuple[Path, str]:
        if not NAME_RE.match(name or ""):
            raise AppError("Invalid component name", "invalid_name")
        at = self.preview_map([name]).get(name)
        video = self.sample_video()
        if at is None or video is None:
            raise AppError("Cannot find a picture of this component in the component sample film", "not_found", 404)
        st = video.stat()
        key = hashlib.sha1(f"{name}:{at['at']}:{video}:{st.st_mtime_ns}:{st.st_size}".encode()).hexdigest()[:16]
        out = self.cache_dir / "previews" / f"{name}-{key}.jpg"
        if not self._ffmpeg(["-ss", f"{at['at']:.2f}", "-i", str(video), "-vf", "scale=960:-2", "-q:v", "3", "-frames:v", "1"], out):
            raise AppError("Cannot extract a still frame of this component", "not_found", 404)
        return out, "image/jpeg"

    # ---- the repository's two tools (JSON output, cached for 60 seconds)
    def _tool_json(self, key: str, args: list[str], what: str) -> Any:
        hit = self._tools.get(key)
        if hit is not None and self.clock() - hit[0] < CACHE_S:
            return hit[1]
        repo = self.need_repo()
        tool = repo / "tools" / args[0]
        if not tool.is_file():
            raise AppError(f"The repository has no tools/{args[0]}", "no_tool", 404)
        rc, raw, err = _run_raw([self.python, str(tool), *args[1:]], repo, 120)
        out = raw.decode("utf-8", "replace")
        try:
            data = json.loads(out) if rc == 0 else None
        except ValueError:
            data = None
        if data is None:
            raise AppError(f"{what} failed to run: {_tail(out + err)}", "tool_failed", 502)
        self._tools[key] = (self.clock(), data)
        return data

    def forms(self) -> Any:
        return self._tool_json("forms", ["capabilities.py", "--json"], "capability inventory (tools/capabilities.py)")

    def preferences(self) -> Any:
        return self._tool_json("prefs", ["prefs.py", "list", "--json"], "preference library (tools/prefs.py)")

    def stats(self) -> Any:
        return self._tool_json("stats", ["runstats.py", "--json", "--runs", str(self.runs_dir)], "run statistics (tools/runstats.py)")


# ---------------------------------------------------------------- routes

def library_routes(AppRoute: Any, kit: Any, web: Any, *, repo: Path | None, data_dir: Path, runs_dir: Path,
                   python: str | None = None) -> list[Any]:
    """Routes of the material library (all only for the dashboard owner: kit.guarded)."""
    lib = Library(repo, data_dir, runs_dir, python=python)
    locks: dict[str, Any] = {}  # created on first use (it has to be inside the event loop)

    def lock(name: str, n: int = 1) -> Any:
        if name not in locks:
            locks[name] = asyncio.Semaphore(n)
        return locks[name]

    def send_file(path: Path, ctype: str) -> Any:
        headers = {"Content-Type": ctype, "Cache-Control": "no-cache", "X-Content-Type-Options": "nosniff"}
        if ctype == "image/svg+xml":  # an SVG may contain scripts: do not run them when it is opened on its own
            headers["Content-Security-Policy"] = "default-src 'none'; style-src 'unsafe-inline'; sandbox"
        if hasattr(web, "FileResponse"):  # aiohttp: Range requests, so a sound can be scrubbed
            return web.FileResponse(path, headers=headers)
        return web.Response(body=path.read_bytes(), content_type=ctype)  # pragma: no cover - plain fakes

    def aid(request: Any) -> str:
        return str(request.match_info.get("aid", ""))

    def cname(request: Any) -> str:
        return str(request.match_info.get("name", ""))

    async def assets(request: Any) -> Any:
        return kit.json(await asyncio.to_thread(lib.assets, request.query))

    async def thumb(request: Any) -> Any:
        async with lock("ffmpeg", FF_SLOTS):
            return send_file(*await asyncio.to_thread(lib.thumb, aid(request)))

    async def asset_file(request: Any) -> Any:
        return send_file(*await asyncio.to_thread(lib.asset_file, aid(request)))

    async def review(request: Any) -> Any:
        body = await kit.body(request)
        ids, decision, note, by = body.get("ids"), body.get("decision"), body.get("note"), body.get("by")
        if decision not in DECISIONS:
            raise AppError("decision must be accept, reject or deprecate", "invalid_review")
        if not isinstance(ids, list) or not ids or len(ids) > 200 or not all(isinstance(i, str) and ASSET_ID.match(i) for i in ids):
            raise AppError("ids is 1–200 asset IDs (wildcards are not accepted)", "invalid_review")
        if not isinstance(by, str) or not by.strip() or len(by.strip()) > 60:
            raise AppError("Say who made the decision (by, at most 60 characters)", "invalid_review")
        if note is not None and not isinstance(note, str):
            raise AppError("note must be text", "invalid_review")
        note = " ".join((note or "").split())[:2000]
        if decision != "accept" and not note:
            raise AppError("A rejection or deprecation needs a reason (note)", "note_required")
        ids = list(dict.fromkeys(ids))
        async with lock("review"):  # the manifest lets only one person write at a time
            return kit.json(await asyncio.to_thread(lib.review, ids, decision, note, " ".join(by.split())))

    async def components(request: Any) -> Any:
        return kit.json(await asyncio.to_thread(lib.components))

    async def card(request: Any) -> Any:
        return kit.json(await asyncio.to_thread(lib.card, cname(request)))

    async def preview(request: Any) -> Any:
        async with lock("ffmpeg", FF_SLOTS):
            return send_file(*await asyncio.to_thread(lib.preview, cname(request)))

    async def forms(request: Any) -> Any:
        return kit.json(await asyncio.to_thread(lib.forms))

    async def preferences(request: Any) -> Any:
        return kit.json(await asyncio.to_thread(lib.preferences))

    async def stats(request: Any) -> Any:
        return kit.json(await asyncio.to_thread(lib.stats))

    return [
        AppRoute("GET", "/library/assets", kit.guarded(assets)),
        AppRoute("POST", "/library/assets/review", kit.guarded(review)),
        AppRoute("GET", "/library/assets/{aid}/thumb", kit.guarded(thumb)),
        AppRoute("GET", "/library/assets/{aid}/file", kit.guarded(asset_file)),
        AppRoute("GET", "/library/components", kit.guarded(components)),
        AppRoute("GET", "/library/components/{name}/card", kit.guarded(card)),
        AppRoute("GET", "/library/components/{name}/preview", kit.guarded(preview)),
        AppRoute("GET", "/library/forms", kit.guarded(forms)),
        AppRoute("GET", "/library/stats", kit.guarded(stats)),
        AppRoute("GET", "/library/preferences", kit.guarded(preferences)),
    ]
