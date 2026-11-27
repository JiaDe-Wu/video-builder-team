"""Tool node (a role that is a command the app runs in the run's integration worktree) and node budget (an agent role told to
wrap up at 80% of its minutes or tool calls, stopped at 120%)."""

import asyncio
import logging
import os
import time
from pathlib import Path

import pytest

from teamkit import FakeManager, FakeTests, act, finish, make_run, mod, reload, sh, ts_types

team_mod, board, sessions = mod("team"), mod("board"), mod("sessions")
from test_sessions import FakeGateway  # noqa: E402


def raw_team(run="mkdir -p docs/sheets && echo sheet > docs/sheets/x.md", *, bounce_to=("motion",), timeout_s=None,
             gate=True, **extra):
    tool = {"run": run, "label": "Render animatic"}
    if bounce_to is not None:
        tool["bounce_to"] = list(bounce_to)
    if timeout_s is not None:
        tool["timeout_s"] = timeout_s
    role = lambda key, title, deps, writable, **kw: {"key": key, "title": title, "depends_on": deps,  # noqa: E731
                                                     "writable": writable, "outputs": [], "brief": f"{title}'s job", **kw}
    return {"version": 1, "test_command": ["node", "--test", "tests/"],
            "roles": [role("pm", "Producer", [], ["docs/product/**"]), role("motion", "Motion Designer", ["pm"], ["docs/motion/**"]),
                      role("animatic", "Animatic", ["motion"], ["docs/sheets/**"], tool=tool,
                           **({"gate": "human", "gate_label": "Greenlight"} if gate else {})),
                      role("edit", "Editor", ["animatic"], ["docs/edit/**"])],
            "defaults": {"max_fix_rounds": 2}, **extra}


def tool_team(*args, **kw):
    return team_mod.check_team(raw_team(*args, **kw))


async def until(run, cond, limit=15.0, what=""):
    end = time.monotonic() + limit
    while time.monotonic() < end:
        await run.tick()
        if cond():
            return
        await asyncio.sleep(0.05)
    raise AssertionError(f"timed out waiting for {what}: {run.s['status']} {[run.lane(k)['status'] for k in run.order]}")


async def to_tool(run, mgr):
    """pm and motion do their work; the tick after motion merges starts the tool."""
    await run.tick()
    pm = mgr.by_role("pm")
    act(pm, {"docs/product/brief.md": "thirty seconds\n"})
    finish(pm)
    await run.tick()
    motion = mgr.by_role("motion")
    act(motion, {"docs/motion/shots.md": "v1\n"})
    assert run.lane("animatic")["attempts"] == []  # nothing runs before its dependencies are merged
    finish(motion)
    await run.tick()
    assert run.lane("motion")["status"] == "merged" and run.lane("animatic")["status"] in ("running", "merged", "waiting")


def kinds(run, kind):
    return [e for e in run.events if e["kind"] == kind]


# --- the team file ------------------------------------------------------------------------------------------- #

def test_check_team_takes_tool_roles_and_budgets_and_rejects_wrong_ones():
    t = tool_team()
    tool = t["roles"][2]["tool"]
    assert tool == {"run": "mkdir -p docs/sheets && echo sheet > docs/sheets/x.md", "label": "Render animatic",
                    "bounce_to": ["motion"], "timeout_s": 600}
    raw = raw_team(bounce_to=None)
    raw["roles"][2]["tool"]["bounce_to"] = "pm"  # one key, and further up is fine
    assert team_mod.check_team(raw)["roles"][2]["tool"]["bounce_to"] == ["pm"]
    assert team_mod.check_team(raw_team(bounce_to=None))["roles"][2]["tool"]["bounce_to"] == []

    def bad(change, says):
        raw = raw_team()
        change(raw)
        with pytest.raises(ValueError, match=says):
            team_mod.check_team(raw)

    bad(lambda r: r["roles"][2]["tool"].update(bounce_to=["edit"]), "bounce_to")  # downstream, not upstream
    bad(lambda r: r["roles"][2]["tool"].update(bounce_to=["nobody"]), "bounce_to")
    bad(lambda r: r["roles"][2]["tool"].update(bounce_to=["animatic"]), "bounce_to")
    bad(lambda r: r["roles"][2].update(member="vdlc-editor"), "cannot also have a member")
    bad(lambda r: r["roles"][2].update(writable=[]), "writable")
    bad(lambda r: r["roles"][2]["tool"].update(run="  "), "run")
    bad(lambda r: r["roles"][2]["tool"].update(timeout_s=0), "timeout_s")
    bad(lambda r: r["roles"][2]["tool"].update(timeout_s="900"), "timeout_s")
    bad(lambda r: r["roles"][1].update(budget={"minutes": 0}), "budget")
    bad(lambda r: r["roles"][1].update(budget={"hours": 2}), "budget")
    bad(lambda r: r["roles"][2].update(budget={"minutes": 5}), "budget")  # a tool has timeout_s
    bad(lambda r: r["defaults"].update(budget={}), "defaults.budget")

    raw = raw_team(defaults={"max_fix_rounds": 2, "budget": {"tools": 90}, "gate_discuss": True})
    raw["roles"][1]["budget"] = {"minutes": 25}
    run = team_mod.TeamRun(team_mod.new_state("r1101chk", "Requirement", team_mod.check_team(raw), "{run}", Path("/tmp/x"), Path("/tmp/y"), 0),
                           None)
    assert run.budget("motion") == {"minutes": 25} and run.budget("pm") == {"tools": 90} and run.budget("animatic") is None
    assert team_mod.review_targets("Send back: Animatic, Motion Designer", run.team["roles"]) == ["motion"]  # a tool is never sent back
    assert run.discuss_allowed("motion") and not run.discuss_allowed("animatic")


# --- tool nodes ------------------------------------------------------------------------------------------------ #

def test_a_tool_runs_after_its_dependencies_commits_only_its_area_and_waits_at_its_gate(tmp_path):
    async def go():
        mgr = FakeManager()
        cmd = ("mkdir -p docs/sheets && echo VDLC_REPO > docs/sheets/where.md && echo stray > stray.md "
               "&& echo rendered 3 shots")
        run = make_run(tmp_path, mgr, FakeTests([]), team=tool_team(cmd, starter_vars={"VDLC_REPO": "/opt/vdlc"}))
        await to_tool(run, mgr)
        lane = run.lane("animatic")
        await until(run, lambda: lane["status"] == "merged", what="the tool")
        wt = run.s["run_wt"]
        att = lane["attempts"][-1]
        assert att["kind"] == "tool" and att["label"] == "Render animatic" and att["agent"] is None and att["task"].count("/opt/vdlc") == 1
        assert sh(wt, "log", "-1", "--format=%s").strip() == "[run] Animatic (tool)"
        assert sh(wt, "show", "--name-only", "--format=", "HEAD").split() == ["docs/sheets/where.md"]
        assert open(f"{wt}/docs/sheets/where.md").read() == "/opt/vdlc\n"
        assert not os.path.exists(f"{wt}/stray.md") and lane["violations"] == ["stray.md"]  # outside its area: not kept
        assert sh(wt, "status", "--porcelain").strip() == ""  # the log is ignored, the worktree clean
        assert "rendered 3 shots" in open(f"{wt}/build/tools/animatic-1.log", encoding="utf-8").read()
        assert lane["summary"] == "rendered 3 shots" and lane["merged_sha"] == sh(wt, "rev-parse", "HEAD").strip()
        assert run.s["merges"][-1]["role"] == "animatic" and run.s["merges"][-1]["files"] == 1
        assert kinds(run, "merged")[-1]["text"] == "Animatic (tool) finished; committed 1 files"
        assert lane["gate"] == "pending" and kinds(run, "gate")[-1]["text"] == "Waiting for approval: Greenlight"
        assert run.s["status"] == "gating" and not [a for a in mgr.agents.values() if mgr.role_of(a) == "edit"]
        assert len(mgr.spawned) == 2  # no agent for the tool

        out = board.build({run.rid: run}, None, mgr=mgr, scrub=lambda s: s, now=time.time())["run"]
        bl = next(ln for ln in out["roles"] if ln["key"] == "animatic")
        assert bl["agent"] is None and bl["kinds"] == ["tool"] and bl["doing"] == "Render animatic" and bl["model"] == ""
        types, unions = ts_types()  # what the board says about a tool is in the UI's contract
        assert set(bl) == types["Lane"] and set(bl["kinds"]) <= unions["AttemptKind"]
        assert {ln["status"] for ln in out["roles"]} <= unions["LaneStatus"]
        assert {e["kind"] for e in out["events"]} <= unions["TeamEventKind"]

        assert await run.gate("animatic", "approve")
        await run.tick()
        assert mgr.by_role("edit").task.startswith("[video-builder-team run=r1006test role=edit ")

    asyncio.run(go())


def test_sending_a_tools_output_back_at_its_gate_goes_to_the_roles_it_works_from(tmp_path):
    async def go():
        mgr = FakeManager()
        run = make_run(tmp_path, mgr, FakeTests([]), team=tool_team())
        await to_tool(run, mgr)
        lane = run.lane("animatic")
        await until(run, lambda: lane.get("gate") == "pending", what="the gate")
        assert not await run.gate("animatic", "discuss", note="why is it so slow")  # nobody to talk with
        assert await run.gate("animatic", "revise", note="Shot 2 is too slow; make the motion faster")
        motion = run.lane("motion")
        assert lane["status"] == "waiting" and lane["gate"] is None and motion["attempts"][-1]["kind"] == "revise"
        conv, aid, task, _ = mgr.continued[-1]
        assert "The person did not approve at the \"Greenlight\" gate (after Animatic), comment: Shot 2 is too slow; make the motion faster" in task
        a = mgr.agents[aid]
        act(a, {"docs/motion/shots.md": "v2 faster\n"})
        finish(a)
        await until(run, lambda: lane.get("gate") == "pending" and lane["attempt"] == 2, what="the gate again")
        assert lane["status"] == "merged" and kinds(run, "gate")[-1]["text"] == "Waiting for approval: Greenlight"

    asyncio.run(go())


def test_stopping_a_run_kills_its_running_tool_and_retry_runs_it_again(tmp_path):
    async def go():
        mgr = FakeManager()
        run = make_run(tmp_path, mgr, FakeTests([]), team=tool_team("sleep 30", bounce_to=None))
        await to_tool(run, mgr)
        job = run._tools["animatic"]
        await asyncio.sleep(0.3)
        assert await run.stop()
        assert not run._tools and run.lane("animatic")["status"] == "failed"
        await asyncio.sleep(0.1)
        assert job.done() and (job.proc is None or job.proc.returncode is not None)
        assert await run.retry() == ["animatic"]
        assert run.lane("animatic")["attempt"] == 2 and "animatic" in run._tools
        await run.stop()

    asyncio.run(go())


def test_a_failing_tool_bounces_to_its_roles_with_the_log_tail_and_runs_again_once_they_merge(tmp_path):
    async def go():
        mgr = FakeManager()
        cmd = ('test -f docs/motion/fixed.md || { echo "shot 3 has no keyframe"; exit 3; }; '
               "mkdir -p docs/sheets && echo ok > docs/sheets/x.md && echo animatic ready")
        run = make_run(tmp_path, mgr, FakeTests([]), team=tool_team(cmd, gate=False))
        await to_tool(run, mgr)
        lane, motion = run.lane("animatic"), run.lane("motion")
        await until(run, lambda: motion["status"] == "fixing", what="the bounce")
        assert lane["status"] == "waiting" and lane["attempt"] == 1
        err = lane["attempts"][-1]["error"]
        assert err.startswith("exit code 3") and "shot 3 has no keyframe" in err
        bounce = kinds(run, "bounce")[-1]
        assert (bounce["from"], bounce["to"]) == ("animatic", "motion") and "shot 3 has no keyframe" in bounce["text"]
        fix = motion["attempts"][-1]
        assert fix["kind"] == "fix" and fix["label"] == "Fix Animatic (tool)"
        conv, aid, task, _ = mgr.continued[-1]  # the fix round continues motion's own session
        assert "shot 3 has no keyframe" in task and "build/tools/animatic-1.log" in task and "(a tool, not an agent" in task
        await run.tick()
        assert lane["status"] == "waiting" and lane["attempt"] == 1  # it waits for motion to merge again

        a = mgr.agents[aid]
        act(a, {"docs/motion/fixed.md": "added\n"})
        finish(a)
        await until(run, lambda: lane["status"] == "merged", what="the second run")
        assert [x["kind"] for x in lane["attempts"]] == ["tool", "tool"] and lane["summary"] == "animatic ready"
        assert os.path.exists(f"{run.s['run_wt']}/build/tools/animatic-2.log")
        await until(run, lambda: run.lane("edit")["status"] == "running", what="edit")  # no gate: edit starts

    asyncio.run(go())


def test_a_tool_that_runs_too_long_is_killed(tmp_path):
    async def go():
        mgr = FakeManager()
        pid = tmp_path / "pid"
        run = make_run(tmp_path, mgr, FakeTests([]), team=tool_team(f"sleep 30 & echo $! > {pid}; wait", bounce_to=None,
                                                                    timeout_s=1))
        await to_tool(run, mgr)
        t0 = time.monotonic()
        await until(run, lambda: run.lane("animatic")["status"] == "failed", what="the timeout")
        assert time.monotonic() - t0 < 5
        assert run.lane("animatic")["attempts"][-1]["error"].startswith("timed out (1 seconds), stopped")
        child = int(pid.read_text())
        for _ in range(40):  # the whole process group was killed (launchd reaps the orphan)
            try:
                os.kill(child, 0)
            except ProcessLookupError:
                break
            await asyncio.sleep(0.05)
        else:
            raise AssertionError("the tool's child process is still alive")
        assert run.s["status"] == "failed"

    asyncio.run(go())


def test_a_failed_tool_without_bounce_to_waits_for_a_person_and_retry_runs_it_again(tmp_path):
    async def go():
        mgr = FakeManager()
        go_file = tmp_path / "go"
        cmd = f"test -f {go_file} || {{ echo materials incomplete; exit 4; }}; mkdir -p docs/sheets && echo ok > docs/sheets/x.md"
        run = make_run(tmp_path, mgr, FakeTests([]), team=tool_team(cmd, bounce_to=None, gate=False))
        await to_tool(run, mgr)
        lane = run.lane("animatic")
        await until(run, lambda: lane["status"] == "failed", what="the failure")
        assert kinds(run, "failed")[-1]["text"] == "Animatic failed: exit code 4: materials incomplete"
        assert run.s["status"] == "failed" and not kinds(run, "bounce")
        go_file.write_text("1")
        assert await run.retry() == ["animatic"]
        await until(run, lambda: lane["status"] == "merged", what="the retry")
        assert lane["attempt"] == 2 and run.s["status"] == "running"

    asyncio.run(go())


def test_a_tool_whose_job_was_lost_in_a_restart_runs_again(tmp_path):
    async def go():
        mgr = FakeManager()
        tests = FakeTests([])
        cmd = "sleep 0.5; mkdir -p docs/sheets && echo ok > docs/sheets/x.md && echo rerun ok"
        run = make_run(tmp_path, mgr, tests, team=tool_team(cmd, gate=False))
        await to_tool(run, mgr)
        assert run.lane("animatic")["status"] == "running" and "animatic" in run._tools
        run._tools.pop("animatic").cancel()  # the app goes down with it
        await run.save()
        again = reload(tmp_path, mgr, tests)
        await until(again, lambda: again.lane("animatic")["status"] == "merged", what="the rerun")
        lane = again.lane("animatic")
        assert lane["attempt"] == 1 and lane["attempts"][-1]["restarts"] == 1 and lane["summary"] == "rerun ok"
        assert "Animatic runs again: Render animatic (the last run did not finish; the app was restarted)" in [e["text"] for e in kinds(again, "spawned")]

    asyncio.run(go())


def test_an_agent_that_finishes_while_a_tool_runs_is_merged_after_it(tmp_path):
    async def go():
        mgr = FakeManager()
        raw = raw_team("sleep 0.6; mkdir -p docs/sheets && echo ok > docs/sheets/x.md", gate=False)
        raw["roles"].insert(2, {"key": "sound", "title": "Sound", "depends_on": ["pm"], "writable": ["docs/sound/**"],
                                "outputs": []})
        run = make_run(tmp_path, mgr, FakeTests([]), team=team_mod.check_team(raw))
        await to_tool(run, mgr)
        assert run.lane("animatic")["status"] == "running"
        sound = mgr.by_role("sound")
        act(sound, {"docs/sound/mix.md": "mix\n"})
        finish(sound)
        await run.tick()
        assert run.lane("sound")["status"] != "merged" and kinds(run, "warn")[-1]["text"] == "Sound is done; waiting for Animatic (tool) to finish before merging"
        await until(run, lambda: run.lane("sound")["status"] == "merged", what="the held merge")
        assert run.lane("animatic")["status"] == "merged"

    asyncio.run(go())


# --- node budget ------------------------------------------------------------------------------------------------ #

def budget_team(budget):
    return team_mod.check_team({"version": 1, "roles": [
        {"key": "pm", "title": "Producer", "depends_on": [], "writable": ["docs/product/**"], "outputs": [], "budget": budget},
        {"key": "motion", "title": "Motion Designer", "depends_on": ["pm"], "writable": ["docs/motion/**"], "outputs": []}],
        "defaults": {"max_fix_rounds": 1}})


def test_an_agent_near_its_budget_is_told_to_wrap_up_once_and_stopped_past_it(tmp_path):
    async def go():
        clock = [time.time()]
        mgr = FakeManager()
        run = make_run(tmp_path, mgr, FakeTests([]), team=budget_team({"minutes": 10, "tools": 100}), now=lambda: clock[0])
        await run.tick()
        a = mgr.by_role("pm")
        a.started = clock[0]
        a.tool_count = 1  # the budget counts from the first action
        await run.tick()
        assert not mgr.reminded
        clock[0] += 8.4 * 60
        a.tool_count = 30
        await run.tick()
        assert mgr.reminded == [(a.id, "(Orchestrator) This step is nearly out of budget (used 8 minutes, 30 tool calls, budget 10 minutes, 100 tool calls). Wrap up now: "
                                       "commit what is already done, write at the end of your output document what is left undone and where you are stuck, then reply DONE.")]
        att = run.lane("pm")["attempts"][-1]
        assert att["budget_warned"]["sent"] and kinds(run, "warn")[-1]["text"] == "Producer is close to its budget; it was told to wrap up"
        clock[0] += 60
        await run.tick()
        assert len(mgr.reminded) == 1 and run.lane("pm")["status"] == "running"  # once an attempt
        clock[0] += 3 * 60  # 12.4 minutes: it did not wrap up
        await run.tick()
        why = "Over budget: used 12 minutes, 30 tool calls (budget 10 minutes, 100 tool calls); stopped to wait for a person"
        assert run.lane("pm")["status"] == "failed" and att["error"] == why and a.id in mgr.cancelled
        assert kinds(run, "failed")[-1]["text"] == f"Producer failed: {why}" and run.s["status"] == "failed"

        assert await run.retry() == ["pm"]  # the person gives it another round, with a budget of its own
        b = mgr.by_role("pm")
        assert b.id != a.id and "This is start number 2: the last one did not finish (Over budget" in b.task
        b.started = clock[0]
        await run.tick()
        act(b, {"docs/product/brief.md": "thirty seconds\n"})
        finish(b)
        await run.tick()
        assert run.lane("pm")["status"] == "merged" and len(mgr.reminded) == 1

    asyncio.run(go())


def test_a_tool_call_budget_counts_too(tmp_path):
    async def go():
        mgr = FakeManager()
        run = make_run(tmp_path, mgr, FakeTests([]), team=budget_team({"tools": 10}))
        await run.tick()
        a = mgr.by_role("pm")
        a.tool_count = 8
        await run.tick()
        assert "(used 0 minutes, 8 tool calls, budget 10 tool calls)" in mgr.reminded[-1][1]
        a.tool_count = 12
        await run.tick()
        assert run.lane("pm")["attempts"][-1]["error"] == "Over budget: used 0 minutes, 12 tool calls (budget 10 tool calls); stopped to wait for a person"

    asyncio.run(go())


def test_a_reminder_stops_the_sessions_turn_and_counts_its_tool_calls_on(tmp_path):
    async def go():
        gw = FakeGateway()
        mgr = sessions.SessionManager(gw, app="video-builder-team", state_file=tmp_path / "sessions.json", log=logging.getLogger("t"))
        call = {"role": "tool", "content": "🔧 pwd", "meta": {"tool_name": "shell", "input": '{"command": "pwd"}'}}
        gw.script = [[call, call, call], [call, {"role": "assistant", "content": "DONE: wrapped up", "meta": {}}]]
        info = mgr.spawn_session("[video-builder-team run=r1 role=pm]\nwrite", parent_session_key="video-builder-team:r1",
                                 cwd=str(tmp_path / "a" / "b" / "pm"), title="Producer agent")
        await asyncio.sleep(0)
        await asyncio.gather(*mgr._tasks)
        gw.finish(info.slot)  # the rows of the first turn are in, it is still going
        gw.slot_rows[info.slot]["running"] = True
        await mgr.poll()
        assert sessions.agent_fields(info)["tool_total"] == 3
        assert await mgr.remind(info.id, "(Orchestrator) wrap up")
        assert ("stop", info.slot) in gw.calls and gw.msgs[info.slot][-1]["content"] == "(Orchestrator) wrap up"
        gw.finish(info.slot)
        for _ in range(3):
            await mgr.poll()
        f = sessions.agent_fields(info)
        assert f["done"] and f["result"] == "DONE: wrapped up" and (f["tool_count"], f["tool_total"]) == (1, 4)
        assert not await mgr.remind(info.id, "again")  # done: nothing to remind

    asyncio.run(go())


def test_a_tool_stops_bouncing_when_its_roles_come_back_without_a_change(tmp_path):
    """Lesson from branch C: the files the render lacks are not in the motion lane's hands; they come back saying "changed nothing", and when the tool fails again the run stops for a person instead of sending it back a second time."""
    async def go():
        mgr = FakeManager()
        run = make_run(tmp_path, mgr, FakeTests([]), team=tool_team('echo "404 assets/hf/hf.js"; exit 1', gate=False))
        await to_tool(run, mgr)
        lane, motion = run.lane("animatic"), run.lane("motion")
        await until(run, lambda: motion["status"] == "fixing", what="the first bounce")
        aid = mgr.continued[-1][1]
        finish(mgr.agents[aid])  # it changed nothing
        await until(run, lambda: lane["status"] == "failed", what="the stop")
        assert len([e for e in kinds(run, "bounce") if e["to"] == "motion"]) == 1
        assert "nothing changed upstream after the send-back" in lane["attempts"][-1]["error"] and "build/tools/animatic-2.log" in lane["attempts"][-1]["error"]

    asyncio.run(go())


def test_an_agent_whose_session_cannot_write_its_worktree_is_rerun_in_a_new_session(tmp_path):
    """Branch A's motion-a: the Crew session's write scope is wrong (workspace-escape); it reports honestly that it did not finish, and the work is redone once in a fresh session."""
    async def go():
        mgr = FakeManager()
        run = make_run(tmp_path, mgr, FakeTests([]), team=tool_team("echo ok", gate=False))
        first = run.order[0]
        await until(run, lambda: run.lane(first)["status"] == "running", what=first)
        aid = run.lane(first)["attempts"][-1]["agent"]
        finish(mgr.agents[aid], summary="Not finished. fs_write returned deny filesystem matching \"**\", source kiro-scope:workspace-escape")
        await until(run, lambda: run.lane(first)["attempts"][-1].get("agent") not in (None, aid), what="a new session")
        assert run.lane(first)["attempts"][-1].get("scope_retry") and any("wrong write scope" in e["text"] for e in kinds(run, "warn"))

    asyncio.run(go())


def test_the_budget_clock_starts_at_the_first_tool_call_and_a_session_that_never_starts_is_stopped(tmp_path):
    async def go():
        clock = [time.time()]
        mgr = FakeManager()
        run = make_run(tmp_path, mgr, FakeTests([]), team=budget_team({"minutes": 10, "tools": 100}), now=lambda: clock[0])
        await run.tick()
        a = mgr.by_role("pm")
        a.started = clock[0]
        await run.tick()
        clock[0] += 20 * 60  # queued in Kiro Crew for 20 minutes: no tool call yet, nothing is charged
        await run.tick()
        assert run.lane("pm")["status"] != "failed" and not mgr.reminded
        a.tool_count = 1
        await run.tick()  # starts working now
        clock[0] += 5 * 60
        await run.tick()
        assert run.lane("pm")["status"] != "failed" and not mgr.reminded  # 5 of its 10 minutes
        clock[0] += 4 * 60
        a.tool_count = 5
        await run.tick()
        assert mgr.reminded  # 9 of 10 minutes: wrap up

    asyncio.run(go())


def test_a_queued_session_waits_as_long_as_it_takes(tmp_path):
    async def go():
        clock = [time.time()]
        mgr = FakeManager()
        run = make_run(tmp_path, mgr, FakeTests([]), team=budget_team({"minutes": 10, "tools": 100}), now=lambda: clock[0])
        await run.tick()
        a = mgr.by_role("pm")
        a.started = clock[0]
        await run.tick()
        clock[0] += 3 * 3600  # three hours in a Kiro Crew queue
        await run.tick()
        assert run.lane("pm")["status"] != "failed" and not mgr.reminded

    asyncio.run(go())
