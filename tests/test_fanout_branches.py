"""Fan-out (a template role becomes one role per item of a list an upstream role wrote) and branch runs (several directions
picked at a gate: one branch run per pick, side by side, each signed off on its own); the app runs one tool command at
a time across its runs."""

import asyncio
import json
import logging
import time
from pathlib import Path
from types import SimpleNamespace

import pytest

from http_fakes import AppRoute, FakeWeb, call, owner_check
from teamkit import FakeManager, FakeTests, act, constants, finish, make_deps, make_run, mod, read, reload, sh, ts_types

team_mod, board, service, handlers, toolrun, httpkit = (mod("team"), mod("board"), mod("service"), mod("handlers"),
                                                        mod("toolrun"), mod("httpkit"))
AppError = httpkit.AppError


def role(key, title, deps, writable, **kw):
    return {"key": key, "title": title, "depends_on": deps, "writable": writable, "outputs": [], "brief": f"{title}'s job", **kw}


def team(roles, **extra):
    return team_mod.check_team({"version": 1, "test_command": ["node", "--test", "tests/"], "roles": roles,
                                "defaults": {"max_fix_rounds": 1}, **extra})


ANGLES = {"angles": [{"id": "misdirect", "name": "Misdirection and twist", "prompt": "Let the audience guess wrong first"},
                     {"id": "analogy", "name": "Analogy and fable", "prompt": "Tell it through a story"}]}


def route_team(*, after=None, **fan):
    spec = {"from": "docs/angles.json", "list": "angles", "key": "route-{item.id}", "min": 2, "max": 3, **fan}
    return team([role("prep", "Prep", [], ["docs/angles.json", "docs/prep.md"]),
                 role("route", "Route ({item.name})", ["prep"], ["docs/routes/{item.id}.md"], outputs=["docs/routes/{item.id}.md"],
                      brief="The angle of this lane: {item.prompt}", stage="1.2 {item.name}", member="vdlc-director", fan_out=spec),
                 role("proposal", "Creative proposal", ["route"], ["docs/proposal.md"]), *(after or [])])


async def to_expansion(run, mgr, angles=ANGLES):
    await run.tick()
    prep = mgr.by_role("prep")
    act(prep, {"docs/angles.json": angles if isinstance(angles, str) else json.dumps(angles, ensure_ascii=False)})
    finish(prep)
    await run.tick()


def kinds(run, kind):
    return [e for e in run.events if e["kind"] == kind]


def roles_of(mgr):
    return sorted(mgr.role_of(a) for a in mgr.live())


# --- fan-out ---------------------------------------------------------------------------------------------------- #

def test_a_template_becomes_one_role_per_item_and_its_dependants_wait_for_all_of_them(tmp_path):
    async def go():
        mgr = FakeManager()
        run = make_run(tmp_path, mgr, FakeTests([]), team=route_team())
        await to_expansion(run, mgr)
        assert run.order == ["prep", "route", "route-misdirect", "route-analogy", "proposal"]
        lane = run.lane("route")
        assert lane["status"] == "expanded" and lane["instances"] == ["route-misdirect", "route-analogy"]
        one = run.roles["route-misdirect"]
        assert (one["title"], one["template"], one["writable"], one["outputs"], one["stage"], one["member"]) == (
            "Route (Misdirection and twist)", "route", ["docs/routes/misdirect.md"], ["docs/routes/misdirect.md"], "1.2 Misdirection and twist", "vdlc-director")
        assert one["brief"] == "The angle of this lane: Let the audience guess wrong first" and "fan_out" not in one
        assert run.roles["route"]["writable"] == ["docs/routes/{item.id}.md"]  # the template itself stays as it was
        assert run.title("route") == "Route" and run.s["team"]["roles"][2]["key"] == "route-misdirect"  # kept in the state
        assert kinds(run, "fanout")[-1]["text"] == "The orchestrator splits Route into 2 lanes by docs/angles.json: Route (Misdirection and twist), Route (Analogy and fable)"
        assert roles_of(mgr) == ["route-analogy", "route-misdirect"]  # both started in the tick that split it
        assert "The angle of this lane: Let the audience guess wrong first" in mgr.by_role("route-misdirect").task

        a = mgr.by_role("route-misdirect")
        act(a, {"docs/routes/misdirect.md": "twist\n"})
        finish(a)
        await run.tick()
        assert run.lane("route-misdirect")["status"] == "merged" and run.lane("proposal")["status"] == "waiting"
        assert not run._settled("route")
        b = mgr.by_role("route-analogy")
        act(b, {"docs/routes/analogy.md": "fable\n"})
        finish(b)
        await run.tick()
        assert run._settled("route") and roles_of(mgr) == ["proposal"]
        task = mgr.by_role("proposal").task
        assert "`docs/routes/misdirect.md`, `docs/routes/analogy.md`" in task and "{item" not in task
        assert {(e["from"], e["to"]) for e in kinds(run, "handoff") if e["to"] == "proposal"} == {
            ("route-misdirect", "proposal"), ("route-analogy", "proposal")}

        out = board.build({run.rid: run}, None, mgr=mgr, scrub=lambda s: s, now=time.time())
        lanes = {ln["key"]: ln for ln in out["run"]["roles"]}
        assert lanes["route"]["status"] == "expanded" and lanes["route"]["title"] == "Route" and lanes["route"]["template"] is None
        assert lanes["route"]["instances"] == ["route-misdirect", "route-analogy"]
        assert lanes["route-analogy"]["template"] == "route" and lanes["route-analogy"]["instances"] == []
        assert ["route-analogy", "proposal"] in out["run"]["edges"] and ["prep", "route-analogy"] in out["run"]["edges"]
        assert ["route", "proposal"] in out["run"]["edges"]
        assert out["runs"][0]["roles_total"] == 4  # an expanded template counts as its instances
        types, unions = ts_types()
        assert {ln["status"] for ln in out["run"]["roles"]} <= unions["LaneStatus"]
        assert {e["kind"] for e in out["run"]["events"]} <= unions["TeamEventKind"]
        assert all(set(ln) == types["Lane"] for ln in out["run"]["roles"])

    asyncio.run(go())


SHOTS = [{"id": "s1", "owner": "motion-a"}, {"id": "s2", "owner": "motion-b"}, {"id": "s3", "owner": "motion-a"}, {"id": "s4"}]


def shots_team(cmd="test -f compositions/motion-b/fixed.txt || { echo 'motion-b shot 2 has no keyframe'; exit 3; }; "
                   "mkdir -p docs/sheets && echo ok > docs/sheets/animatic.md"):
    return team([role("check", "Pre-production check", [], ["spec/shots.json"]),
                 role("rough", "Rough {item}", ["check"], ["compositions/{item}/**", "docs/rough-{item}.md"], member="vdlc-motion-designer",
                      fan_out={"from": "spec/shots.json", "unique": "owner", "key": "{item}", "max": 6, "owns_tests": "checks/{item}/**"}),
                 role("animatic", "Animatic", ["rough"], ["docs/sheets/**"],
                      tool={"run": cmd, "label": "Render animatic", "bounce_to": ["rough"]}),
                 role("edit", "Editor", ["animatic"], ["docs/edit.md"])],
                test_owners=[{"glob": "checks/edit/**", "role": "edit"}])


async def until(run, cond, limit=15.0, what=""):
    end = time.monotonic() + limit
    while time.monotonic() < end:
        await run.tick()
        if cond():
            return
        await asyncio.sleep(0.05)
    raise AssertionError(f"timed out waiting for {what}: {[(k, run.lane(k)['status']) for k in run.order]}")


def test_unique_values_make_the_instances_they_own_their_checks_and_a_tool_bounces_to_all_of_them(tmp_path):
    async def go():
        mgr = FakeManager()
        run = make_run(tmp_path, mgr, FakeTests([]), team=shots_team())
        await run.tick()
        act(mgr.by_role("check"), {"spec/shots.json": json.dumps(SHOTS)})
        finish(mgr.by_role("check"))
        await run.tick()
        assert run.order == ["check", "rough", "motion-a", "motion-b", "animatic", "edit"]  # first appearance; s4 has none
        assert run.roles["motion-b"]["title"] == "Rough motion-b" and run.roles["motion-b"]["writable"][0] == "compositions/motion-b/**"
        assert run.team["test_owners"][:2] == [{"glob": "checks/motion-a/**", "role": "motion-a"},
                                               {"glob": "checks/motion-b/**", "role": "motion-b"}]
        assert run.impl == ["motion-a", "motion-b", "edit"]
        for k in ("motion-a", "motion-b"):
            a = mgr.by_role(k)
            act(a, {f"compositions/{k}/shot.html": "<div></div>\n"})
            finish(a)
        assert run.expand_keys(["rough", "edit"]) == ["motion-a", "motion-b", "edit"]
        await until(run, lambda: run.lane("motion-a")["status"] == "fixing" and run.lane("motion-b")["status"] == "fixing",
                    what="the tool's bounce")
        assert run.lane("animatic")["status"] == "waiting"
        bounced = {e["to"] for e in kinds(run, "bounce") if e["from"] == "animatic"}
        assert bounced == {"motion-a", "motion-b"}  # bounce_to names the template: every instance gets the log
        assert "motion-b shot 2 has no keyframe" in mgr.by_role("motion-b").task

    asyncio.run(go())


def test_review_targets_find_an_instance_by_its_title_and_every_instance_by_the_template():
    roles = [{"key": "check", "title": "Pre-production check", "writable": ["a"]},
             {"key": "rough", "title": "Rough {item}", "writable": ["x/{item}/**"], "fan_out": {"key": "{item}"}},
             {"key": "motion-a", "title": "Rough motion-a", "writable": ["x/motion-a/**"], "template": "rough"},
             {"key": "motion-b", "title": "Rough motion-b", "writable": ["x/motion-b/**"], "template": "rough"},
             {"key": "edit", "title": "Editor", "writable": ["e"]}]
    rt = team_mod.review_targets
    assert rt("Send back: Rough motion-a", roles) == ["motion-a"]
    assert rt("Send back: Rough", roles) == ["motion-a", "motion-b"]
    assert rt("Send back: rough, Editor", roles) == ["motion-a", "motion-b", "edit"]
    assert rt("- Shot 3 pacing drags (Owner: Rough motion-b)", roles) == ["motion-b"]
    assert rt("Send back: motion-b", roles) == ["motion-b"]
    assert rt("Send back: Pre-production check", roles) == ["check"]


def test_too_few_too_many_a_missing_file_or_a_bad_key_fail_the_template_and_retry_reads_the_file_again(tmp_path):
    async def go():
        cases = [
            (ANGLES | {"angles": ANGLES["angles"][:1]}, "docs/angles.json has only 1 items; at least 2 are needed"),
            ({"angles": ANGLES["angles"] * 2}, "docs/angles.json has 4 items; at most 3 are allowed: ask upstream to merge them into groups"),
            ({"angles": [{"id": "Bad Id", "name": "x", "prompt": "y"}, {"id": "ok", "name": "x", "prompt": "y"}]}, "keys are not valid"),
            ({"angles": [{"id": "a", "name": "x"}, {"id": "b", "name": "y", "prompt": "z"}]}, "item 1: an item in the list has no prompt"),
            ("not JSON", "docs/angles.json is not valid JSON"),
            ({"routes": []}, "docs/angles.json has no array angles"),
        ]
        for i, (angles, says) in enumerate(cases):
            mgr = FakeManager()
            run = make_run(tmp_path / str(i), mgr, FakeTests([]), team=route_team(), rid=f"r1102fan{i}")
            await to_expansion(run, mgr, angles)
            lane = run.lane("route")
            assert lane["status"] == "failed" and says in lane["summary"], (says, lane["summary"])
            assert run.order == ["prep", "route", "proposal"] and kinds(run, "failed")[-1]["text"].startswith("Route cannot be split into lanes:")
            assert run.s["status"] == "failed"  # nothing after it can start: the run says so

        mgr = FakeManager()  # no file at all; once it is there, retry reads it again
        run = make_run(tmp_path / "missing", mgr, FakeTests([]), team=route_team(), rid="r1102miss")
        await run.tick()
        act(mgr.by_role("prep"), {"docs/prep.md": "forgot to write the angles\n"})
        finish(mgr.by_role("prep"))
        await run.tick()
        assert "docs/angles.json does not exist" in run.lane("route")["summary"] and run.ended
        wt = run.s["run_wt"]
        Path(wt, "docs/angles.json").write_text(json.dumps(ANGLES, ensure_ascii=False), encoding="utf-8")
        sh(wt, "add", "docs/angles.json")
        sh(wt, "commit", "-q", "-m", "added the angles")
        assert await run.retry() == ["route"]
        assert run.lane("route")["status"] == "expanded" and not run.ended and run.lane("route")["summary"] == "split into 2 lanes by docs/angles.json"
        await run.tick()
        assert roles_of(mgr) == ["route-analogy", "route-misdirect"]

    asyncio.run(go())


def test_a_restart_rebuilds_the_instances_from_the_runs_state(tmp_path):
    async def go():
        mgr, tests = FakeManager(), FakeTests([])
        run = make_run(tmp_path, mgr, tests, team=route_team())
        await to_expansion(run, mgr)
        again = reload(tmp_path, mgr, tests)
        assert again.order == run.order and again.roles["route-analogy"]["template"] == "route"
        assert again.lane("route")["instances"] == ["route-misdirect", "route-analogy"]
        for k in ("route-misdirect", "route-analogy"):
            a = mgr.by_role(k)
            act(a, {f"docs/routes/{k[6:]}.md": "good\n"})
            finish(a)
        await again.tick()
        assert again.lane("route-analogy")["status"] == "merged" and roles_of(mgr) == ["proposal"]
        lanes = {ln["key"]: ln for ln in board.build({again.rid: again}, None, mgr=mgr, scrub=lambda s: s, now=time.time())["run"]["roles"]}
        assert lanes["route"]["instances"] == ["route-misdirect", "route-analogy"] and lanes["route-misdirect"]["template"] == "route"

    asyncio.run(go())


def test_a_plan_skip_of_a_template_skips_it_and_what_it_would_have_become(tmp_path):
    async def go():
        mgr = FakeManager()
        raw = route_team()["roles"]
        raw[0].update(gate="human", gate_label="Kickoff", plan="docs/plan.json", writable=["docs/**"])
        raw[1]["optional"] = True
        run = make_run(tmp_path, mgr, FakeTests([]), team=team(raw))
        await run.tick()
        act(mgr.by_role("prep"), {"docs/angles.json": json.dumps(ANGLES), "docs/plan.json": json.dumps(
            {"skip": {"route": "One route is enough this time"}, "route": "Write one page per route"}, ensure_ascii=False)})
        finish(mgr.by_role("prep"))
        await run.tick()
        assert run.lane("prep")["gate"] == "pending" and run.s["plan_skip"] == {"route": "One route is enough this time"}
        assert await run.gate("prep", "approve")
        assert run.lane("route")["status"] == "skipped" and kinds(run, "skipped")[-1]["text"].startswith("Route: Not needed this time")
        await run.tick()
        assert roles_of(mgr) == ["proposal"] and run.order == ["prep", "route", "proposal"]  # it never expanded

    asyncio.run(go())


def test_an_instance_takes_its_templates_line_of_the_approved_plan(tmp_path):
    async def go():
        mgr = FakeManager()
        raw = route_team()["roles"]
        raw[0].update(gate="human", gate_label="Kickoff", plan="docs/plan.json", writable=["docs/**"])
        run = make_run(tmp_path, mgr, FakeTests([]), team=team(raw))
        await run.tick()
        act(mgr.by_role("prep"), {"docs/angles.json": json.dumps(ANGLES), "docs/plan.json": json.dumps({"route": "Write one page per route"})})
        finish(mgr.by_role("prep"))
        await run.tick()
        assert await run.gate("prep", "approve")
        await run.tick()
        assert run.assignment("route-analogy") == "Write one page per route" and "Write one page per route" in mgr.by_role("route-analogy").task

    asyncio.run(go())


def test_check_team_takes_a_fan_out_template_and_rejects_wrong_ones():
    t = route_team()
    assert t["roles"][1]["fan_out"] == {"from": "docs/angles.json", "list": "angles", "key": "route-{item.id}", "min": 2, "max": 3}
    assert shots_team()["roles"][1]["fan_out"]["min"] == 1  # the defaults: min 1, max 8
    assert team([role("a", "A", [], ["x"]), role("b", "B {item}", ["a"], ["y/{item}"],
                                                 fan_out={"from": "x.json", "unique": "k", "key": "b-{item}"})])["roles"][1]["fan_out"]["max"] == 8

    def bad(change, says):
        raw = route_team(after=[role("render", "Render", ["route"], ["r/**"], tool={"run": "true", "bounce_to": ["route"]})])
        raw = json.loads(json.dumps(raw))
        change(raw["roles"])
        with pytest.raises(ValueError, match=says):
            team_mod.check_team(raw)

    fan = lambda **kw: lambda rs: rs[1]["fan_out"].update(**kw)  # noqa: E731
    bad(fan(list=None, unique=None), "list")
    bad(fan(unique="owner"), "list")
    bad(fan(key="route"), "key")
    bad(fan(**{"from": "/etc/x.json"}), "from")
    bad(fan(**{"from": "../x.json"}), "from")
    bad(fan(min=4), "min and max")
    bad(fan(max="3"), "min and max")
    bad(fan(owns_tests="../checks"), "owns_tests")
    bad(fan(extra=1), "must be written as")
    bad(lambda rs: rs[1].update(icon="motion-{item.id}"), "may only be written in")
    bad(lambda rs: rs[1].update(title="Route {item.}"), "may only be written as")
    bad(lambda rs: rs[2].update(brief="{item.id}"), "which only a template role with fan_out may use")
    bad(lambda rs: rs[1].update(gate="human"), "cannot have fan_out")
    bad(lambda rs: rs[3].update(fan_out=rs[1]["fan_out"]), "cannot have fan_out")  # a tool
    bad(lambda rs: rs[1].update(writable=[]), "writable")
    bad(lambda rs: rs[3]["tool"].update(bounce_to=["proposal", "nobody"]), "bounce_to")


# --- one tool at a time -------------------------------------------------------------------------------------- #

def test_tool_slots_go_in_turn():
    slots = toolrun.Slots()
    assert slots.take("r1/a", "A") and not slots.take("r2/b") and not slots.take("r3/c")
    assert slots.busy_with() == "A" and slots.ahead("r3/c") == 1
    slots.give("r1/a")
    assert not slots.take("r3/c") and slots.take("r2/b")  # first come, first served
    slots.drop_run("r2")
    assert slots.take("r3/c") and not slots.waiting


def test_one_tool_command_at_a_time_across_runs_the_other_waits_queued(tmp_path):
    async def go():
        mgr = FakeManager()
        deps = make_deps(tmp_path, mgr, FakeTests([]))
        cmd = "sleep 0.6; mkdir -p docs/sheets && echo ok > docs/sheets/x.md"
        runs = []
        for rid in ("r1102aaaa", "r1102bbbb"):
            t = team([role("pm", "Producer", [], ["docs/pm.md"]), role("render", "Render", ["pm"], ["docs/sheets/**"],
                                                                   tool={"run": cmd, "label": "Render animatic"})])
            state = team_mod.new_state(rid, "", t, constants.TASK_TEMPLATE_FILE.read_text(encoding="utf-8"), tmp_path / "work",
                                       constants.TARGET_TEMPLATE, time.time())
            runs.append(team_mod.TeamRun(state, deps))
        for run in runs:
            await run.tick()
        for a in mgr.live():
            act(a, {"docs/pm.md": "good\n"})
            finish(a)
        for run in runs:
            await run.tick()
        first, second = runs
        assert first.lane("render")["status"] == "running" and second.lane("render")["status"] == "queued"
        assert second.lane("render")["attempts"][-1]["queued"] and "render" not in second._tools
        assert "only one tool runs at a time" in kinds(second, "warn")[-1]["text"] and len(deps.tool_slots.running) == 1
        lane = {ln["key"]: ln for ln in board.build({second.rid: second}, None, mgr=mgr, scrub=lambda s: s, now=time.time())["run"]["roles"]}
        assert lane["render"]["status"] == "queued" and lane["render"]["doing"].startswith("queued") and lane["render"]["active_s"] == 0
        assert second.s["status"] == "running"  # a queued tool keeps its run going
        end = time.monotonic() + 15
        while time.monotonic() < end and not all(r.lane("render")["status"] == "merged" for r in runs):
            for run in runs:
                await run.tick()
            await asyncio.sleep(0.05)
        a1, a2 = first.lane("render")["attempts"][-1], second.lane("render")["attempts"][-1]
        assert all(r.lane("render")["status"] == "merged" for r in runs) and a2["started"] >= a1["ended"]
        assert not deps.tool_slots.running and not deps.tool_slots.waiting

    asyncio.run(go())


# --- branch runs ------------------------------------------------------------------------------------------------ #

QUESTIONS = {"questions": [
    {"id": "1", "q": "Which direction?", "multi": True, "branch": True, "recommend": "A", "options": [
        {"key": "A", "text": "Referee's view", "label": "A Referee", "form": "talk"},
        {"key": "B", "text": "List", "form": "list"},
        {"key": "C", "text": "Object's view", "label": "C Object", "form": "object"}]},
    {"id": "2", "q": "Do you want narration?", "options": [{"key": "A", "text": "Yes"}, {"key": "B", "text": "No"}], "recommend": "A"},
    {"id": "3", "q": "A second branch question does not count", "multi": True, "branch": True, "options": [{"key": "A", "text": "x"}, {"key": "B", "text": "y"}]},
]}


def branch_team():
    return {"version": 1, "name": "Branch test", "test_command": ["node", "--test", "tests/"], "decisions_file": "docs/decisions.md",
            "roles": [role("idea", "Director", [], ["docs/idea.md", "docs/questions.json", "project.json"], gate="human",
                           gate_label="Kickoff", questions="docs/questions.json"),
                      role("make", "Make", ["idea"], ["out/**"], gate="human", gate_label="Final film")],
            "defaults": {"max_fix_rounds": 1}, "test_owners": []}


def make_service(tmp_path, monkeypatch, mgr):
    folder = tmp_path / "teams"
    folder.mkdir()
    (folder / "team-branch.json").write_text(json.dumps(branch_team(), ensure_ascii=False), encoding="utf-8")
    monkeypatch.setattr(service, "TEAM_DIR", folder)
    ctx = SimpleNamespace(name="video-builder-team", logger=logging.getLogger("kcteam-test"), data_dir=str(tmp_path / "data"))
    svc = service.Service(ctx, manager=mgr, work_root=tmp_path / "work", run_tests=FakeTests([]), tick_s=3600)
    return svc, handlers.build_routes(svc, AppRoute, web=FakeWeb, is_owner=owner_check)


async def to_g0(svc, mgr):
    rid = await svc.create_run("Thirty-second short", team_name="team-branch.json")
    idea = mgr.by_role("idea")
    act(idea, {"docs/idea.md": "three directions\n", "docs/questions.json": json.dumps(QUESTIONS, ensure_ascii=False),
               "project.json": json.dumps({"title": "Short"}, ensure_ascii=False)})
    finish(idea)
    await svc.runs[rid].tick()
    assert svc.runs[rid].lane("idea")["gate"] == "pending"
    return svc.runs[rid]


async def settle(svc, *runs):
    """Let the ticks the service started finish, then tick each run once more."""
    await asyncio.gather(*list(svc._ticks.values()), return_exceptions=True)
    for run in runs:
        await run.tick()


async def refused(coro, code):
    with pytest.raises(AppError) as err:
        await coro
    assert err.value.code == code, err.value
    return str(err.value)


def test_multi_answers_are_checked_and_one_pick_goes_on_in_the_same_run(tmp_path, monkeypatch):
    async def go():
        mgr = FakeManager()
        svc, _ = make_service(tmp_path, monkeypatch, mgr)
        await svc.start()
        try:
            run = await to_g0(svc, mgr)
            qs = run.s["questions"]["idea"]
            assert [(q["multi"], q["branch"]) for q in qs] == [(True, True), (False, False), (True, False)]  # one branch question
            assert qs[0]["options"][0] == {"key": "A", "text": "Referee's view", "label": "A Referee", "form": "talk"}
            assert "has no option Z" in await refused(svc.gate(run.rid, "idea", "approve", answers={"1": ["A", "Z"]}), "invalid_answers")
            assert "takes only one choice" in await refused(svc.gate(run.rid, "idea", "approve", answers={"2": ["A", "B"]}), "invalid_answers")
            assert "needs at least one choice" in await refused(svc.gate(run.rid, "idea", "approve", answers={"1": []}), "invalid_answers")
            assert run.lane("idea")["gate"] == "pending"
            out = await svc.gate(run.rid, "idea", "approve", answers={"1": ["B"], "3": {"choice": ["A", "B"]}})
            assert out["status"] != "branched" and "branches" not in out and list(svc.runs) == [run.rid]
            a1, _, a3 = run.s["answers"]["idea"]
            assert (a1["choice"], a1["choices"], a1["option"], a1["differs"]) == ("B", ["B"], "List", True)
            assert (a3["choice"], a3["choices"]) == ("A, B", ["A", "B"])  # several picks of a question that does not branch
            wt = run.s["run_wt"]
            assert json.loads(read(Path(wt), "project.json"))["form"] == "list"  # its option's form, committed
            assert sh(wt, "log", "-1", "--format=%s").strip() == "[run] Kickoff: form list"
            assert "Decision 3 \"A second branch question does not count\": A. x; B. y" in read(Path(wt), "docs/decisions.md")
            await run.tick()
            assert "B (List)" in mgr.by_role("make").task
            types, _ = ts_types()
            ln = next(x for x in svc.board(run.rid)["run"]["roles"] if x["key"] == "idea")
            assert set(ln["answers"][0]) == types["GateAnswer"] and set(ln["questions"][0]) == types["GateQuestion"]
            assert set(ln["questions"][0]["options"][0]) == types["GateOption"]
        finally:
            await svc.stop()

    asyncio.run(go())


def test_two_picks_split_the_run_into_branch_runs_that_go_on_side_by_side(tmp_path, monkeypatch):
    async def go():
        mgr = FakeManager()
        mgr.credits_of = lambda aid: 2.5
        svc, routes = make_service(tmp_path, monkeypatch, mgr)
        await svc.start()
        try:
            parent = await to_g0(svc, mgr)
            out = await svc.gate(parent.rid, "idea", "approve", "try both", answers={"1": ["C", "A"], "2": {"choice": "B", "text": ""}})
            assert out["status"] == "branched" and [b["option"] for b in out["branches"]] == ["A", "C"]
            assert parent.ended and parent.s["status"] == "branched" and parent.s["branches"] == out["branches"]
            ends = [e["text"] for e in kinds(parent, "run")]
            assert "At the \"Kickoff\" gate 2 directions were chosen, splitting the run into 2 branches: A Referee, C Object; each branch goes on by itself and is signed off by itself" in ends
            assert "Decision 1 \"Which direction?\": A. Referee's view; C. Object's view" in read(Path(parent.s["run_wt"]), "docs/decisions.md")
            a, c = (svc.runs[b["id"]] for b in parent.s["branches"])
            assert {k: a.s["parent"][k] for k in ("id", "label", "option")} == {"id": parent.rid, "label": "A Referee", "option": "A"}
            assert a.s["title"] == f"{parent.s['title']} · branch A Referee" and c.s["parent"]["label"] == "C Object"

            # its own repository, cloned at the gate: the parent's history, then its own decisions and form
            assert Path(a.s["repo"], ".git").is_dir() and a.s["repo"] != parent.s["repo"] and sh(a.s["repo"], "remote").strip() == ""
            log = sh(a.s["run_wt"], "log", "--format=%s").splitlines()
            assert log[:2] == ["[run] branch A Referee: form talk", "[run] decisions the person made at the gates"]
            assert sh(a.s["run_wt"], "rev-parse", "HEAD~2").strip() == parent.s["branching"]["head"]
            assert json.loads(read(Path(c.s["run_wt"]), "project.json"))["form"] == "object"
            assert "form" not in json.loads(read(Path(parent.s["run_wt"]), "project.json"))
            doc = read(Path(a.s["run_wt"]), "docs/decisions.md")
            assert "Decision 1 \"Which direction?\": A. Referee's view" in doc and "Object's view" not in doc and "branch A Referee of run" in doc
            assert "Decision 2 \"Do you want narration?\": B. No" in doc

            # what was done up to the gate is inherited: kept, not counted again
            idea = a.lane("idea")
            assert idea["inherited"] and idea["status"] == "merged" and idea["gate"] == "approved"
            assert idea["attempts"][0]["inherited"] and idea["attempts"][0]["credits"] == 2.5
            assert Path(idea["worktree"]).is_relative_to(Path(a.s["repo"]).parent) and idea["conv"] is None
            assert a.lane("make")["status"] in ("waiting", "queued", "running") and not a.lane("make").get("inherited")
            assert svc.board(parent.rid)["run"]["credits"] == 2.5 and svc.board(a.rid)["run"]["credits"] is None
            detail = svc.board(a.rid)["run"]
            assert detail["parent"] == {"id": parent.rid, "label": "A Referee", "option": "A"} and detail["branches"] == []
            assert svc.board(parent.rid)["run"]["branches"] == parent.s["branches"]
            assert next(x for x in detail["roles"] if x["key"] == "idea")["inherited"] is True
            cards = {x["id"]: x for x in svc.cards()}
            assert (cards[a.rid]["parent"], cards[a.rid]["branch"]) == (parent.rid, "A Referee")
            assert (cards[parent.rid]["parent"], cards[parent.rid]["branch"], cards[parent.rid]["status"]) == (None, None, "branched")

            # the siblings go on at the same time; an unrelated new run still waits
            await settle(svc, a, c)
            assert sorted(x.parent_session_key for x in mgr.live()) == sorted([f"video-builder-team:{a.rid}", f"video-builder-team:{c.rid}"])
            assert {mgr.role_of(x) for x in mgr.live()} == {"make"}
            make_a = next(x for x in mgr.live() if x.parent_session_key == f"video-builder-team:{a.rid}")
            assert "A (Referee's view)" in make_a.task and "Object's view" not in make_a.task and make_a.cwd.startswith(str(Path(a.s["repo"]).parent))
            await refused(svc.create_run("Another film"), "run_active")
            await refused(svc.retry(parent.rid), "branched")
            assert "sign off in each branch" in await refused(svc.signoff(parent.rid, "A. Person"), "not_signable")

            # GET /runs/<id>/branches: the family side by side, asked through the parent or any branch
            Path(a.s["run_wt"], "renders").mkdir()
            Path(a.s["run_wt"], "renders", "cut.mp4").write_bytes(b"\0" * 64)
            make_c = next(x for x in mgr.live() if x.parent_session_key == f"video-builder-team:{c.rid}")
            act(make_c, {"out/film.md": "final film\n"})
            finish(make_c)
            await settle(svc, c)
            r = await call(routes, "GET", f"/runs/{c.rid}/branches")
            via_parent = (await call(routes, "GET", f"/runs/{parent.rid}/branches")).body
            assert r.status == 200 and [b["id"] for b in via_parent["branches"]] == [b["id"] for b in r.body["branches"]]
            body = r.body
            assert body["parent"] == {"id": parent.rid, "title": parent.s["title"], "status": "branched"}
            assert [b["id"] for b in body["branches"]] == [a.rid, c.rid]
            ba, bc = body["branches"]
            assert set(ba) == ts_types()[0]["BranchRun"] and set(body) == ts_types()[0]["BranchList"]
            assert (ba["label"], ba["option"], ba["title"], ba["gate"], ba["signoff"]) == ("A Referee", "A", a.s["title"], None, None)
            assert ba["delivery"] == "renders/cut.mp4" and ba["media"][0]["path"] == "renders/cut.mp4" and ba["credits"] is None
            assert bc["gate"] == {"role": "make", "label": "Final film", "state": "pending"} and bc["credits"] == 2.5 and bc["delivery"] is None
            assert ba["wall_s"] >= 0 and set(ba["media"][0]) == ts_types()[0]["MediaItem"]
            lone = await call(routes, "GET", "/runs/r1102zzzz/branches")
            assert lone.status == 404

            # stopping one branch leaves the other going; it may be retried beside its sibling
            r = await call(routes, "POST", f"/runs/{a.rid}/stop")
            assert r.status == 200 and a.s["status"] == "stopped" and c.s["status"] == "gating" and not c.ended
            assert make_a.id in mgr.cancelled
            assert (await svc.retry(a.rid))["roles"] == ["make"]
            assert await svc.gate(c.rid, "make", "approve")
            assert c.s["status"] == "done"
            assert (await svc.signoff(c.rid, "A. Person"))["signoff"]["by"] == "A. Person"  # each branch signs on its own

            # made once: asked again (or after a restart), nothing new; a branch the parent lost track of is listed again
            parent.s["branches"].pop()
            n = len(svc.runs)
            await svc._ensure_branches()
            assert len(svc.runs) == n and [b["id"] for b in parent.s["branches"]] == [a.rid, c.rid]
        finally:
            await svc.stop()

    asyncio.run(go())


def test_a_branch_the_app_did_not_get_to_make_is_made_on_a_later_pulse(tmp_path, monkeypatch):
    async def go():
        mgr = FakeManager()
        svc, _ = make_service(tmp_path, monkeypatch, mgr)
        await svc.start()
        try:
            parent = await to_g0(svc, mgr)
            real, calls = svc._branch, []

            async def crash(run):  # the app went down right after the gate was approved
                calls.append(run.rid)
                return []
            svc._branch = crash
            out = await svc.gate(parent.rid, "idea", "approve", answers={"1": ["A", "B"]})
            assert out["status"] == "branched" and out["branches"] == [] and calls == [parent.rid]
            svc._branch = real
            await svc._ensure_branches()
            assert [b["option"] for b in parent.s["branches"]] == ["A", "B"]
            assert [svc.runs[b["id"]].s["parent"]["label"] for b in parent.s["branches"]] == ["A Referee", "B List"]
        finally:
            await svc.stop()

    asyncio.run(go())
