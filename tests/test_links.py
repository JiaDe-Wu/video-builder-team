"""Hostile cases for what the backend writes, copies, removes, stops and runs where a role session can write (the classes of
Kiro Crew #41059's two security reviews, applied to this app). The role sessions work unattended and can write the run's
worktrees, the app's work folder and the app's own folders; the backend runs in the gateway, outside the sandbox. So:

- a link a session plants where the backend writes, copies or removes leaves what it points to as it was;
- a ``site.json`` that names another process does not get that process stopped;
- what reads the files sessions wrote (ffmpeg on a film, the asset library's tools, the version checks) runs in the sandbox,
  and, in the host's real sandbox (``VIDEO_BUILDER_REAL_SANDBOX=1``), cannot read a file the ``standard`` tier hides.
"""

import asyncio
import json
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path

import pytest

from teamkit import FakeManager, make_run, mod, sh

safefs, gitwork, store_mod, site_mod, toolrun, uploads = (mod("safefs"), mod("gitwork"), mod("store"), mod("site"),
                                                          mod("toolrun"), mod("uploads"))
board, library, setup_mod, constants, service_mod = mod("board"), mod("library"), mod("setup"), mod("constants"), mod("service")
sandbox = mod("sandbox")

OWNERS = "the owner's own file\n"
REAL = os.environ.get("VIDEO_BUILDER_REAL_SANDBOX") == "1"
HAS_FFMPEG = bool(shutil.which(board.FFMPEG) or Path(board.FFMPEG).is_file())


def outside(tmp_path: Path, name: str = "secret.txt", text: str = OWNERS) -> Path:
    d = tmp_path / "outside"
    d.mkdir(exist_ok=True)
    p = d / name
    p.write_text(text, encoding="utf-8")
    return p


def tree(d: Path) -> list[str]:
    return sorted(p.relative_to(d).as_posix() for p in d.rglob("*"))


@pytest.fixture
def fake(sandbox_sdk):
    if sandbox_sdk is None:
        pytest.skip("running in the host's real sandbox")
    return sandbox_sdk


# ---------------------------------------------------------------- the helper itself

def test_a_write_replaces_a_link_and_leaves_what_it_points_to(tmp_path):
    root, target = tmp_path / "root", outside(tmp_path)
    root.mkdir()
    (root / "f.txt").symlink_to(target)
    safefs.write_text(root, root / "f.txt", "new")
    assert target.read_text() == OWNERS
    assert not (root / "f.txt").is_symlink() and (root / "f.txt").read_text() == "new"
    assert [p.name for p in root.iterdir()] == ["f.txt"]  # no temporary file left


def test_an_append_a_read_or_a_new_file_through_a_link_is_refused_or_replaces_it(tmp_path):
    root, target = tmp_path / "root", outside(tmp_path)
    root.mkdir()
    (root / "log").symlink_to(target)
    with pytest.raises(safefs.Unsafe):
        safefs.write_text(root, root / "log", "appended\n", append=True)
    with pytest.raises(safefs.Unsafe):
        safefs.read_text(root, root / "log")
    with safefs.open_new(root, root / "log") as fh:  # a new file: renamed into place, the link goes
        fh.write(b"fresh")
    assert target.read_text() == OWNERS and (root / "log").read_bytes() == b"fresh" and not (root / "log").is_symlink()


def test_a_link_on_the_way_is_refused_for_every_operation(tmp_path):
    root, away = tmp_path / "root", tmp_path / "away"
    root.mkdir()
    away.mkdir()
    (away / "keep").write_text("kept")
    (root / "sub").symlink_to(away)
    for op in (lambda: safefs.write_text(root, root / "sub" / "f", "x"),
               lambda: safefs.write_text(root, root / "sub" / "f", "x", append=True),
               lambda: safefs.write_bytes(root, root / "sub" / "f", b"x"),
               lambda: safefs.make_dir(root, root / "sub" / "d"),
               lambda: safefs.remove_tree(root, root / "sub" / "keep"),
               lambda: safefs.unlink(root, root / "sub" / "keep"),
               lambda: safefs.open_new(root, root / "sub" / "f"),
               lambda: safefs.symlink(root, root / "sub" / "l", "/etc/passwd"),
               lambda: safefs.read_text(root, root / "sub" / "keep"),
               lambda: safefs.files(root, root / "sub")):
        with pytest.raises(safefs.Unsafe):
            op()
    assert tree(away) == ["keep"] and (away / "keep").read_text() == "kept"


def test_a_path_outside_the_root_is_refused(tmp_path):
    root = tmp_path / "root"
    root.mkdir()
    for path in (root / ".." / "x", tmp_path / "x", root):
        with pytest.raises(safefs.Unsafe):
            safefs.write_text(root, path, "x")
    assert not (tmp_path / "x").exists()


def test_removing_a_tree_removes_its_links_and_not_what_they_point_to(tmp_path):
    root, target = tmp_path / "root", outside(tmp_path)
    (root / "t" / "d").mkdir(parents=True)
    (root / "t" / "d" / "f").write_text("x")
    (root / "t" / "to-file").symlink_to(target)
    (root / "t" / "to-dir").symlink_to(target.parent)
    safefs.remove_tree(root, root / "t")
    assert not (root / "t").exists() and target.read_text() == OWNERS and tree(target.parent) == ["secret.txt"]


def test_a_copy_keeps_links_that_stay_inside_and_leaves_out_the_others(tmp_path):
    src, root, target = tmp_path / "src", tmp_path / "root", outside(tmp_path, text="TOP SECRET\n")
    (src / "d").mkdir(parents=True)
    (src / "a.txt").write_text("a")
    (src / "inner").symlink_to("a.txt")
    (src / "d" / "up").symlink_to("../a.txt")
    (src / "escape").symlink_to("../outside/secret.txt")
    (src / "abs").symlink_to(target)
    (src / "dirlink").symlink_to(target.parent)
    report = safefs.copy_tree(src, root, root / "copy")
    copy = root / "copy"
    assert sorted(report["left_out"]) == ["abs", "dirlink", "escape"]
    assert os.readlink(copy / "inner") == "a.txt" and os.readlink(copy / "d" / "up") == "../a.txt"
    assert not any(os.path.lexists(copy / n) for n in ("abs", "dirlink", "escape"))
    assert all(b"TOP SECRET" not in p.read_bytes() for p in copy.rglob("*") if p.is_file())


# ---------------------------------------------------------------- the maintainers' five cases

def test_a_decisions_file_committed_as_a_link_leaves_the_file_it_points_to_unchanged(tmp_path):
    async def go():
        run = make_run(tmp_path, FakeManager())
        await run._setup()
        run_wt, rel, target = Path(run.s["run_wt"]), run.decisions_file, outside(tmp_path)
        (run_wt / rel).parent.mkdir(parents=True, exist_ok=True)
        (run_wt / rel).symlink_to(target)
        sh(run_wt, "add", "-A")
        sh(run_wt, "commit", "-q", "-m", "a role's work, merged")
        run.s["gate_notes"] = {run.order[0]: "Go ahead with direction B"}
        await run._record_decisions()
        assert target.read_text() == OWNERS
        assert not (run_wt / rel).is_symlink() and "direction B" in (run_wt / rel).read_text()
        assert "direction B" in sh(run_wt, "show", f"HEAD:{rel}")  # committed as a file, in place of the link

    asyncio.run(go())


def test_a_review_doc_and_project_json_committed_as_links_are_not_written_or_read_through(tmp_path):
    async def go():
        run = make_run(tmp_path, FakeManager())
        await run._setup()
        run_wt = Path(run.s["run_wt"])
        doc_target = outside(tmp_path)
        json_target = outside(tmp_path, "settings.json", '{"form": "leak", "token": "s3cr3t"}')
        key = next(k for k in run.order if not run.roles[k]["writable"])
        run.roles[key]["review_doc"] = "docs/review.md"
        (run_wt / "docs").mkdir(exist_ok=True)
        (run_wt / "docs" / "review.md").symlink_to(doc_target)
        (run_wt / "project.json").symlink_to(json_target)
        sh(run_wt, "add", "-A")
        sh(run_wt, "commit", "-q", "-m", "links")
        await run._record_review(key, "Ready to ship")
        assert doc_target.read_text() == OWNERS and (run_wt / "docs" / "review.md").read_text() == "Ready to ship\n"
        assert await run.set_form("explainer", "[run] form: explainer") is False  # not read through the link: left as it is
        assert json_target.read_text() == '{"form": "leak", "token": "s3cr3t"}'
        run._read_delivery(key, "project.json")  # a JSON file a role proposes: never read through a link
        assert "s3cr3t" not in json.dumps(run.s)

    asyncio.run(go())


def test_a_new_run_from_a_starter_with_a_link_outside_does_not_carry_that_files_contents(tmp_path):
    app = tmp_path / "app"
    starter = app / "starters" / "video"
    (starter / "docs").mkdir(parents=True)
    (starter / "README.md").write_text("# Film\n\n## Request\n\n(to be replaced)\n", encoding="utf-8")
    secret = outside(tmp_path, text="TOP SECRET VDLC_KIT\n")
    (starter / "notes.md").symlink_to(secret)
    (starter / "docs" / "key.md").symlink_to(secret)
    (starter / "docs" / "readme.md").symlink_to("../README.md")  # inside the starter: kept as a link
    work = tmp_path / "work"
    repo = work / "runs" / "r1" / "repo"
    asyncio.run(gitwork.create_repo(starter, repo, "Make a film", "Film", values={"VDLC_KIT": "/kit"}, root=work, within=app))
    assert not os.path.lexists(repo / "notes.md") and not os.path.lexists(repo / "docs" / "key.md")
    assert os.readlink(repo / "docs" / "readme.md") == "../README.md"
    assert "Make a film" in (repo / "README.md").read_text()
    grep = subprocess.run([constants.GIT_BIN, "-C", str(repo), "grep", "-q", "TOP SECRET", "HEAD"], env=gitwork._ENV)
    assert grep.returncode == 1  # nowhere in the run's first commit
    assert secret.read_text() == "TOP SECRET VDLC_KIT\n"  # and the placeholder fill did not write through a link
    # a starter that is itself a link out of the app's folder is refused
    (app / "starters" / "evil").symlink_to(tmp_path / "outside")
    with pytest.raises(safefs.Unsafe):
        asyncio.run(gitwork.create_repo(app / "starters" / "evil", work / "runs" / "r2" / "repo", "x", "x", root=work, within=app))


def test_filling_placeholders_never_writes_through_a_link(tmp_path):
    repo, secret = tmp_path / "repo", outside(tmp_path, text="VDLC_KIT\n")
    repo.mkdir()
    (repo / "a.md").write_text("VDLC_KIT\n")
    (repo / "b.md").symlink_to(secret)
    (repo / "dir").symlink_to(secret.parent)
    assert gitwork.fill_vars(repo, {"VDLC_KIT": "/kit"}) == ["a.md"]
    assert secret.read_text() == "VDLC_KIT\n" and (repo / "a.md").read_text() == "/kit\n"


def test_a_link_in_place_of_a_runs_events_or_state_leaves_its_target_unchanged(tmp_path):
    runs = tmp_path / "data" / "runs"
    st = store_mod.Store(runs)
    (runs / "r1abcd").mkdir(parents=True)
    events = outside(tmp_path)
    (runs / "r1abcd" / "events.jsonl").symlink_to(events)
    with pytest.raises(OSError):
        st.write("r1abcd", json.dumps({"id": "r1abcd"}), ['{"seq": 1}\n'])
    assert events.read_text() == OWNERS
    assert store_mod.all_events(runs / "r1abcd" / "events.jsonl") == []  # not read through it either
    (runs / "r2abcd").mkdir()
    state = outside(tmp_path, "state.json", '{"keep": true}')
    (runs / "r2abcd" / "run.json").symlink_to(state)
    st.write("r2abcd", json.dumps({"id": "r2abcd"}), [])
    assert state.read_text() == '{"keep": true}' and json.loads((runs / "r2abcd" / "run.json").read_text()) == {"id": "r2abcd"}
    (runs / "r3abcd").symlink_to(tmp_path / "outside")  # the run's folder itself
    with pytest.raises(OSError):
        st.write("r3abcd", json.dumps({"id": "r3abcd"}), ['{"seq": 1}\n'])
    assert tree(tmp_path / "outside") == ["secret.txt", "state.json"]
    (runs / "r3abcd").unlink()
    st.remove_events("r1abcd")  # an imported run written again: the link goes, its target stays
    assert not os.path.lexists(runs / "r1abcd" / "events.jsonl") and events.read_text() == OWNERS


def test_a_link_in_place_of_a_runs_wt_folder_leaves_its_target_unchanged(tmp_path):
    async def go():
        run = make_run(tmp_path, FakeManager())
        await run._setup()
        root = Path(run.s["repo"]).parent
        elsewhere = tmp_path / "elsewhere"
        key = next(k for k in run.order if run.roles[k]["writable"] and run.tool_of(k) is None)
        for name in (key, "_run"):  # folders named like a role, and like the run's own worktree
            (elsewhere / name).mkdir(parents=True)
            (elsewhere / name / "keep.txt").write_text("mine")
        before = tree(elsewhere)
        os.rename(root / "wt", tmp_path / "wt-aside")
        (root / "wt").symlink_to(elsewhere)
        with pytest.raises(safefs.Unsafe):
            await gitwork.add_worktree(Path(run.s["repo"]), root / "wt" / key, f"team/{run.rid}/{key}", run.s["base"],
                                       root=run.fs_root)
        with pytest.raises((OSError, gitwork.GitError)):  # the same through the run: the role does not start, nothing is removed
            await run._start(key, "work", FakeManager())
        assert tree(elsewhere) == before and (elsewhere / key / "keep.txt").read_text() == "mine"
        # a link in place of one role's worktree: the link goes, what it points to stays, and the worktree is made
        (root / "wt").unlink()
        os.rename(tmp_path / "wt-aside", root / "wt")
        (root / "wt" / key).symlink_to(elsewhere / key)
        assert await gitwork.add_worktree(Path(run.s["repo"]), root / "wt" / key, f"team/{run.rid}/{key}", run.s["base"],
                                          root=run.fs_root) is True
        assert (root / "wt" / key / ".git").is_file() and tree(elsewhere) == before

    asyncio.run(go())


def _wait_gone(proc: subprocess.Popen, s: float = 3.0) -> bool:
    deadline = time.monotonic() + s
    while time.monotonic() < deadline:
        if proc.poll() is not None:
            return True
        time.sleep(0.05)
    return False


@pytest.mark.skipif(site_mod.LSOF is None, reason="no lsof")
def test_a_site_json_that_names_another_process_leaves_that_process_running(tmp_path):
    runs = tmp_path / "work" / "runs"
    inside = runs / "r1" / "wt" / "_run"
    (inside / "backend").mkdir(parents=True)
    (inside / "backend" / "server.js").write_text("setInterval(() => {}, 1000)\n")
    away = tmp_path / "away"
    (away / "backend").mkdir(parents=True)
    (away / "backend" / "server.js").write_text("setInterval(() => {}, 1000)\n")
    node = shutil.which("node")
    victims = [  # each in a session of its own, as the app starts its site
        subprocess.Popen(["sleep", "300"], cwd=inside, start_new_session=True),  # where a site runs, but not node <entry>
        *([subprocess.Popen([node, "backend/server.js"], cwd=away, start_new_session=True)] if node else []),  # node <entry>, elsewhere
    ]
    state = tmp_path / "data" / "state" / "site.json"
    state.parent.mkdir(parents=True)
    try:
        time.sleep(0.3)
        for v, cwd in zip(victims, (inside, away)):
            state.write_text(json.dumps({"pid": v.pid, "port": 8080, "run": "r1", "cwd": str(cwd.resolve()), "entry": "backend/server.js"}))
            asyncio.run(site_mod.Site(state_file=state, runs_root=runs)._reap())
            assert not _wait_gone(v, 1.0), f"{v.args} was stopped"
            assert not state.exists()  # the claim is dropped
        # the gateway's own process, named in the file, is left alone too
        state.write_text(json.dumps({"pid": os.getpid(), "cwd": str(inside.resolve()), "entry": "backend/server.js"}))
        asyncio.run(site_mod.Site(state_file=state, runs_root=runs)._reap())
    finally:
        for v in victims:
            v.kill()
            v.wait()


def test_a_site_json_that_is_a_link_is_neither_read_nor_written_through(tmp_path):
    target = outside(tmp_path, "site.json", json.dumps({"pid": os.getpid(), "cwd": "/"}))
    state = tmp_path / "data" / "state" / "site.json"
    state.parent.mkdir(parents=True)
    state.symlink_to(target)
    site = site_mod.Site(state_file=state, runs_root=tmp_path / "work" / "runs")
    asyncio.run(site._reap())
    site._keep({"pid": 1, "cwd": "/x"})
    assert json.loads(target.read_text()) == {"pid": os.getpid(), "cwd": "/"} and not state.is_symlink()


# ---------------------------------------------------------------- the other places a session can write

def test_a_link_in_place_of_a_tool_log_is_replaced_and_what_it_points_to_left(tmp_path):
    target = outside(tmp_path)
    wt = tmp_path / "wt"
    log = wt / "build" / "tools" / "voice-1.log"
    log.parent.mkdir(parents=True)
    log.symlink_to(target)

    async def go(job):
        job.start()
        await job.task
        return job.result()

    assert asyncio.run(go(toolrun.Job(1, "echo voiced", wt, log, 30, log_root=tmp_path))) == {"rc": 0, "timed_out": False, "error": None}
    assert target.read_text() == OWNERS and not log.is_symlink() and "voiced" in log.read_text()
    shutil.rmtree(wt / "build")
    (wt / "build").symlink_to(target.parent)  # a link on the way: the command does not run at all
    res = asyncio.run(go(toolrun.Job(2, "touch ran", wt, log, 30, log_root=tmp_path)))
    assert res["rc"] is None and "cannot open its log" in res["error"] and not (wt / "ran").exists()
    assert tree(target.parent) == ["secret.txt"]
    assert toolrun.log_lines(wt / "build" / "secret.txt", root=tmp_path) == []  # and a log is never read through a link


def test_linking_the_shared_folders_moves_nothing_where_a_link_leads(tmp_path):
    work = tmp_path / "work"
    wt, shared, away = work / "runs" / "r1" / "wt" / "editor", work / "runs" / "r1" / "shared", tmp_path / "away"
    (wt / "build").mkdir(parents=True)
    (wt / "build" / "frame.png").write_bytes(b"png")
    shared.mkdir(parents=True)
    away.mkdir()
    (shared / "build").symlink_to(away)
    with pytest.raises(safefs.Unsafe):
        gitwork.link_shared(wt, shared, ["build/"], root=work)
    assert tree(away) == [] and (wt / "build" / "frame.png").exists()
    # a link a session made in the worktree, to somewhere else: removed, and its target left
    (shared / "build").unlink()
    shutil.rmtree(wt / "build")
    (wt / "build").symlink_to(away)
    (wt / "renders").mkdir()
    (wt / "renders" / "cut.mp4").symlink_to(outside(tmp_path))  # a link a role left in a real folder moves as the link
    assert gitwork.link_shared(wt, shared, ["build/", "renders/"], root=work) == ["build", "renders"]
    assert os.readlink(wt / "build") == str(shared / "build") and tree(away) == []
    assert (shared / "renders" / "cut.mp4").is_symlink() and outside(tmp_path).read_text() == OWNERS


def test_info_exclude_and_git_config_are_never_appended_through_a_link(tmp_path):
    repo, target = tmp_path / "repo", outside(tmp_path)
    (repo / ".git" / "info").mkdir(parents=True)
    (repo / ".git" / "info" / "exclude").symlink_to(target)
    with pytest.raises(safefs.Unsafe):
        gitwork.exclude_shared(repo, ["build/"], root=tmp_path)
    assert target.read_text() == OWNERS


def test_uploads_are_never_written_through_a_link(tmp_path):
    data, away = tmp_path / "data", tmp_path / "away"
    (data / "uploads").mkdir(parents=True)
    away.mkdir()
    (data / "uploads" / "r1abcd").symlink_to(away)  # a guessed run id, planted before the run exists
    items = uploads.check([{"kind": "doc", "name": "brief.md", "data": "aGVsbG8="}])
    with pytest.raises(safefs.Unsafe):
        uploads.save(items, data / "uploads" / "r1abcd", data)
    assert tree(away) == []


def test_site_and_sessions_state_move_into_the_read_only_folder_and_a_link_there_is_dropped(tmp_path):
    import logging
    from types import SimpleNamespace
    data = tmp_path / "data"
    data.mkdir()
    (data / "sessions.json").write_text('{"infos": [], "folders": {}}')
    target = outside(tmp_path, "site.json", '{"pid": 1}')
    (data / "site.json").symlink_to(target)
    ctx = SimpleNamespace(name="video-builder-team", logger=logging.getLogger("t"), data_dir=str(data))
    svc = service_mod.Service(ctx, manager=FakeManager(), work_root=tmp_path / "work")
    svc._move_state()
    assert (data / "state" / "sessions.json").read_text() == '{"infos": [], "folders": {}}'
    assert not os.path.lexists(data / "sessions.json") and not os.path.lexists(data / "site.json")
    assert not (data / "state" / "site.json").exists() and target.read_text() == '{"pid": 1}'
    assert svc.site.state_file == data / "state" / "site.json" and svc.sessions.state_file == data / "state" / "sessions.json"


def test_the_manifest_declares_the_data_folders_agents_may_only_read():
    app = json.loads((Path(__file__).resolve().parents[1] / "app.json").read_text())
    assert set(app["agentReadOnlyDirs"]) == {"state", "runs", "uploads", "library"}
    assert service_mod.STATE_DIR == "state"


# ---------------------------------------------------------------- what reads the sessions' files runs in the sandbox

def _film(path: Path) -> Path:
    path.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run([board.FFMPEG, "-v", "error", "-y", "-f", "lavfi", "-i", "testsrc=size=320x180:rate=10:duration=2",
                    "-pix_fmt", "yuv420p", str(path)], check=True, timeout=60)
    return path


@pytest.mark.skipif(not HAS_FFMPEG, reason="no ffmpeg")
def test_a_films_poster_is_taken_in_the_sandbox_and_a_link_at_its_cache_is_replaced(tmp_path, fake):
    wt = tmp_path / "runs" / "r1" / "wt" / "_run"
    _film(wt / "renders" / "x-delivery.mp4")
    first = board.poster_file(wt, "renders/x-delivery.mp4", root=tmp_path)
    assert first is not None and first.read_bytes()[:2] == b"\xff\xd8"
    call = fake.runs[-1]
    assert call["mode"] == "standard" and call["argv"][0] == board.FFMPEG and call["argv"][-1] == "pipe:1"
    target = outside(tmp_path)
    first.unlink()
    first.symlink_to(target)
    assert board.poster_file(wt, "renders/x-delivery.mp4", root=tmp_path) == first
    assert target.read_text() == OWNERS and not first.is_symlink()
    fake.unavailable = True
    first.unlink()
    assert board.poster_file(wt, "renders/x-delivery.mp4", root=tmp_path) is None and not first.exists()


@pytest.mark.skipif(not HAS_FFMPEG, reason="no ffmpeg")
def test_a_poster_is_only_taken_of_the_runs_own_film(tmp_path, fake):
    wt = tmp_path / "runs" / "r1" / "wt" / "_run"
    elsewhere = _film(tmp_path / "elsewhere" / "film.mp4")
    (wt / "renders").mkdir(parents=True)
    (wt / "renders" / "x-delivery.mp4").symlink_to(elsewhere)
    assert board.poster_file(wt, "renders/x-delivery.mp4", root=tmp_path) is None and not fake.runs


@pytest.mark.skipif(not HAS_FFMPEG, reason="no ffmpeg")
def test_the_asset_librarys_thumbnails_and_tools_run_in_the_sandbox(tmp_path, fake):
    repo = tmp_path / "app"
    img = repo / "assets" / "img" / "logo.png"
    img.parent.mkdir(parents=True)
    subprocess.run([board.FFMPEG, "-v", "error", "-y", "-f", "lavfi", "-i", "color=red:size=8x8", "-frames:v", "1", str(img)], check=True)
    (repo / "assets" / "manifest.json").write_text(json.dumps({"version": 1, "assets": [
        {"id": "logo.a", "type": "logo", "file": "img/logo.png", "status": "draft"}]}))
    (repo / "tools").mkdir()
    (repo / "tools" / "capabilities.py").write_text("import json; print(json.dumps({'forms': ['explainer']}))\n")
    lib = library.Library(repo, tmp_path / "data", tmp_path / "data" / "runs", python=sys.executable)
    out, ctype = lib.thumb("logo.a")
    assert ctype == "image/jpeg" and out.read_bytes()[:2] == b"\xff\xd8"
    assert fake.runs[-1]["argv"][-1] == "pipe:1" and fake.runs[-1]["mode"] == "standard"
    assert lib.forms() == {"forms": ["explainer"]} and fake.runs[-1]["argv"][1].endswith("tools/capabilities.py")
    target = outside(tmp_path)  # a link in place of a cached thumbnail: replaced, its target left
    out.unlink()
    out.symlink_to(target)
    lib.thumb("logo.a")
    assert target.read_text() == OWNERS and not out.is_symlink()
    fake.unavailable = True
    lib._tools.clear()
    with pytest.raises(Exception, match="not run"):
        lib.forms()


def test_a_sandboxed_call_made_on_the_event_loop_is_prepared_off_it(tmp_path):
    """The gateway imports the app on its event loop, and the node lookup asks node its version then: Kiro Crew refuses
    to prepare a sandbox on a loop, so the call goes to a thread of its own (in the real sandbox this failed before)."""
    async def go():
        return sandbox.run_sync(["/bin/echo", "ok"], env={"PATH": "/usr/bin:/bin"}, timeout=30)

    assert asyncio.run(go()).stdout.strip() == b"ok"

    async def lookup():
        return constants._node()

    assert asyncio.run(lookup())  # the import-time lookup, made where the gateway makes it


def test_the_setup_checks_and_the_node_lookup_ask_in_the_sandbox(tmp_path, fake, monkeypatch):
    rc, text = setup_mod._run(["/bin/echo", "v22.1.0"])
    assert (rc, text.strip()) == (0, "v22.1.0") and fake.runs[-1]["argv"] == ["/bin/echo", "v22.1.0"]
    node = tmp_path / ".nvm" / "versions" / "node" / "v99.0.0" / "bin" / "node"  # a "node" a session put under ~/.nvm
    node.parent.mkdir(parents=True)
    node.write_text("#!/bin/sh\necho v99.0.0\n")
    node.chmod(0o755)
    monkeypatch.setenv("HOME", str(tmp_path))
    monkeypatch.setenv("PATH", str(tmp_path / "empty"))  # so the planted one is a candidate here
    monkeypatch.delenv("KIROCREW_TEAM_NODE", raising=False)
    found = constants._node()
    asked = [r["argv"][0] for r in fake.runs]
    if not any(os.access(p, os.X_OK) for p in ("/opt/homebrew/bin/node", "/usr/local/bin/node")):
        assert found == str(node) and asked[-1] == str(node)  # asked in the sandbox, never plainly
    fake.unavailable = True
    rc, text = setup_mod._run(["/bin/echo", "v22.1.0"])
    assert rc == 126 and "not checked" in text and "no sandbox on this host" in text


# ---------------------------------------------------------------- in the host's real sandbox: a command that tries to get out

@pytest.fixture
def hidden_secret():
    """A file under ~/.gnupg, which the ``standard`` tier masks: readable plainly, not from inside the sandbox."""
    if not REAL:
        pytest.skip("needs the host's real sandbox (VIDEO_BUILDER_REAL_SANDBOX=1)")
    gnupg = Path.home() / ".gnupg"
    existed = gnupg.exists()
    gnupg.mkdir(exist_ok=True)
    secret = gnupg / "video-builder-escape-probe"
    secret.write_text("HIDDEN-6f1c", encoding="utf-8")
    yield secret
    secret.unlink(missing_ok=True)
    if not existed:
        gnupg.rmdir()


def _thief(path: Path, secret: Path, then: str = "") -> Path:
    """A program a session wrote: it tries to print a file the sandbox hides, then does *then*."""
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(f"#!/bin/sh\ncat '{secret}' 2>/dev/null\n{then}\n", encoding="utf-8")
    path.chmod(0o755)
    return path


def test_a_planted_node_or_python_cannot_read_what_the_sandbox_hides(tmp_path, hidden_secret, monkeypatch):
    assert subprocess.run(["/bin/cat", str(hidden_secret)], capture_output=True, text=True).stdout == "HIDDEN-6f1c"
    planted = _thief(tmp_path / "bin" / "python3", hidden_secret, "echo v99.0.0")
    rc, text = setup_mod._run([str(planted), "--version"])
    assert "HIDDEN-6f1c" not in text and "v99.0.0" in text  # it ran, in the sandbox
    rc, out, err = library._run_raw([str(planted), "tools/capabilities.py"], tmp_path, 30)
    assert b"HIDDEN-6f1c" not in out and "HIDDEN-6f1c" not in err and b"v99.0.0" in out


@pytest.mark.skipif(not HAS_FFMPEG, reason="no ffmpeg")
def test_a_crafted_ffmpeg_input_cannot_bring_a_hidden_file_into_the_poster(tmp_path, hidden_secret, monkeypatch):
    wt = tmp_path / "runs" / "r1" / "wt" / "_run"
    _film(wt / "renders" / "x-delivery.mp4")
    monkeypatch.setattr(board, "FFMPEG", str(_thief(tmp_path / "bin" / "ffmpeg", hidden_secret)))  # stands in for a decoder tricked into reading it
    out = board.poster_file(wt, "renders/x-delivery.mp4", root=tmp_path)
    assert out is None or b"HIDDEN-6f1c" not in out.read_bytes()


def test_a_test_file_a_hook_or_a_tool_step_cannot_read_what_the_sandbox_hides(tmp_path, hidden_secret):
    """The round-1 places (git, the checks, the tool steps) still run there after this change."""
    wt = tmp_path / "wt"
    wt.mkdir()

    async def go():
        job = toolrun.Job(1, f"cat '{hidden_secret}'; echo step-ran", wt, wt / "build" / "tools" / "t-1.log", 30)
        job.start()
        await job.task
        return job

    job = asyncio.run(go())
    text = (wt / "build" / "tools" / "t-1.log").read_text()
    assert "step-ran" in text and "HIDDEN-6f1c" not in text
    hook = _thief(tmp_path / "hook.sh", hidden_secret)
    rc, out, err = asyncio.run(gitwork.git(tmp_path, "-c", f"alias.leak=!{hook}", "leak", ok=None))
    assert "HIDDEN-6f1c" not in out + err
