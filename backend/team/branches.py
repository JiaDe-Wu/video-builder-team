"""Branch run: a gate whose branch question (``multi`` + ``branch``) got two picks or more splits the run. The parent ends as
``branched``; each pick becomes a run of its own (new id, folder, repository, worktrees), cloned from the parent at that
moment. What was done up to the gate is inherited: kept for history (``inherited``), not counted again in the branch's
credits and time. Everything after the gate is the branch's own; each branch is signed off on its own.
"""

from __future__ import annotations

import asyncio
import json
from pathlib import Path
from typing import Any

from . import gitwork, safefs
from . import team as team_mod
from .team import Deps, TeamRun

INHERITED = ("merged", "skipped", "expanded")  # a lane done before the split; a read-only role's "done" too


def family(run: TeamRun) -> str:
    """The id a run's family goes by: its parent's, for a branch; its own otherwise."""
    up = run.s.get("parent")
    return str(up.get("id")) if isinstance(up, dict) and up.get("id") else run.rid


def missing(parent: TeamRun, runs: dict[str, TeamRun]) -> list[dict[str, Any]]:
    """The picks of a ``branched`` run that have no branch run yet (a crash between the gate and the branches)."""
    spec = parent.s.get("branching")
    if parent.s.get("status") != "branched" or not isinstance(spec, dict):
        return []
    have = {b.get("option") for b in parent.s.get("branches") or []}
    have |= {r.s["parent"].get("option") for r in runs.values()
             if isinstance(r.s.get("parent"), dict) and r.s["parent"].get("id") == parent.rid}
    return [o for o in spec.get("options") or [] if o.get("key") not in have]


def adopt(parent: TeamRun, runs: dict[str, TeamRun]) -> bool:
    """Branch runs on disk that the parent's ``branches`` does not list yet go in it (True when it changed)."""
    listed = {b.get("id") for b in parent.s.setdefault("branches", [])}
    found = sorted((r for r in runs.values() if isinstance(r.s.get("parent"), dict)
                    and r.s["parent"].get("id") == parent.rid and r.rid not in listed),
                   key=lambda r: float(r.s.get("started_at") or 0))
    for r in found:
        up = r.s["parent"]
        parent.s["branches"].append({"id": r.rid, "label": up.get("label"), "option": up.get("option")})
    return bool(found)


async def _role_tips(repo: Path, rid: str) -> dict[str, str]:
    """Each role branch of run *rid* (``team/<rid>/<key>``) → its commit."""
    prefix = f"refs/heads/team/{rid}/"
    _, out, _ = await gitwork.git(repo, "for-each-ref", "--format=%(refname) %(objectname)", prefix.rstrip("/"), locks=False)
    tips = {}
    for line in out.splitlines():
        ref, _, sha = line.partition(" ")
        if ref.startswith(prefix) and sha:
            tips[ref[len(prefix):]] = sha.strip()
    return tips


def _fresh(root: Path, shared_from: Path, work_root: Path) -> None:
    """The branch run's folder, new, with a copy of the parent's shared folder. Both are below *work_root*, which a role
    session can write: a link there is removed or refused, never followed, and a link inside the shared folder is
    copied as a link only when it stays inside it."""
    safefs.remove_tree(work_root, root)  # a half-made branch from an interrupted try
    safefs.make_dir(work_root, root)
    if safefs.kind(work_root, shared_from) == "dir":  # the big generated files (frames, renders, mix) the parent has made so far
        safefs.copy_tree(shared_from, work_root, root / "shared", within=shared_from.parent)


async def make(parent: TeamRun, opt: dict[str, Any], rid: str, work_root: Path, deps: Deps) -> TeamRun:
    """The branch run for pick *opt* (``{key, text, label, form}`` of ``parent.s["branching"]["options"]``)."""
    ps, spec = parent.s, parent.s["branching"]
    root = Path(work_root) / "runs" / rid
    repo, run_wt, now = root / "repo", root / "wt" / "_run", deps.now()
    state = json.loads(json.dumps(ps, ensure_ascii=False))
    for k in ("branching", "branches", "crew_members", "risks", "imported", "signoff"):
        state.pop(k, None)
    state.update(id=rid, title=f"{ps['title']} · branch {opt['label']}", status="running", started_at=now, ended_at=None,
                 paused_s=0.0, repo=str(repo), branch=f"team/{rid}/run", run_wt=str(run_wt), seq=0, hidden=False,
                 parent={"id": ps["id"], "label": opt["label"], "option": opt["key"], "role": spec["role"],
                         "gate": spec["gate"], "question": spec["question"]})
    roles = {r["key"]: r for r in state["team"]["roles"]}
    tips = await _role_tips(Path(ps["repo"]), ps["id"])
    worktrees: list[tuple[Path, str, str]] = []
    for key, lane in list(state["lanes"].items()):
        role = roles.get(key) or {}
        done = lane["status"] in INHERITED or (lane["status"] == "done" and not role.get("writable"))
        if not done:  # not finished when the run split: the branch does it itself
            state["lanes"][key] = team_mod._lane()
            continue
        lane["inherited"] = True
        for att in lane["attempts"]:
            att["inherited"] = True
        lane["conv"] = None  # its session is the parent's: a round in the branch opens a new one
        if role.get("writable") and role.get("tool") is None and lane.get("branch") and key in tips:
            branch, wt = f"team/{rid}/{key}", root / "wt" / key
            lane.update(branch=branch, worktree=str(wt))
            worktrees.append((wt, branch, tips[key]))
        else:
            lane.update(worktree=None, branch=None)
    for a in (state.get("answers") or {}).get(spec["role"]) or []:
        if a.get("id") == spec["question"]:  # this branch's own pick
            rec = a.get("recommend") or ""
            a.update(choice=opt["key"], choices=[opt["key"]], option=opt["text"], differs=bool(rec) and opt["key"] != rec)

    work_root = Path(work_root)
    await asyncio.to_thread(_fresh, root, Path(ps["repo"]).parent / "shared", work_root)
    await gitwork.git(root, "clone", "-q", str(ps["repo"]), str(repo), timeout=300)
    await asyncio.to_thread(safefs.write_text, work_root, repo / ".git" / "config", gitwork.REPO_CONFIG, append=True)
    src_exclude = Path(ps["repo"]) / ".git" / "info" / "exclude"
    if await asyncio.to_thread(safefs.kind, work_root, src_exclude) == "file":  # read without following a link
        await asyncio.to_thread(safefs.copy_file, work_root, src_exclude, work_root, repo / ".git" / "info" / "exclude")
    await gitwork.git(repo, "branch", "-f", state["branch"], spec["head"])
    for _, branch, sha in worktrees:
        await gitwork.git(repo, "branch", "-f", branch, sha)
    await gitwork.git(repo, "remote", "remove", "origin")  # its own repository from here on
    await gitwork.git(repo, "worktree", "add", "-q", str(run_wt), state["branch"])
    for wt, branch, _ in worktrees:
        await gitwork.git(repo, "worktree", "add", "-q", str(wt), branch)

    run = TeamRun(state, deps)
    for wt in [run_wt, *(w for w, _, _ in worktrees)]:
        run.link_shared(wt)
    q = next((x for x in (ps.get("questions") or {}).get(spec["role"]) or [] if x.get("id") == spec["question"]), {})
    run.emit("run", f"Run started: {state['title']} (a branch of {ps['id']} split at the \"{spec['gate']}\" gate; decides {spec['question']} "
                    f"\"{q.get('q') or spec.get('q') or ''}\" and takes {opt['key']}. {opt['text']})")
    if state.get("gate_notes") or state.get("answers"):
        await run._record_decisions()
    if opt.get("form"):
        await run.set_form(opt["form"], f"[run] branch {opt['label']}: form {opt['form']}")
    await run.save()
    return run
