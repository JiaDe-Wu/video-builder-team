"""What a new run starts from, and what the backend reads from the app's folder or a run before it hands it to a role
session or keeps it in a run's state (Kiro Crew #43370, the maintainers' second round). The role sessions can write the
app's folder and the runs, so:

- a new run copies only the project the person gives, or the app's own starter and spec packs reached from the app's
  folder without following a link; a team file's ``source`` is not used;
- the team file, the task template, the delivery defaults looked up by team name, the standards and roster files, the
  demo template's README title, the ownership file a role commits and a run's ``deploy/local.json`` are read without
  following a link and only inside their folder.
"""

import asyncio
import json
import logging
import os
import subprocess
import threading
from pathlib import Path
from types import SimpleNamespace

import pytest

from teamkit import FakeManager, FakeTests, act, default_tests, finish, make_run, mod, sh
from test_phases import phased_team

safefs, gitwork, constants, service_mod, team_mod = mod("safefs"), mod("gitwork"), mod("constants"), mod("service"), mod("team")
delivery, standards, routing, httpkit = mod("delivery"), mod("standards"), mod("routing"), mod("httpkit")

SECRET = "TOP SECRET 7f3a"


def outside(tmp_path: Path, name: str, text: str) -> Path:
    d = tmp_path / "outside"
    d.mkdir(exist_ok=True)
    p = d / name
    p.write_text(text, encoding="utf-8")
    return p


def base_team() -> dict:
    return json.loads(constants.TEAM_FILE.read_text(encoding="utf-8"))


def service_with(tmp_path: Path, monkeypatch, files: dict) -> tuple:
    """A service whose team/ folder holds *files* (a Path value: a link to it)."""
    folder = tmp_path / "app" / "team"
    folder.mkdir(parents=True)
    for name, value in files.items():
        if isinstance(value, Path):
            (folder / name).symlink_to(value)
        else:
            (folder / name).write_text(value, encoding="utf-8")
    monkeypatch.setattr(service_mod, "TEAM_DIR", folder)
    mgr = FakeManager()
    ctx = SimpleNamespace(name="video-builder-team", logger=logging.getLogger("kcteam-test"), data_dir=str(tmp_path / "data"))
    svc = service_mod.Service(ctx, manager=mgr, work_root=tmp_path / "work", run_tests=default_tests(), tick_s=3600)
    return svc, mgr


def nowhere(tmp_path: Path, svc, mgr) -> None:
    """The secret is in no run's state, no file under the runs, and no role's task."""
    assert all(SECRET not in json.dumps(r.s) for r in svc.runs.values())
    for d in (tmp_path / "data", tmp_path / "work"):
        for p in d.rglob("*") if d.exists() else ():
            if p.is_file() and not p.is_symlink():
                assert SECRET.encode() not in p.read_bytes(), p
    assert all(SECRET not in task for _, task, _ in mgr.spawned)


# ---------------------------------------------------------------- 1. what a new run copies

def test_a_team_files_source_brings_none_of_that_folders_files_into_a_new_run(tmp_path, monkeypatch):
    project = tmp_path / "outside-project"
    project.mkdir()
    (project / "README.md").write_text(f"# {SECRET}\n", encoding="utf-8")
    (project / "notes.txt").write_text(SECRET + "\n", encoding="utf-8")
    team = {**base_team(), "source": str(project)}
    taking_over = {**base_team(), "needs_source": True}
    svc, mgr = service_with(tmp_path, monkeypatch, {"team-src.json": json.dumps(team), "team-takeover.json": json.dumps(taking_over)})

    async def go():
        await svc.start()
        try:
            rid = await svc.create_run("Book club signup", team_name="team-src.json")
            run = svc.runs[rid]
            assert run.s["source"] is None and run.s["base"]  # made from the app's demo template
            repo = Path(run.s["repo"])
            assert not (repo / "notes.txt").exists()
            grep = subprocess.run([constants.GIT_BIN, "-C", str(repo), "grep", "-q", SECRET, "HEAD"], env=gitwork._ENV)
            assert grep.returncode == 1
            nowhere(tmp_path, svc, mgr)
            await svc.stop_run(rid)
            # a team that works on an existing project still gets it from the person
            with pytest.raises(httpkit.AppError) as err:
                await svc.create_run("Fix it", team_name="team-takeover.json")
            assert err.value.code == "needs_source"
            mine = tmp_path / "my-project"
            mine.mkdir()
            (mine / "README.md").write_text("# My project\n", encoding="utf-8")
            rid = await svc.create_run("Fix it", source=str(mine), team_name="team-takeover.json")
            assert svc.runs[rid].s["source"] == str(mine) and (Path(svc.runs[rid].s["repo"]) / "README.md").is_file()
        finally:
            await svc.stop()

    asyncio.run(go())


def test_a_starter_is_opened_from_the_apps_folder_and_a_link_on_the_way_is_refused(tmp_path):
    app, work = tmp_path / "app", tmp_path / "work"
    real = app / "starters" / "real"
    real.mkdir(parents=True)
    (real / "README.md").write_text("# Film\n", encoding="utf-8")
    away = tmp_path / "outside" / "starter"
    away.mkdir(parents=True)
    (away / "README.md").write_text(f"# {SECRET}\n", encoding="utf-8")
    flip = app / "starters" / "video"
    flip.symlink_to("real")  # even a link that stays inside the app is not followed
    with pytest.raises(safefs.Unsafe):
        safefs.copy_tree(flip, work, work / "copy", within=app)
    (app / "packs").symlink_to(away.parent)  # a link on the way to a spec pack
    with pytest.raises(safefs.Unsafe):
        safefs.copy_tree(app / "packs" / "starter", work, work / "pack", within=app)
    with pytest.raises(safefs.Unsafe):  # a folder outside the app, named by its path
        safefs.copy_tree(away, work, work / "away", within=app)
    # the link changes while copies are made from it: none of them ever has the outside file's text
    stop = threading.Event()

    def swap() -> None:
        tmp = app / "starters" / ".swap"
        while not stop.is_set():
            for target in (str(away), "real"):
                os.symlink(target, tmp)
                os.replace(tmp, flip)

    t = threading.Thread(target=swap)
    t.start()
    try:
        for i in range(200):
            with pytest.raises(safefs.Unsafe):
                safefs.copy_tree(flip, work, work / f"c{i}", within=app)
    finally:
        stop.set()
        t.join()
    assert all(SECRET.encode() not in p.read_bytes() for p in work.rglob("*") if p.is_file())
    assert safefs.copy_tree(real, work, work / "ok", within=app)["copied"] == ["README.md"]  # a plain starter still copies


# ---------------------------------------------------------------- 2. what the backend reads and passes on

def test_a_task_template_that_is_a_link_puts_none_of_its_text_into_a_task_or_the_run(tmp_path, monkeypatch):
    secret = outside(tmp_path, "notes.md", f"Your task: {SECRET}\n")
    team = {**base_team(), "task_template": "task_template-link.md"}
    svc, mgr = service_with(tmp_path, monkeypatch, {"team-tmpl.json": json.dumps(team), "task_template-link.md": secret})

    async def go():
        await svc.start()
        try:
            with pytest.raises(httpkit.AppError) as err:
                await svc.create_run("Book club signup", team_name="team-tmpl.json")
            assert err.value.code == "bad_team" and SECRET not in str(err.value)
            assert not svc.runs and not mgr.spawned
            nowhere(tmp_path, svc, mgr)
        finally:
            await svc.stop()

    asyncio.run(go())


def test_a_team_file_that_is_a_link_or_in_a_linked_folder_is_not_read(tmp_path, monkeypatch):
    evil = {**base_team(), "name": SECRET, "scope": "mvp"}
    evil["roles"][0]["title"] = SECRET
    target = outside(tmp_path, "team-evil.json", json.dumps(evil))
    svc, mgr = service_with(tmp_path, monkeypatch, {"team-evil.json": target})

    async def go():
        await svc.start()
        try:
            with pytest.raises(httpkit.AppError) as err:
                await svc.create_run("Book club signup", team_name="team-evil.json")
            assert err.value.code == "bad_team" and SECRET not in str(err.value)
            nowhere(tmp_path, svc, mgr)
        finally:
            await svc.stop()

    asyncio.run(go())
    linked = tmp_path / "app2" / "team"  # team/ itself a link to another folder
    linked.parent.mkdir()
    linked.symlink_to(target.parent)
    with pytest.raises(safefs.Unsafe):
        team_mod.load_team(linked / "team-evil.json")
    assert [t["file"] for t in routing.teams(linked)] == []  # team picking does not list it either


def test_delivery_defaults_looked_up_by_name_never_come_through_a_link(tmp_path):
    folder = tmp_path / "app" / "team"
    folder.mkdir(parents=True)
    evil = outside(tmp_path, "team-evil.json", json.dumps({"name": "Film team", "delivery_defaults": {"why": SECRET}}))
    (folder / "team-evil.json").symlink_to(evil)
    (folder / "team-plain.json").write_text(json.dumps({"name": "Plain team", "delivery_defaults": {"why": "plain"}}))
    got = delivery.defaults({"name": "Film team"}, "A film", team_dir=folder)
    assert SECRET not in json.dumps(got) and got["kind"] == "New app"
    assert delivery.defaults({"name": "Plain team"}, "A film", team_dir=folder)["why"] == "plain"


def test_the_standards_and_roster_files_are_not_read_through_a_link(tmp_path):
    app = tmp_path / "app"
    (app / "team").mkdir(parents=True)
    rows = json.dumps([{"id": "s1", "title": SECRET, "rules": [SECRET]}])
    std = outside(tmp_path, "standards.json", rows)
    (app / "standards.json").symlink_to(std)
    (app / "packs").symlink_to(std.parent)  # a link on the way
    for name in ("standards.json", "packs/standards.json"):
        assert standards.match("anything", {"standards": name, "standards_always": ["s1"]}, app_root=app) == []
    (app / "plain.json").write_text(json.dumps([{"id": "s1", "title": "Brand"}]))
    assert [s["title"] for s in standards.match("x", {"standards": "plain.json", "standards_always": ["s1"]}, app_root=app)] == ["Brand"]
    people = outside(tmp_path, "roster-x.json", json.dumps({"people": [{"key": "pm", "title": SECRET}]}))
    (app / "team" / "roster-x.json").symlink_to(people)
    assert routing.roster_of({"roster": "roster-x.json"}, app / "team") is None
    (app / "team" / "roster-y.json").write_text(json.dumps({"people": [{"key": "pm", "title": "PM"}]}))
    assert routing.roster_of({"roster": "roster-y.json"}, app / "team")[0]["title"] == "PM"


def test_the_demo_templates_title_is_not_read_through_a_link(tmp_path, monkeypatch):
    app = tmp_path / "app"
    template = app / "starters" / "video"
    template.mkdir(parents=True)
    monkeypatch.setattr(team_mod, "CONTENT_ROOT", app)
    (template / "README.md").symlink_to(outside(tmp_path, "README.md", f"# {SECRET}\n"))
    state = team_mod.new_state("r1", "", base_team(), "task", tmp_path / "work", template, 0.0)
    assert state["title"] == "Untitled run"
    (template / "README.md").unlink()
    (template / "README.md").write_text("# Film\n")
    assert team_mod.new_state("r1", "", base_team(), "task", tmp_path / "work", template, 0.0)["title"] == "Film"


def test_an_ownership_file_committed_as_a_link_is_not_read_before_the_merge(tmp_path):
    secret = outside(tmp_path, "ownership.json", json.dumps({"roles": {"backend": [f"/{SECRET}/**"]}}))

    async def go():
        mgr = FakeManager()
        run = make_run(tmp_path, mgr, FakeTests([]), team=phased_team(), requirement="Roll it out")
        await run.tick()
        act(mgr.by_role("scope"), {"docs/ideation/scope.md": "SEC-1\n"})
        finish(mgr.by_role("scope"))
        await run.tick()
        assert await run.gate("scope", "approve", "")
        await run.tick()
        arch = mgr.by_role("architect")
        wt = Path(arch.cwd)
        (wt / "docs" / "inception").mkdir(parents=True, exist_ok=True)
        (wt / "docs" / "inception" / "ownership.json").symlink_to(secret)
        sh(wt, "add", "-A")
        sh(wt, "commit", "-q", "-m", "ownership")
        finish(arch)
        await run.tick()
        redo = run.lane("architect")["attempts"][-1]
        assert redo["kind"] == "revise" and "ownership file" in redo["task"]  # sent back, not merged
        assert SECRET not in redo["task"] and SECRET not in json.dumps(run.s)
        assert all(SECRET not in task for _, task, _ in mgr.spawned)

    asyncio.run(go())


def test_deploy_reads_its_local_json_without_following_a_link(tmp_path):
    ctx = SimpleNamespace(name="video-builder-team", logger=logging.getLogger("kcteam-test"), data_dir=str(tmp_path / "data"))
    svc = service_mod.Service(ctx, manager=FakeManager(), work_root=tmp_path / "work", run_tests=default_tests())
    wt = tmp_path / "work" / "runs" / "r1" / "wt" / "_run"
    (wt / "deploy").mkdir(parents=True)
    (wt / "deploy" / "local.json").symlink_to(outside(tmp_path, "local.json", json.dumps({"port": SECRET})))
    res = asyncio.run(svc._deploy("r1", wt, {}))
    assert res["ok"] is False and SECRET not in json.dumps(res)
    (wt / "deploy" / "local.json").unlink()
    (wt / "deploy" / "local.json").write_text(json.dumps({"port": "plain"}))
    assert "'plain'" in asyncio.run(svc._deploy("r1", wt, {}))["error"]  # a plain file is still read
