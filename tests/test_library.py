"""Material library (backend/team/library.py) and run statistics (tools/runstats.py in the repository).

All assets are in a temporary repository: the manifest is written for the test, and review runs the tools/assets.py copied into the temporary repository, never the real assets/manifest.json."""

from __future__ import annotations

import asyncio
import hashlib
import importlib.util
import json
import math
import shutil
import struct
import subprocess
import sys
import wave
import zlib
from pathlib import Path

import pytest

from http_fakes import AppRoute, FakeWeb, call, owner_check
from teamkit import mod

library, httpkit = mod("library"), mod("httpkit")
VDLC = Path(__file__).resolve().parents[1]  # the repository root: tools/, knowledge/ and kit/ sit next to tests/
REAL_MANIFEST = VDLC / "assets" / "manifest.json"
HAS_FFMPEG = bool(shutil.which(library.FFMPEG) or Path(library.FFMPEG).is_file())
needs_ffmpeg = pytest.mark.skipif(not HAS_FFMPEG, reason="no ffmpeg")
needs_tool = lambda name: pytest.mark.skipif(not (VDLC / "tools" / name).is_file(), reason=f"no tools/{name}")  # noqa: E731


# ---------------------------------------------------------------- temporary repository

def png(path: Path, w: int = 6, h: int = 4) -> Path:
    def chunk(t: bytes, d: bytes) -> bytes:
        return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
    raw = b"".join(b"\x00" + bytes([200, 40, 40, 128]) * w for _ in range(h))
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0))
                     + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b""))
    return path


def wav(path: Path, seconds: float = 0.3) -> Path:
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(8000)
        w.writeframes(b"".join(struct.pack("<h", int(8000 * math.sin(i / 8))) for i in range(int(8000 * seconds))))
    return path


def entry(aid: str, typ: str, file: str, **kw) -> dict:
    return {"id": aid, "type": typ, "worlds": kw.pop("worlds", ["flat-infographic"]), "file": file, "sha256": "x",
            "source": kw.pop("source", "test"), "license": {"name": kw.pop("license", "CC0"), "url": None, "attribution": None},
            "tags": kw.pop("tags", {}), "concept": kw.pop("concept", []), "animatable": [], "status": kw.pop("status", "draft"), **kw}


COMPONENT_README = """# kit/hf

## 2. Component list

| Component | What it does | Main parameters (defaults) | Forms | Source | Sample |
|---|---|---|---|---|---|
| `alpha` (in `core.js`) | The first | `a` 1 | General | Somewhere | Whole film |
| `beta` | The second | `b` 2 | ui-walkthrough, screen-story | Elsewhere | s2 |
| `gamma` | Not in the sample | — | General | — | — |

## 3. Rules

| `not-a-component` | x | x | x | x | x |
"""

SAMPLE_DOC = """# Sample

## Structure

| File | Role | Components used |
|---|---|---|
| `index.html` | Root composition | `hf-alpha` |
| `compositions/s2.html` | 1.0–2.5 s: scene two | `hf-beta`, `hf-alpha` |

## Review log
"""


def make_repo(tmp_path: Path, *, video: bool = False) -> Path:
    repo = tmp_path / "video-dlc"
    outside = tmp_path / "cde"
    png(repo / "assets" / "img" / "logo.png")
    png(outside / "sprite.png", 8, 12)
    wav(repo / "assets" / "sfx" / "tick.wav")
    png(repo / "secret.png")  # outside assets/: a relative path cannot get out
    (repo / "assets" / "notes.txt").write_text("not an image", encoding="utf-8")
    assets = [
        entry("logo.test.a", "logo", "img/logo.png", concept=["Customer company"], tags={"company": "aphx"}),
        entry("char.test.b", "character", str(outside / "sprite.png"), worlds=["realistic-drama"],
              checks={"alpha": {"ok": True, "msg": "transparent background"}, "height": {"ok": False, "msg": "height 12px"}}),
        entry("sfx.test.tick", "sfx", "sfx/tick.wav", worlds=["flat-infographic", "brand-beat"], status="accepted",
              review={"by": "A. Person", "at": "2026-11-01", "note": ""}),
        entry("bad.traversal", "logo", "../secret.png"),
        entry("bad.text", "logo", "notes.txt"),
        entry("bad.missing", "background", "bg/none.png", status="deprecated", notes_auto="placeholder"),
    ]
    (repo / "assets" / "manifest.json").write_text(json.dumps({"version": 1, "assets": assets}, ensure_ascii=False), encoding="utf-8")
    (repo / "tools").mkdir(parents=True, exist_ok=True)
    (repo / "kit" / "hf").mkdir(parents=True)
    (repo / "kit" / "hf" / "README.md").write_text(COMPONENT_README, encoding="utf-8")
    cards = repo / "knowledge" / "recipes"
    cards.mkdir(parents=True)
    (cards / "hf-alpha.md").write_text('---\ntitle: "Recipe card · hf-alpha"\ndate: 2026-11-01\n---\n\n# hf-alpha\n\nBody\n', encoding="utf-8")
    sample = tmp_path / library.SAMPLE_ID
    (sample / "tools").mkdir(parents=True)
    (sample / "docs").mkdir()
    (sample / "renders").mkdir()
    (sample / "tools" / "marks.json").write_text(json.dumps({"duration": 3.0, "marks": [
        {"name": "open", "t": 0.0, "note": "opening"}, {"name": "w2", "t": 1.2, "note": "scene two (beta)"},
        {"name": "end", "t": 3.0, "note": "end"}]}), encoding="utf-8")
    (sample / "docs" / "README.md").write_text(SAMPLE_DOC, encoding="utf-8")
    if video:
        subprocess.run([library.FFMPEG, "-v", "error", "-y", "-f", "lavfi", "-i", "testsrc=size=320x180:rate=10:duration=3",
                        "-pix_fmt", "yuv420p", str(sample / "renders" / f"{library.SAMPLE_ID}-sound.mp4")], check=True, timeout=60)
    return repo


def routes_for(tmp_path: Path, repo: Path | None, runs: Path | None = None) -> list:
    kit = httpkit.Kit(FakeWeb, is_owner=owner_check)
    return library.library_routes(AppRoute, kit, FakeWeb, repo=repo, data_dir=tmp_path / "data",
                                  runs_dir=runs or tmp_path / "runs")


def go(coro):
    return asyncio.run(coro)


# ---------------------------------------------------------------- repository location, guards

def test_repo_from_team_reads_starter_vars(tmp_path):
    repo = tmp_path / "repo"
    repo.mkdir()
    team = tmp_path / "team-video.json"
    team.write_text(json.dumps({"starter_vars": {"VDLC_REPO": str(repo)}}), encoding="utf-8")
    assert library.repo_from_team(team) == repo.resolve()
    team.write_text(json.dumps({"starter_vars": {"VDLC_REPO": str(tmp_path / "nope")}}), encoding="utf-8")
    assert library.repo_from_team(team) is None
    team.write_text("{broken", encoding="utf-8")
    assert library.repo_from_team(team) is None


def test_every_library_route_is_owner_only(tmp_path):
    routes = routes_for(tmp_path, make_repo(tmp_path))
    assert len(routes) == 10 and all(r.path.startswith("/library/") for r in routes)

    async def run():
        for r in routes:
            path = r.path.replace("{aid}", "logo.test.a").replace("{name}", "alpha")
            assert (await call(routes, r.method, path, user=None)).status == 401, path
            got = await call(routes, r.method, path, owner=False)
            assert (got.status, got.code) == (403, "owner_only"), path
            got = await call(routes, r.method, path, app="other-app")
            assert (got.status, got.code) == (403, "app_token_forbidden"), path
    go(run())


def test_no_repo_answers_503(tmp_path):
    routes = routes_for(tmp_path, None)
    r = go(call(routes, "GET", "/library/assets"))
    assert (r.status, r.code) == (503, "no_repo")


# ---------------------------------------------------------------- asset list

def test_assets_list_filters_counts_and_pages(tmp_path):
    routes = routes_for(tmp_path, make_repo(tmp_path))
    r = go(call(routes, "GET", "/library/assets"))
    assert r.status == 200 and r.body["total"] == 6 and r.body["limit"] == library.LIMIT_DEFAULT
    by = {i["id"]: i for i in r.body["items"]}
    assert r.body["counts"] == {"logo": {"draft": 3}, "character": {"draft": 1}, "sfx": {"accepted": 1},
                                "background": {"deprecated": 1}}
    assert r.body["worlds"]["flat-infographic"] == 5
    a = by["logo.test.a"]
    assert (a["kind"], a["has_file"], a["thumb"], a["license"], a["ext"]) == ("image", True, True, "CC0", "png")
    assert "file" not in a and "/" not in json.dumps(a["id"])  # the list carries no paths
    assert by["char.test.b"]["checks"] == {"ok": False, "n": 2, "failed": [{"key": "height", "msg": "height 12px"}]}
    assert by["logo.test.a"]["checks"] is None
    assert by["sfx.test.tick"]["kind"] == "audio" and by["sfx.test.tick"]["review"]["by"] == "A. Person"
    assert by["bad.traversal"]["has_file"] is False and by["bad.missing"]["has_file"] is False
    assert by["bad.missing"]["note"] == "placeholder"

    r = go(call(routes, "GET", "/library/assets?type=logo&status=draft&limit=2&offset=1"))
    assert r.body["total"] == 3 and r.body["offset"] == 1
    assert [i["id"] for i in r.body["items"]] == ["bad.traversal", "bad.text"]
    r = go(call(routes, "GET", "/library/assets?world=brand-beat"))
    assert [i["id"] for i in r.body["items"]] == ["sfx.test.tick"] and r.body["counts"] == {"sfx": {"accepted": 1}}
    r = go(call(routes, "GET", "/library/assets?q=Customer%20company"))
    assert [i["id"] for i in r.body["items"]] == ["logo.test.a"]
    r = go(call(routes, "GET", "/library/assets?q=company%3Daphx%20LOGO"))  # every word has to hit, case-insensitive
    assert [i["id"] for i in r.body["items"]] == ["logo.test.a"]
    r = go(call(routes, "GET", "/library/assets?type=character&q=nothing-like-this"))
    assert r.body["total"] == 0 and r.body["counts"] == {}
    r = go(call(routes, "GET", "/library/assets?limit=abc"))
    assert (r.status, r.code) == (400, "invalid_query")
    assert go(call(routes, "GET", "/library/assets?limit=99999")).body["limit"] == library.LIMIT_MAX


def test_manifest_is_reread_when_it_changes(tmp_path):
    repo = make_repo(tmp_path)
    lib = library.Library(repo, tmp_path / "data", tmp_path / "runs")
    assert len(lib.manifest()["assets"]) == 6
    man = repo / "assets" / "manifest.json"
    data = json.loads(man.read_text(encoding="utf-8"))
    data["assets"] = data["assets"][:2] + [{"no": "id"}]
    man.write_text(json.dumps(data), encoding="utf-8")
    assert [a["id"] for a in lib.manifest()["assets"]] == ["logo.test.a", "char.test.b"]


# ---------------------------------------------------------------- original files, thumbnails: path safety

def test_asset_file_only_serves_the_registered_image_or_audio(tmp_path):
    repo = make_repo(tmp_path)
    routes = routes_for(tmp_path, repo)
    r = go(call(routes, "GET", "/library/assets/logo.test.a/file"))
    assert r.status == 200 and Path(r.path) == (repo / "assets" / "img" / "logo.png").resolve()
    assert r.headers["Content-Type"] == "image/png" and r.headers["X-Content-Type-Options"] == "nosniff"
    r = go(call(routes, "GET", "/library/assets/char.test.b/file"))  # an absolute path (CDE material is outside the repository)
    assert r.status == 200 and Path(r.path) == tmp_path / "cde" / "sprite.png"
    r = go(call(routes, "GET", "/library/assets/sfx.test.tick/file"))
    assert r.status == 200 and r.headers["Content-Type"] == "audio/wav"
    for aid in ("bad.traversal", "bad.text", "bad.missing", "no.such.asset"):
        r = go(call(routes, "GET", f"/library/assets/{aid}/file"))
        assert (r.status, r.code) == (404, "not_found"), aid
    for aid in ("..", ".hidden", "a*", "-x"):
        r = go(call(routes, "GET", f"/library/assets/{aid}/file"))
        assert (r.status, r.code) == (400, "invalid_id"), aid
    assert library.asset_path(repo, {"file": "img/../../secret.png"}) is None
    assert library.asset_path(repo, {"file": ""}) is None


@needs_ffmpeg
def test_thumbs_are_made_once_and_cached(tmp_path):
    repo = make_repo(tmp_path)
    routes = routes_for(tmp_path, repo)
    r = go(call(routes, "GET", "/library/assets/char.test.b/thumb"))
    assert r.status == 200 and r.headers["Content-Type"] == "image/jpeg"
    thumb = Path(r.path)
    assert thumb.parent == tmp_path / "data" / "library" / "thumbs" and thumb.read_bytes()[:2] == b"\xff\xd8"
    stamp = thumb.stat().st_mtime_ns
    assert Path(go(call(routes, "GET", "/library/assets/char.test.b/thumb")).path) == thumb
    assert thumb.stat().st_mtime_ns == stamp  # the second time it is served from the cache
    r = go(call(routes, "GET", "/library/assets/sfx.test.tick/thumb"))
    assert r.status == 200 and r.headers["Content-Type"] == "image/png" and Path(r.path).read_bytes()[:4] == b"\x89PNG"
    png(tmp_path / "cde" / "sprite.png", 10, 14)  # the source file changed: extract again
    assert Path(go(call(routes, "GET", "/library/assets/char.test.b/thumb")).path) != thumb
    assert not [p for p in thumb.parent.iterdir() if p.name.startswith(".")]  # no half-made file left
    for aid in ("bad.traversal", "bad.text"):
        assert go(call(routes, "GET", f"/library/assets/{aid}/thumb")).status == 404


def test_thumb_404_when_ffmpeg_cannot_make_one(tmp_path, monkeypatch):
    repo = make_repo(tmp_path)
    monkeypatch.setattr(library, "FFMPEG", str(tmp_path / "no-ffmpeg"))
    r = go(call(routes_for(tmp_path, repo), "GET", "/library/assets/logo.test.a/thumb"))
    assert (r.status, r.code) == (404, "not_found")


# ---------------------------------------------------------------- review: a person's decision, through tools/assets.py in the temporary repository

@needs_tool("assets.py")
def test_review_runs_assets_py_on_the_temp_copy(tmp_path):
    real = hashlib.sha256(REAL_MANIFEST.read_bytes()).hexdigest() if REAL_MANIFEST.is_file() else None
    repo = make_repo(tmp_path)
    shutil.copy(VDLC / "tools" / "assets.py", repo / "tools" / "assets.py")
    routes = routes_for(tmp_path, repo)
    r = go(call(routes, "POST", "/library/assets/review",
                json_body={"ids": ["logo.test.a", "char.test.b", "logo.test.a"], "decision": "accept", "by": " A. Person ", "note": ""}))
    assert r.status == 200, r.body
    assert r.body["status"] == "accepted" and [i["id"] for i in r.body["items"]] == ["logo.test.a", "char.test.b"]
    assert all(i["status"] == "accepted" and i["review"]["by"] == "A. Person" for i in r.body["items"])
    man = json.loads((repo / "assets" / "manifest.json").read_text(encoding="utf-8"))
    assert {a["id"]: a["status"] for a in man["assets"]}["char.test.b"] == "accepted"

    r = go(call(routes, "POST", "/library/assets/review", json_body={"ids": ["sfx.test.tick"], "decision": "reject", "by": "A. Person"}))
    assert (r.status, r.code) == (400, "note_required")
    r = go(call(routes, "POST", "/library/assets/review",
                json_body={"ids": ["sfx.test.tick"], "decision": "reject", "by": "A. Person", "note": "--too loud\nreplace it"}))
    assert r.status == 200 and r.body["items"][0]["status"] == "deprecated"
    assert r.body["items"][0]["review"]["note"] == "--too loud replace it"  # a reason that starts with - is written as it is
    log = (repo / "knowledge" / "judgments" / "asset-rejections.md").read_text(encoding="utf-8")
    assert "`sfx.test.tick`: --too loud replace it" in log
    after = go(call(routes, "GET", "/library/assets?status=deprecated")).body
    assert {i["id"] for i in after["items"]} == {"sfx.test.tick", "bad.missing"}

    for body, code in (({"ids": ["logo.*"], "decision": "accept", "by": "x"}, "invalid_review"),
                       ({"ids": ["-h"], "decision": "accept", "by": "x"}, "invalid_review"),
                       ({"ids": [], "decision": "accept", "by": "x"}, "invalid_review"),
                       ({"ids": ["logo.test.a"], "decision": "delete", "by": "x"}, "invalid_review"),
                       ({"ids": ["logo.test.a"], "decision": "accept"}, "invalid_review"),
                       ({"ids": ["logo.test.a"], "decision": "deprecate", "by": "x", "note": 3}, "invalid_review")):
        got = go(call(routes, "POST", "/library/assets/review", json_body=body))
        assert (got.status, got.code) == (400, code), body
    got = go(call(routes, "POST", "/library/assets/review", json_body={"ids": ["no.such"], "decision": "accept", "by": "x"}))
    assert (got.status, got.code) == (404, "not_found")
    if real is not None:
        assert hashlib.sha256(REAL_MANIFEST.read_bytes()).hexdigest() == real  # the real manifest was never touched


def test_review_reports_a_failing_tool(tmp_path):
    repo = make_repo(tmp_path)
    (repo / "tools" / "assets.py").write_text("import sys\nprint('broken')\nsys.exit(2)\n", encoding="utf-8")
    r = go(call(routes_for(tmp_path, repo), "POST", "/library/assets/review",
                json_body={"ids": ["logo.test.a"], "decision": "accept", "by": "x"}))
    assert (r.status, r.code) == (500, "review_failed") and "broken" in r.body["error"]


# ---------------------------------------------------------------- components

def test_components_parse_cards_and_preview_times(tmp_path):
    repo = make_repo(tmp_path)
    routes = routes_for(tmp_path, repo)
    r = go(call(routes, "GET", "/library/components"))
    assert r.status == 200 and [c["name"] for c in r.body] == ["alpha", "beta", "gamma"]
    alpha, beta, gamma = r.body
    assert (alpha["what"], alpha["params"], alpha["forms"], alpha["source"], alpha["sample"]) == ("The first", "`a` 1", "General", "Somewhere", "Whole film")
    assert alpha["card"] == "knowledge/recipes/hf-alpha.md" and beta["card"] is None
    assert not any(c["preview"] for c in r.body)  # the sample film is not rendered yet
    assert beta["preview_at"] == 1.5 and beta["preview_mark"] == "w2" and beta["preview_scene"] == "compositions/s2.html"
    assert gamma["preview_at"] is None
    r = go(call(routes, "GET", "/library/components/alpha/card"))
    assert r.status == 200 and r.body["title"] == "Recipe card · hf-alpha" and r.body["text"].startswith("# hf-alpha")
    assert (go(call(routes, "GET", "/library/components/beta/card"))).status == 404
    assert (go(call(routes, "GET", "/library/components/Bad_Name/card"))).code == "invalid_name"
    assert (go(call(routes, "GET", "/library/components/alpha/preview"))).status == 404


def test_preview_times_follow_marks_and_scenes():
    scenes = library.parse_scenes(SAMPLE_DOC, 3.0)
    assert scenes == [{"file": "index.html", "start": 0.0, "end": 3.0, "components": ["alpha"]},
                      {"file": "compositions/s2.html", "start": 1.0, "end": 2.5, "components": ["beta", "alpha"]}]
    marks = {"duration": 3.0, "marks": [{"name": "w2", "t": 1.2, "note": "scene two (beta)"}, {"name": "late", "t": 2.9, "note": ""}]}
    got = library.preview_times(["alpha", "beta", "gamma"], scenes, marks)
    assert got["beta"] == {"at": 1.5, "mark": "w2", "scene": "compositions/s2.html"}  # the mark note names it
    assert got["alpha"] == {"at": 1.5, "mark": None, "scene": "index.html"}  # falls back to the midpoint of that scene
    assert "gamma" not in got  # not in the sample
    library.PREVIEW_HINTS["beta"] = ("late", 0.0)  # the hinted mark is not in beta's scene: not used
    try:
        assert library.preview_times(["beta"], scenes, marks)["beta"]["mark"] == "w2"
    finally:
        del library.PREVIEW_HINTS["beta"]


@pytest.mark.skipif(not (VDLC / "kit" / "hf" / "README.md").is_file(), reason="no repository")
def test_real_component_table_parses():
    rows = library.parse_components((VDLC / "kit" / "hf" / "README.md").read_text(encoding="utf-8"))
    names = [r["name"] for r in rows]
    assert len(names) >= 13 and names[0] == "spring" and "blur-dissolve" in names
    assert set(library.PREVIEW_HINTS) <= set(names)  # every hint matches a component


@needs_ffmpeg
def test_component_preview_is_a_cached_still(tmp_path):
    repo = make_repo(tmp_path, video=True)
    routes = routes_for(tmp_path, repo)
    comps = go(call(routes, "GET", "/library/components")).body
    assert [c["preview"] for c in comps] == [True, True, False]
    r = go(call(routes, "GET", "/library/components/beta/preview"))
    assert r.status == 200 and r.headers["Content-Type"] == "image/jpeg"
    still = Path(r.path)
    assert still.parent == tmp_path / "data" / "library" / "previews" and still.read_bytes()[:2] == b"\xff\xd8"
    assert Path(go(call(routes, "GET", "/library/components/beta/preview")).path) == still
    assert go(call(routes, "GET", "/library/components/gamma/preview")).status == 404


# ---------------------------------------------------------------- form capabilities

def test_forms_runs_capabilities_and_caches(tmp_path):
    repo = make_repo(tmp_path)
    count = tmp_path / "calls.txt"
    (repo / "tools" / "capabilities.py").write_text(
        "import json, sys\n"
        f"open({str(count)!r}, 'a').write('x')\n"
        "assert sys.argv[1:] == ['--json']\n"
        "print(json.dumps({'rows': [{'form': 'data-story', 'level': 'Can do'}]}))\n", encoding="utf-8")
    now = [100.0]
    lib = library.Library(repo, tmp_path / "data", tmp_path / "runs", clock=lambda: now[0])
    assert lib.forms() == {"rows": [{"form": "data-story", "level": "Can do"}]}
    now[0] += 30
    lib.forms()
    assert count.read_text() == "x"
    now[0] += 31
    lib.forms()
    assert count.read_text() == "xx"
    r = go(call(routes_for(tmp_path, repo), "GET", "/library/forms"))
    assert r.status == 200 and r.body["rows"][0]["form"] == "data-story"
    (repo / "tools" / "capabilities.py").write_text("print('not JSON')\n", encoding="utf-8")
    r = go(call(routes_for(tmp_path, repo), "GET", "/library/forms"))
    assert (r.status, r.code) == (502, "tool_failed")


# ---------------------------------------------------------------- run statistics

def runstats_module():
    spec = importlib.util.spec_from_file_location("runstats_under_test", VDLC / "tools" / "runstats.py")
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def write_run(runs: Path, rid: str, state: dict, events: list) -> None:
    d = runs / rid
    d.mkdir(parents=True)
    (d / "run.json").write_text(json.dumps(dict(state, id=rid)), encoding="utf-8")
    (d / "events.jsonl").write_text("".join(json.dumps(e) + "\n" for e in events) + "{torn", encoding="utf-8")


def att(n, kind, start, end, credits):
    return {"n": n, "kind": kind, "started": start, "ended": end, "credits": credits}


def synthetic_runs(tmp_path: Path) -> Path:
    runs = tmp_path / "runs"
    v1_roles = [{"key": "prep", "title": "Prep"}, {"key": "g0-pack", "title": "Kickoff material", "gate": "human", "gate_label": "Kickoff"},
                {"key": "script", "title": "Screenwriter"}, {"key": "voice", "title": "Voiceover"}]
    write_run(runs, "r1000aaaa", {
        "team": {"version": 1, "roles": v1_roles}, "status": "stopped", "started_at": 1000.0, "ended_at": 2300.0, "paused_s": 0,
        "lanes": {"prep": {"status": "merged", "attempts": [att(1, "work", 1000, 1060, 2.0)]},
                  "g0-pack": {"status": "merged", "gate": "approved", "attempts": [att(1, "work", 1060, 1180, 4.0)]},
                  "script": {"status": "merged", "attempts": [att(1, "work", 2000, 2120, 3.0), att(2, "fix", 2200, 2260, 1.0)]},
                  "voice": {"status": "skipped", "attempts": []}}},
        [{"seq": 1, "at": 1000, "kind": "run", "role": None}, {"seq": 2, "at": 1180, "kind": "gate", "role": "g0-pack"},
         {"seq": 3, "at": 1900, "kind": "approved", "role": "g0-pack"}, {"seq": 3, "at": 1900, "kind": "approved", "role": "g0-pack"}])
    v2_roles = [{"key": "prep", "title": "Prep", "tool": {"run": "x"}}, {"key": "proposal", "title": "Creative proposal", "gate": "human", "gate_label": "Kickoff"},
                {"key": "motion-a", "title": "Motion A"}, {"key": "retro", "title": "Retrospective"}]
    write_run(runs, "r2000bbbb", {
        "team": {"version": "2.0", "roles": v2_roles}, "status": "gating", "started_at": 5000.0, "ended_at": None,
        "lanes": {"prep": {"status": "merged", "attempts": [att(1, "tool", 5000, 5001, None), att(2, "tool", 5100, 5106, None)]},
                  "proposal": {"status": "merged", "gate": "pending", "attempts": [att(1, "work", 5106, 5346, 16.0)]},
                  "motion-a": {"status": "failed", "attempts": [att(1, "work", 5400, 6000, None)]},
                  "retro": {"status": "waiting", "attempts": []}}},
        [{"seq": 1, "at": 5000, "kind": "run", "role": None}, {"seq": 2, "at": 5346, "kind": "gate", "role": "proposal"},
         {"seq": 3, "at": 6000, "kind": "failed", "role": "motion-a"}])
    write_run(runs, "r3000cccc", {"team": {"version": "2.0", "roles": v2_roles}, "lanes": {}}, [])
    (runs / "r3000cccc" / "run.json").write_text(json.dumps({"id": "r9999zzzz", "lanes": {}}))  # the id does not match the directory: skipped
    (runs / "notarun").mkdir()
    return runs


@needs_tool("runstats.py")
def test_runstats_on_synthetic_runs(tmp_path):
    rs = runstats_module()
    d = rs.compute(synthetic_runs(tmp_path))
    assert [r["id"] for r in d["runs"]] == ["r1000aaaa", "r2000bbbb"] and d["latest"] == "v2"
    assert set(d["versions"]) == {"v1", "v2"}
    assert d["versions"]["v1"]["label"] == "v1 (4 nodes)" and d["versions"]["v2"]["run_ids"] == ["r2000bbbb"]
    r1, r2 = d["runs"]
    assert (r1["version"], r1["team_version"], r1["nodes"]) == ("v1", 1, 4)
    assert r1["g0"] == {"role": "g0-pack", "reached": True, "wall_min": 3.0, "credits": 6.0, "attempts": 2}
    assert (r1["wall_min"], r1["wait_min"], r1["team_min"]) == (21.67, 12.0, 9.67)
    assert r1["gates"] == [{"role": "g0-pack", "label": "Kickoff", "reached_min": 3.0, "decided_min": 15.0, "wait_min": 12.0}]
    assert r1["total"] == {"credits": 10.0, "attempts": 4, "active_min": 6.0, "lanes_run": 3, "lanes_ok": 3, "lanes_failed": 0,
                           "lanes_skipped": 1, "credits_missing": 0}
    assert r2["g0"]["wall_min"] == 5.77 and r2["g0"]["credits"] == 16.0 and r2["ended"] is None
    assert r2["wall_min"] == 16.67  # not ended yet: up to the last record
    v1 = {row["key"]: row for row in d["versions"]["v1"]["roles"]}
    s = v1["script"]
    assert (s["runs"], s["bounce_rate"], s["success_rate"], s["kinds"]) == (1, 1.0, 1.0, {"fix": 1, "work": 1})
    assert s["attempt_min"] == {"n": 2, "median": 1.5, "mean": 1.5} and s["lane_min"]["median"] == 3.0
    assert s["lane_credits"]["median"] == 4.0 and s["attempts_per_lane"]["max"] == 2
    assert (v1["voice"]["runs"], v1["voice"]["skipped"], v1["voice"]["bounce_rate"]) == (0, 1, None)
    v2 = {row["key"]: row for row in d["versions"]["v2"]["roles"]}
    assert v2["prep"]["node"] == "tool" and v2["prep"]["lane_credits"] is None and v2["prep"]["bounce_rate"] == 1.0
    assert v2["proposal"]["gate"] == "Kickoff" and v2["proposal"]["success_rate"] == 1.0
    m = v2["motion-a"]
    assert (m["success_rate"], m["credits_missing"], m["lane_credits"]["n"], m["lane_min"]["median"]) == (0.0, 1, 0, 10.0)
    assert "script" not in v2 and "g0-pack" not in v2  # the nodes of the two versions do not mix


@needs_tool("runstats.py")
def test_runstats_writes_json_and_md_in_its_own_repo(tmp_path):
    repo = tmp_path / "copy"
    (repo / "tools").mkdir(parents=True)
    shutil.copy(VDLC / "tools" / "runstats.py", repo / "tools" / "runstats.py")
    runs = synthetic_runs(tmp_path)
    out = subprocess.run([sys.executable, str(repo / "tools" / "runstats.py"), "--runs", str(runs)], capture_output=True, text=True, timeout=60)
    assert out.returncode == 0, out.stderr
    d = json.loads((repo / "knowledge" / "run-stats.json").read_text(encoding="utf-8"))
    assert set(d["versions"]) == {"v1", "v2"}
    md = (repo / "knowledge" / "run-stats.md").read_text(encoding="utf-8")
    head = md.split("\n---", 1)[0]
    assert 'title: "Run statistics' in head and "tags: [ai-dlc, reference]" in head and "status: draft" in head
    assert "+08:00" in head and "do not edit by hand" in md and "## 1. v1 (4 nodes)" in md and "## 2. v2 (4 nodes)" in md
    assert "| `script` Screenwriter | Agent | 1 |" in md and "Nodes that have not run yet: `voice` (skipped 1 times)" in md
    first = head.split("date: ", 1)[1].splitlines()[0]
    subprocess.run([sys.executable, str(repo / "tools" / "runstats.py"), "--runs", str(runs)], check=True, timeout=60)
    again = (repo / "knowledge" / "run-stats.md").read_text(encoding="utf-8").split("\n---", 1)[0]
    assert again.split("date: ", 1)[1].splitlines()[0] == first  # date keeps the first one, lastmod is updated
    rs = runstats_module()
    lines = "\n".join(rs.prep_section(repo))
    assert "## Measured time and credits" in lines and "v2 (4 nodes): 1 runs" in lines and "v1 (4 nodes) 1 runs" in lines
    assert "| `prep` Prep | Tool | 1 |" in lines and "Not measured: `retro`" in lines
    assert "v1 (4 nodes): 1 runs" in "\n".join(rs.prep_section(repo, "v1"))
    assert "No run statistics yet" in "\n".join(rs.prep_section(tmp_path / "empty"))


@needs_tool("runstats.py")
def test_stats_route_runs_the_tool_on_the_app_runs(tmp_path):
    repo = make_repo(tmp_path)
    shutil.copy(VDLC / "tools" / "runstats.py", repo / "tools" / "runstats.py")
    r = go(call(routes_for(tmp_path, repo, synthetic_runs(tmp_path)), "GET", "/library/stats"))
    assert r.status == 200 and [x["id"] for x in r.body["runs"]] == ["r1000aaaa", "r2000bbbb"]
    assert not (repo / "knowledge" / "run-stats.json").exists()  # the board only reads, it writes no file
    r = go(call(routes_for(tmp_path, repo, tmp_path / "no-runs"), "GET", "/library/stats"))
    assert r.status == 200 and r.body["runs"] == [] and r.body["versions"] == {}
