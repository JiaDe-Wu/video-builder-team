"""The app's single service object per enable: the runs, the background loop that moves them, and the role sessions.
Built by ``register_routes`` (no I/O), started by ``on_startup``, stopped by ``on_shutdown``."""

from __future__ import annotations

import asyncio
import json
import logging
import re
import time
from pathlib import Path
from typing import Any, Callable

from . import board, branches, checks, outputs, routing, safefs, uploads
from . import setup as setup_mod
from . import settings as settings_mod
from . import samples as samples_mod
from . import standards as standards_mod
from . import store as store_mod
from .constants import APP_NAME, APP_ROOT, TARGET_TEMPLATE, TASK_TEMPLATE_FILE, TEAM_DIR, TEAM_FILE, TICK_S, WORK_ROOT
from .gateway import Gateway, GatewayError
from .sessions import SessionManager
from .httpkit import AppError
from .store import RID_RE, Store
from . import team as team_mod
from .team import Deps, TeamRun, load_team, new_rid, new_state
from . import site as site_mod
from .site import Site

_REGISTRY: dict[str, "Service"] = {}
_SECRETS = re.compile(r"(?i)((?:password|passwd|secret|token|api[_-]?key|authorization)\s*[=:]\s*|bearer\s+)\S+"
                      r"|AKIA[0-9A-Z]{16}|sk-[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9]{20,}")



def strip_frontmatter(text: str) -> str:
    """A ``---`` header block at the top of a task template (the workspace's frontmatter) is dropped: the task's first
    line must be the app's marker."""
    if text.startswith("---\n"):
        end = text.find("\n---", 4)
        if end != -1:
            return text[end + 4:].lstrip("\n")
    return text

def basic_scrub(text: str) -> str:
    return _SECRETS.sub(lambda m: (m.group(1) or "") + "[redacted]", text)


class Service:
    def __init__(self, ctx: Any, *, manager: Any = None, work_root: Path | None = None, template: Path | None = None,
                 run_tests: Callable[..., Any] | None = None, tick_s: float = TICK_S,
                 now: Callable[[], float] = time.time, opener: Callable[[list[str]], Any] | None = None,
                 sessions: Any = None) -> None:
        """*manager*: the agent manager the runs use (a fake in tests); by default the role sessions."""
        self.ctx = ctx
        self.name = getattr(ctx, "name", APP_NAME) or APP_NAME
        self.log = getattr(ctx, "logger", None) or logging.getLogger(APP_NAME)
        self.data_dir = Path(getattr(ctx, "data_dir", ".") or ".")
        self.started = False
        self.runs: dict[str, TeamRun] = {}
        self.work_root = Path(work_root) if work_root else WORK_ROOT
        self.tick_s = tick_s
        # state/ (site.json, sessions.json), runs/, uploads/ and library/ are agentReadOnlyDirs in app.json: a role
        # session can read them and write nothing there; the backend still writes them, never through a link
        self.state_dir = self.data_dir / STATE_DIR
        self.site = Site(scrub=self.scrub, state_file=self.state_dir / "site.json", runs_root=self.work_root / "runs")
        self._opener = opener or _open_on_this_mac
        # every role's agent is a Kiro Crew chat session, opened through the gateway's chat API
        self.sessions = sessions or SessionManager(Gateway(self.name, APP_ROOT / ".app_secret", token_source=self._ctx_token), app=self.name,
                                                   state_file=self.state_dir / "sessions.json", log=self.log,
                                                   scrub=self.scrub)
        self._agents = manager if manager is not None else self.sessions
        self._deps = Deps(store=Store(self.data_dir / "runs"), manager=self.manager,
                          run_tests=run_tests or checks.run_tests, template=Path(template or TARGET_TEMPLATE),
                          scrub=self.scrub, now=now, log=self.log, deploy=self._deploy, members=self.member_names)
        self._loop: asyncio.Task[None] | None = None
        self._ticks: dict[str, asyncio.Task[None]] = {}
        self._failures: dict[str, int] = {}
        self._creating = asyncio.Lock()
        # what Kiro Crew has around the team: its members ("Agents") and knowledge sources ("Knowledge base > Sources"), read
        # every CREW_REFRESH_S by the pulse; None while never read (or the app may not read them)
        self.crew: dict[str, Any] = {"at": float("-inf"), "members": None, "knowledge": None, "error": ""}
        self._live_runs: set[str] = set()  # the runs seen going last pulse: one that has ended since keeps its roster
        self._events_cache: dict[str, tuple[int, list[dict[str, Any]]]] = {}  # rid → (seq, every event): the CTO view
        self._branch_retry: dict[str, float] = {}  # a parent whose branch runs could not all be made: when to try again

    def manager(self) -> Any:
        """The agent manager the runs, the board and the Outputs view use: the role sessions."""
        return self._agents

    async def _ctx_token(self) -> str:
        """An app token from the hook context (``ctx.app_token()``), or ``""`` on a Kiro Crew that has none."""
        fn = getattr(self.ctx, "app_token", None)
        return (await fn() or "") if callable(fn) else ""

    def scrub(self, text: str) -> str:
        """KiroCrew's own outbound redaction (``ctx.scrub``) when there is one, else a few obvious patterns."""
        if not text:
            return ""
        sdk = getattr(self.ctx, "scrub", None)
        if sdk is not None:
            try:
                return sdk.outbound(text).text
            except Exception:  # noqa: BLE001
                pass
        return basic_scrub(text)

    async def start(self) -> None:
        if self.started:
            return
        self.data_dir.mkdir(parents=True, exist_ok=True)
        await asyncio.to_thread(self._move_state)
        for state, events in await asyncio.to_thread(self._deps.store.load_all):
            try:
                self.runs[state["id"]] = TeamRun(state, self._deps, events)
            except Exception:  # noqa: BLE001
                self.log.exception("video-builder-team: run %s cannot be loaded", state.get("id"))
        for run in self.runs.values():  # signed off before the signature merged the PR (0.6.0): it does now, once
            sig = run.s.get("signoff")
            if isinstance(sig, dict) and "merged" not in sig and not run.s.get("imported"):
                sig["merged"] = await run.merge_pr()
                await run.save()
        await asyncio.to_thread(self.sessions.load)
        self.started = True
        self._redeploy_task = asyncio.create_task(self._redeploy_latest())
        self._loop = asyncio.create_task(self._forever())
        self.log.info("video-builder-team: started, %d runs, data in %s", len(self.runs), self.data_dir)

    def _move_state(self) -> None:
        """site.json and sessions.json lived in the data folder itself before 0.4.1, where a session can write: they
        move into state/ once (a link left in their place is removed, never read)."""
        for name in STATE_FILES:
            old, new = self.data_dir / name, self.state_dir / name
            try:
                if safefs.kind(self.data_dir, old) == "file" and not safefs.exists(self.data_dir, new):
                    safefs.write_bytes(self.data_dir, new, safefs.read_bytes(self.data_dir, old))
                safefs.unlink(self.data_dir, old)
            except OSError as exc:
                self.log.info("video-builder-team: cannot move %s into %s/: %s", name, STATE_DIR, exc)

    async def stop(self) -> None:
        self.started = False
        tasks = [t for t in (self._loop, *self._ticks.values()) if t is not None]
        for task in tasks:
            task.cancel()
        await asyncio.gather(*tasks, return_exceptions=True)
        self._loop, self._ticks = None, {}
        await self.site.stop()
        await self.sessions.gw.close() if hasattr(self.sessions.gw, "close") else None

    async def _forever(self) -> None:
        while True:
            try:
                await self.pulse()
            except asyncio.CancelledError:
                raise
            except Exception:  # noqa: BLE001
                self.log.exception("video-builder-team: background pulse failed")
            await asyncio.sleep(self.tick_s)

    async def pulse(self) -> None:
        """One beat: what the role sessions did, then a tick for every active run that is not ticking already."""
        try:
            await self.sessions.poll()
        except Exception:  # noqa: BLE001
            self.log.exception("video-builder-team: polling the role sessions failed")
        if time.monotonic() - self.crew["at"] >= CREW_REFRESH_S:
            await self.refresh_crew()
        for rid in list(self._live_runs):
            run = self.runs.get(rid)
            if run is not None and run.ended:
                await self.freeze_roster(run)
        self._live_runs = {rid for rid, run in self.runs.items() if not run.ended}
        await self._ensure_branches()
        for rid, run in list(self.runs.items()):
            if not run.ended and rid not in self._ticks:
                self._ticks[rid] = asyncio.create_task(self._tick(run))

    async def _tick(self, run: TeamRun) -> None:
        try:
            await run.tick()
            self._failures.pop(run.rid, None)
        except asyncio.CancelledError:
            raise
        except Exception:  # noqa: BLE001
            n = self._failures[run.rid] = self._failures.get(run.rid, 0) + 1
            if n in (1, 5) or n % 50 == 0:
                self.log.exception("video-builder-team: tick of %s failed (%d in a row)", run.rid, n)
        finally:
            if self._ticks.get(run.rid) is asyncio.current_task():
                self._ticks.pop(run.rid, None)

    async def refresh_crew(self) -> None:
        """The members and knowledge sources Kiro Crew has now (the app reads them; it never changes them)."""
        self.crew["at"] = time.monotonic()
        errors = []
        for key, call in (("members", self.sessions.gw.members), ("knowledge", self.sessions.gw.knowledge_sources)):
            try:
                self.crew[key] = await call()
            except (GatewayError, AttributeError) as exc:
                errors.append(f"{key}: {exc}"[:160])
        self.crew["error"] = "; ".join(errors)

    async def freeze_roster(self, run: TeamRun) -> None:
        """A run that just ended keeps the team's members as they were then (Crew's "Agents" page, its workspace): looking
        back at it later shows that team, not whoever joined since. Runs that ended before this never got one."""
        ws = run.team.get("workspace")
        names = self.member_names(ws) if ws else None
        if names is None or "crew_members" in run.s:
            return
        run.s["crew_members"] = sorted(names)
        await run.save()

    def _setup(self) -> setup_mod.Setup:
        return setup_mod.Setup(self.sessions.gw, team=load_team(TEAM_FILE))

    async def setup_status(self) -> dict[str, Any]:
        return await self._setup().status()

    async def setup_plan(self) -> dict[str, Any]:
        return await self._setup().plan()

    def member_names(self, workspace: str | None = None) -> set[str] | None:
        """The Crew members' names (those of *workspace* only, when given: the team's own "Agents")."""
        rows = self.crew.get("members")
        if rows is None:
            return None
        return {str(r.get("name")) for r in rows if not workspace or r.get("workspace") == workspace}

    def knowledge_id(self, name: str) -> str:
        """The id of the knowledge source called *name* ("" when Crew has none, or the app has not read them yet)."""
        row = next((r for r in self.crew.get("knowledge") or [] if name and r.get("name") == name), None)
        return str(row.get("id") or "") if row else ""

    def knowledge_view(self, name: str) -> dict[str, Any] | None:
        """One knowledge source as the page shows it: how many documents are in, and whether it is still indexing."""
        rows = self.crew.get("knowledge")
        if not name or rows is None:
            return None
        return board.source_row(name, next((r for r in rows if r.get("name") == name), {}))

    async def create_run(self, requirement: str, model: str | None = None, source: str | None = None,
                         team_name: str | None = None, attachments: list[dict[str, Any]] | None = None,
                         settings: dict[str, Any] | None = None) -> str:
        """One run at a time: every run spends real credits. *model* (optional) replaces the team's default model
        for every role of this run that does not name its own. *source* (optional) is an existing project the team
        takes over instead of the demo template; *team_name* (optional) is a ``team-*.json`` under team/."""
        if not self.started:
            raise AppError("The app has not finished starting; try again shortly", "not_started", 503)
        async with self._creating:
            # a run that waits at a person's gate does no work and spends no credits, so it does not block a new run; only a run with an agent working (or queued) does
            active = [r.rid for r in self.runs.values() if not r.ended and r.s.get("status") != "gating"]
            if active:
                raise AppError(f"A run is already going ({active[0]}): wait for it to reach a person's gate, or stop it first", "run_active", 409)
            src = Path(source).expanduser() if source else None
            if src is not None and not src.is_dir():
                raise AppError(f"The project directory to take over does not exist: {source}", "bad_source")
            team_file = TEAM_DIR / team_name if team_name else TEAM_FILE
            # The team file and its task template are in team/, which a role session can write: both are read from their
            # folder without following a link. The project a run copies comes only from the person (*source*), never
            # from a team file.
            try:
                team = await asyncio.to_thread(load_team, team_file)
                tmpl_name = team.get("task_template")  # a team file may bring its own task template (an .md under team/)
                if tmpl_name is not None and (not isinstance(tmpl_name, str) or not re.fullmatch(r"[\w-]+\.md", tmpl_name)):
                    raise ValueError(f"task_template must be the name of an .md file under team/: {tmpl_name}")
                tmpl_file = TEAM_DIR / tmpl_name if tmpl_name else TASK_TEMPLATE_FILE
                template = await asyncio.to_thread(safefs.read_text, tmpl_file.parent, tmpl_file)
                template = strip_frontmatter(template)  # the workspace's md header is not part of the task
            except (OSError, ValueError) as exc:
                raise AppError(f"Cannot read the team configuration: {exc}", "bad_team", 500)
            if team.get("needs_source") and src is None:
                raise AppError("This team works on an existing project: give the project directory first (source)", "needs_source")
            if model:
                team = {**team, "defaults": {**team.get("defaults", {}), "model": model}}
            rid = new_rid(self.runs)
            if attachments:  # documents, reference images, logos and links from the user: save them and write the paths at the end of the requirement
                saved = await asyncio.to_thread(uploads.save, attachments, self.data_dir / "uploads" / rid, self.data_dir)
                requirement += uploads.requirement_block(saved)
            requirement += settings_mod.requirement_block(settings or {})
            state = new_state(rid, requirement, team, template, self.work_root, self._deps.template, self._deps.now(),
                              source=src)
            state["standards"] = standards_mod.match(requirement, team)
            state["roster"] = routing.roster_of(team)  # the whole team as it was when this run began
            kb_id = self.knowledge_id(str((team.get("knowledge") or {}).get("source") or ""))
            if kb_id:  # the roles search this company's source only (two companies' "Brand guidelines" would both answer)
                state["knowledge_source_id"] = kb_id
            run = TeamRun(state, self._deps)
            run.emit("run", f"Run started: {state['title']}")
            if team.get("workspace") and any(r.get("optional") for r in team["roles"]):
                await self.refresh_crew()  # "hired" means being on the "Agents" page now: a member added a moment ago counts
                run.leave_out_unhired(self.member_names(team["workspace"]))
            if state["standards"]:
                run.emit("standards", "Company standards that apply: " + ", ".join(f"\"{x['title']}\"" for x in state["standards"] if x["kind"] != "data")
                         + ("; data used: " + ", ".join(f"\"{x['title']}\"" for x in state["standards"] if x["kind"] == "data")
                            if any(x["kind"] == "data" for x in state["standards"]) else ""))
            await run.save()
            self.runs[rid] = run
            task = self._ticks[rid] = asyncio.create_task(self._tick(run))
        await asyncio.shield(task)  # the repository is set up and the first role started before the answer
        return rid

    async def stop_run(self, rid: str) -> dict[str, Any]:
        run = self.runs.get(rid) if RID_RE.match(rid or "") else None
        if run is None:
            raise AppError("No such run", "not_found", 404)
        if not await run.stop():
            raise AppError(f"The run has already ended ({run.s['status']})", "run_ended", 409)
        return {"ok": True, "run": rid, "status": run.s["status"]}

    def _run(self, rid: str) -> TeamRun:
        run = self.runs.get(rid) if RID_RE.match(rid or "") else None
        if run is None:
            raise AppError("No such run", "not_found", 404)
        return run

    async def retry(self, rid: str, roles: Any = None, note: str = "") -> dict[str, Any]:
        """Retry: the failed roles of *rid* (all of them, or those named) get another round; an ended run carries on."""
        run = self._run(rid)
        self._not_imported(run, "retry")
        if roles is not None and (not isinstance(roles, list) or not all(isinstance(r, str) for r in roles)):
            raise AppError("roles must be a list of role names", "invalid_roles")
        if run.s["status"] == "branched":
            raise AppError("This run has been split into branches; retry inside a branch", "branched", 409)
        async with self._creating:  # a branch may go on beside its siblings; any other run waits
            active = [r.rid for r in self.runs.values() if not r.ended and r.rid != run.rid
                      and r.s.get("status") != "gating"  # a run waiting on a person is not working (same rule as a new run)
                      and branches.family(r) != branches.family(run)]
            if active:
                raise AppError(f"A run is already going ({active[0]}); only one runs at a time", "run_active", 409)
            picked = await run.retry(roles or None, note=note)
        if not picked:
            raise AppError("There is no failed role to retry", "nothing_to_retry", 409)
        return {"ok": True, "run": run.rid, "roles": picked, "status": run.s["status"]}

    async def gate(self, rid: str, role: str, decision: str, note: str = "", delivery: Any = None,
                   answers: Any = None, risk: Any = None) -> dict[str, Any]:
        """A person at a gate: approve, send the role back with what to change, or discuss (it answers; the gate stays).
        *delivery*: the delivery tag they confirm; *answers*: their choice for each question the role put to them; *risk*:
        with a send-back, what the send-back kept from going live (``{what, amount}``)."""
        run = self._run(rid)
        spec = run.roles.get(role) or {}
        pending = bool(spec) and run.lane(role).get("gate") == "pending"
        if decision == "discuss" and pending and not note.strip():
            raise AppError("A discussion needs what you want to ask or talk over", "no_message")
        if decision == "discuss" and pending and not run.discuss_allowed(role):
            raise AppError("This gate cannot be discussed (the team has not enabled it, or the discussion rounds are used up)", "no_discuss", 409)
        if decision == "approve" and pending and run.lane(role).get("overrule") and not note.strip():
            raise AppError("The review still says \"Needs changes\": to overrule it and let the run through, give a reason (it is recorded on the sign-off sheet)", "no_reason")
        if (decision == "revise" and pending and not spec.get("writable")
                and not team_mod.review_targets(note, run.team["roles"])
                and not team_mod.review_targets(run.overrule_review(role), run.team["roles"])):
            raise AppError("A send-back has to say who gets it, for example \"Send back: Editor\"", "no_target")
        problem = run.answers_problem(role, answers) if decision == "approve" and pending else ""
        if problem:
            raise AppError(problem, "invalid_answers")
        async with self._creating:  # several directions picked: the branch runs are made before anything else starts
            if not await run.gate(role, decision, note, delivery, answers, risk if decision == "revise" else None):
                raise AppError("This role is not waiting for approval right now", "not_gated", 409)
            made = await self._branch(run) if run.s["status"] == "branched" else []
        out = {"ok": True, "run": run.rid, "role": role, "decision": decision, "status": run.s["status"]}
        if run.s["status"] == "branched":
            out["branches"] = [dict(b) for b in run.s.get("branches") or []]
            if len(made) < len(run.s["branching"]["options"]):
                out["error"] = run.s.get("branch_error") or "The branches are not all created yet; the app will try again"
        return out

    async def _branch(self, parent: TeamRun) -> list[str]:
        """The branch runs of a ``branched`` run that are not there yet, made now (call it holding ``_creating``): each
        is listed on the parent at once, and starts moving on its own tick. Returns the ids made."""
        made: list[str] = []
        if branches.adopt(parent, self.runs):
            await parent.save()
        for opt in branches.missing(parent, self.runs):
            rid = new_rid(self.runs)
            try:
                run = await branches.make(parent, opt, rid, self.work_root, self._deps)
            except Exception as exc:  # noqa: BLE001 - the pulse tries again
                self.log.exception("video-builder-team: branch %s of %s cannot be made", opt.get("label"), parent.rid)
                parent.s["branch_error"] = f"Branch {opt.get('label')} could not be created: {exc}"[:300]
                parent.emit("failed", parent.s["branch_error"])
                await parent.save()
                self._branch_retry[parent.rid] = time.monotonic() + BRANCH_RETRY_S
                break
            self.runs[rid] = run
            parent.s["branches"].append({"id": rid, "label": opt["label"], "option": opt["key"]})
            parent.s.pop("branch_error", None)
            parent.emit("run", f"Branch {opt['label']} started: {rid}")
            await parent.save()
            self._ticks[rid] = asyncio.create_task(self._tick(run))
            made.append(rid)
        return made

    async def _ensure_branches(self) -> None:
        """A run that split at a gate but whose branch runs are not all there (the app stopped in between, or one could
        not be made): made now, at most every BRANCH_RETRY_S after a failure."""
        for run in list(self.runs.values()):
            if run.s.get("status") != "branched" or run.s.get("imported"):
                continue
            if not branches.missing(run, self.runs) and not any(
                    isinstance(r.s.get("parent"), dict) and r.s["parent"].get("id") == run.rid
                    and r.rid not in {b.get("id") for b in run.s.get("branches") or []} for r in self.runs.values()):
                continue
            if time.monotonic() < self._branch_retry.get(run.rid, 0.0):
                continue
            async with self._creating:
                await self._branch(run)

    def branches(self, rid: str) -> dict[str, Any]:
        """``GET /runs/<rid>/branches``: the family of *rid* (it is the parent, or one of its branches)."""
        run = self._run(rid)
        return board.branches_view(self.runs, run, now=time.time())

    async def signoff(self, rid: str, by: str, note: str = "") -> dict[str, Any]:
        """Sign-off: a person takes responsibility for releasing what the team delivered (a finished run only: the
        machine checks and the independent review are in, the person signs for the release)."""
        run = self._run(rid)
        if not run.ended:
            raise AppError("A run can only be signed after it has ended", "run_active", 409)
        if run.sign_block():
            raise AppError(run.sign_block(), "not_signable", 409)
        if run.s.get("signoff"):
            raise AppError(f"Already signed by {run.s['signoff']['by']}", "signed", 409)
        t = run.s["tests"]
        run.s["signoff"] = {"by": by, "note": note, "at": self._deps.now(), "tests": f"{t['passed']}/{t['total']}"}
        pr = run.pr() or {}
        run.s["signoff"]["merged"] = await run.merge_pr()
        merged = f"PR #{pr.get('number')} merged into main ({run.s['signoff']['merged']})" if run.s["signoff"]["merged"] else ""
        run.emit("signoff", f"{by} signed off" + (f": {note}" if note else "") + (f"; {merged}" if merged else ""), role=None)
        await run.save()
        return {"ok": True, "run": run.rid, "signoff": run.s["signoff"]}

    async def import_run(self, state: Any, events: Any, replace: bool = False) -> dict[str, Any]:
        """Import: a finished run recorded on another Mac (v3/export-runs.sh), to look at and replay here. Its record only:
        the code and the Kiro Crew sessions stayed there, so it cannot be retried, opened in a folder or run as a site.
        *replace*: a run imported before is replaced by this record (a run of this Mac never is)."""
        if not isinstance(state, dict) or not isinstance(events, list) or not all(isinstance(e, dict) for e in events):
            raise AppError("The import must have run (the run record) and events (the event list)", "invalid_import")
        rid = str(state.get("id") or "")
        if not RID_RE.match(rid):
            raise AppError(f"Invalid run id: {rid!r}", "invalid_import")
        if state.get("status") not in team_mod.ENDED:
            raise AppError("Only a run that has ended can be imported", "invalid_import")
        if not isinstance(state.get("lanes"), dict) or not isinstance(state.get("team"), dict):
            raise AppError("The run record is incomplete (lanes or team is missing)", "invalid_import")
        if rid in self.runs and not (replace and self.runs[rid].s.get("imported")):
            raise AppError(f"This run is already here: {rid}", "exists", 409)
        state = {**state, "imported": dict(state.get("imported") or {"from": "another Mac"}), "hidden": False}
        events = sorted(events, key=lambda e: int(e.get("seq") or 0))
        if events:
            state["seq"] = max(int(state.get("seq") or 0), int(events[-1].get("seq") or 0))
        lines = [json.dumps(e, ensure_ascii=False) + "\n" for e in events]
        if rid in self.runs:  # replacing an imported run: its events are written again from the start (write appends)
            await asyncio.to_thread(self._deps.store.remove_events, rid)
        await asyncio.to_thread(self._deps.store.write, rid, json.dumps(state, ensure_ascii=False), lines)
        try:
            self.runs[rid] = TeamRun(state, self._deps, events[-200:])
        except Exception as exc:  # noqa: BLE001
            raise AppError(f"Cannot read the run record: {exc}", "invalid_import") from exc
        self._events_cache.pop(rid, None)
        return {"ok": True, "run": rid, "title": state.get("title"), "events": len(events)}

    def _not_imported(self, run: TeamRun, what: str) -> None:
        if run.s.get("imported"):
            raise AppError(f"This run was imported from another Mac and has only its run record, so you cannot {what}", "imported", 409)

    async def hide_run(self, rid: str) -> dict[str, Any]:
        """Remove from the list: a finished run leaves the page's list; its record, code and sessions stay on disk."""
        run = self._run(rid)
        if not run.ended:
            raise AppError("The run is still going; stop it before deleting", "run_active", 409)
        run.s["hidden"] = True
        await run.save()
        return {"ok": True, "run": run.rid}

    def folder(self, rid: str, role: str | None = None) -> Path:
        """Where a run's code is: the run branch's worktree (everything merged), or one role's own worktree."""
        run = self._run(rid)
        self._not_imported(run, "open the folder (the code is on the original Mac)")
        if role in (None, "", "run"):
            path = run.s.get("run_wt")
        elif role in run.roles:
            path = run.lane(role).get("worktree")
        else:
            raise AppError("No such role", "not_found", 404)
        if not path or not Path(path).is_dir():
            raise AppError("This folder has not been created yet", "no_folder", 404)
        return Path(path)

    def film_file(self, rid: str) -> Path:
        """The run's finished film on disk (the real file behind the worktree's link): the newest cut that is not a draft.
        Only a video the board lists for this run, and only under the run's own folder."""
        run = self._run(rid)
        self._not_imported(run, "open the film (the film is on the original Mac)")
        wt = Path(str(run.s.get("run_wt") or ""))
        vids = [m for m in board.media_list(wt) if m["kind"] == "video"]
        vids.sort(key=lambda m: ("draft" in m["path"], -m["mtime"]))
        if not vids:
            raise AppError("There is no final film yet", "no_film", 404)
        real = (wt / vids[0]["path"]).resolve()
        root = wt.parents[1].resolve() if len(wt.parents) > 1 else wt.resolve()
        if not real.is_file() or real.suffix.lower() not in (".mp4", ".mov", ".webm"):
            raise AppError("The film file is gone", "no_film", 404)
        try:
            real.relative_to(root)
        except ValueError:
            raise AppError("The film is not inside this run's own folder", "no_film", 404)
        return real

    async def open_folder(self, rid: str, role: Any = None, app: Any = "finder") -> dict[str, Any]:
        """Open the folder on this Mac: in Finder, or in the Kiro IDE. Only a run's own folders, never a path from
        the request."""
        if role is not None and not isinstance(role, str):
            raise AppError("role must be a role name", "invalid_role")
        if app not in ("finder", "kiro", "film-reveal", "film-play"):
            raise AppError("app can only be finder, kiro, film-reveal or film-play", "invalid_app")
        if app in ("film-reveal", "film-play"):  # the finished film: show it in Finder (selected), or play it in the default player
            path = self.film_file(rid)
            cmd = ["/usr/bin/open", "-R", str(path)] if app == "film-reveal" else ["/usr/bin/open", str(path)]
            rc = await self._opener(cmd)
            if rc not in (0, None):
                raise AppError("Cannot open: the open command failed", "open_failed", 502)
            return {"ok": True, "path": str(path), "app": app}
        path = self.folder(rid, role)
        cmd = ["/usr/bin/open", str(path)] if app == "finder" else ["/usr/bin/open", "-a", "Kiro", str(path)]
        rc = await self._opener(cmd)
        if rc not in (0, None):
            raise AppError("Cannot open: " + ("Kiro is not installed" if app == "kiro" else "the open command failed"), "open_failed", 502)
        return {"ok": True, "path": str(path), "app": app}

    async def events(self, rid: str) -> dict[str, Any]:
        """Every event of a run, for the replay (the board carries only the latest ones)."""
        run = self._run(rid)
        evs = await asyncio.to_thread(store_mod.all_events, self.data_dir / "runs" / run.rid / "events.jsonl")
        return {"run": run.rid, "events": [{**e, "text": self.scrub(str(e.get("text", "")))} for e in evs]}

    async def role_output(self, rid: str, role: str) -> dict[str, Any]:
        return await outputs.role_output(self._run(rid), role, mgr=self.manager(), scrub=self.scrub)

    async def file_view(self, rid: str, role: str, path: Any, view: str) -> dict[str, Any]:
        run = self._run(rid)
        self._not_imported(run, "view file contents (the code is on the original Mac)")
        return await outputs.file_view(run, role, path, view)

    def samples_path(self) -> Path | None:
        """The team file's samples_file (the list generated by tools/samples.py in the repository)."""
        try:
            raw = load_team(TEAM_FILE).get("samples_file")
        except Exception:  # noqa: BLE001 - the team file is broken; other parts of the board will report it
            return None
        return Path(str(raw)).expanduser() if raw else None

    def styles_path(self) -> Path | None:
        try:
            raw = load_team(TEAM_FILE).get("styles_file")
        except Exception:  # noqa: BLE001
            return None
        return Path(str(raw)).expanduser() if raw else None

    def styles(self) -> dict[str, Any]:
        data = settings_mod.public(settings_mod.load(self.styles_path()))
        for st in data["styles"]:  # the picture on a style card: drawn poster and, when there is one, a real sample film
            st["poster"] = self._style_file(st.get("sample"), "poster.jpg") is not None
            st["video"] = self._style_file(st.get("sample"), "video.mp4") is not None
        return data

    @staticmethod
    def _style_file(sample: Any, name: str) -> Path | None:
        """samples/<sample id>/<name> inside the app, or None (the id is checked: a style file is never outside samples/)."""
        if not isinstance(sample, str) or not re.fullmatch(r"[\w.-]{1,80}", sample):
            return None
        path = APP_ROOT / "samples" / sample / name
        return path if path.is_file() else None

    def style_file(self, sid: str, what: str) -> tuple[Path, str]:
        """The poster or film of the style card *sid*: (path, content type)."""
        st = next((s for s in settings_mod.load(self.styles_path())["styles"] if s["id"] == sid), None)
        name, ctype = {"poster": ("poster.jpg", "image/jpeg"), "video": ("video.mp4", "video/mp4")}.get(what, ("", ""))
        found = self._style_file(st.get("sample"), name) if st and name else None
        if found is None:
            raise AppError("No such style picture", "not_found", 404)
        return found, ctype

    def check_settings(self, raw: Any) -> dict[str, Any]:
        try:
            return settings_mod.check(raw, settings_mod.load(self.styles_path()))
        except settings_mod.SettingsError as exc:
            raise AppError(str(exc), "invalid_settings")

    def samples(self) -> dict[str, Any]:
        data = samples_mod.load(self.samples_path())
        return {"samples": samples_mod.public(data), "error": data["error"]}

    def sample_file(self, sid: str, what: Any, i: Any) -> tuple[Path, str]:
        found = samples_mod.file(samples_mod.load(self.samples_path()), sid, str(what or ""), i)
        if found is None and what in ("poster", "video"):  # a style card's own picture (samples/<id>/) when no sample film is listed
            name, ctype = ("poster.jpg", "image/jpeg") if what == "poster" else ("video.mp4", "video/mp4")
            path = self._style_file(sid, name)
            found = (path, ctype) if path else None
        if found is None:
            raise AppError("No such sample file", "not_found", 404)
        return found

    def media_poster(self, rid: str, rel: Any) -> tuple[Path, str]:
        run = self._run(rid)
        wt = Path(run.s["run_wt"])
        out = board.poster_file(wt, rel, root=run.fs_root, cache=run.place(wt, "build/posters"))
        if out is None:
            raise AppError("Cannot extract a poster frame from this film", "not_found", 404)
        return out, "image/jpeg"

    def media_file(self, rid: str, rel: Any, role: Any = None) -> tuple[Path, str]:
        run = self._run(rid)
        wt = Path(run.s["run_wt"])
        if role:  # pictures not merged yet: take them from that role's own working directory, only from the folders in LANE_MEDIA
            lane = run.s["lanes"].get(str(role)) if isinstance(run.s.get("lanes"), dict) else None
            if not lane or not lane.get("worktree") or not isinstance(rel, str) or not rel.startswith(tuple(f + "/" for f, _, _ in board.LANE_MEDIA)):
                raise AppError("No such film or still frame", "not_found", 404)
            wt = Path(lane["worktree"])
        found = board.media_file(wt, rel)
        if found is None:
            raise AppError("No such film or still frame", "not_found", 404)
        return found

    def site_status(self, rid: str) -> dict[str, Any]:
        return self.site.status(self._run(rid).rid)

    async def start_site(self, rid: str) -> dict[str, Any]:
        run = self._run(rid)
        self._not_imported(run, "open the site (the code is on the original Mac)")
        if not run.ended:
            raise AppError("A site can only be opened after the run has ended: while it runs, the app merges and tests in that directory", "run_active", 409)
        if not run.s.get("base"):
            raise AppError("This run has no code yet", "no_code", 409)
        return await self.site.start(run.rid, Path(run.s["run_wt"]))

    async def stop_site(self, rid: str) -> dict[str, Any]:
        run = self._run(rid)
        if self.site.rid == run.rid:
            await self.site.stop()
        return self.site.status(run.rid)

    async def _redeploy_latest(self) -> None:
        """The app stopping stops the site it started: when it starts again, the newest run deployed within its time
        is deployed again the same way, so the demo's last step still opens."""
        try:
            done = [r for r in self.runs.values() if r.ended and not r.s.get("imported") and not r.s.get("hidden")
                    and any(r.lane(k).get("deployed") for k in r.order)]
            if not done:
                return
            run = max(done, key=lambda r: float(r.s.get("ended_at") or 0))
            key = next(k for k in run.order if run.lane(k).get("deployed"))
            spec = run.roles[key].get("deploy") or {}
            if time.time() - float(run.lane(key)["deployed"].get("at") or 0) > float(spec.get("ttl_min") or 120) * 60:
                return
            res = await self._deploy(run.rid, Path(run.s["run_wt"]), spec)
            self.log.info("video-builder-team: redeployed %s after a restart: %s", run.rid, res.get("url") or res.get("error"))
        except Exception:  # noqa: BLE001
            self.log.exception("video-builder-team: redeploying after a restart failed")

    async def _deploy(self, rid: str, wt: Path, spec: dict[str, Any]) -> dict[str, Any]:
        """Deploy execution for a deploy role: the port and health path from the role's ``deploy/local.json`` (else the team's
        defaults), the service started on 127.0.0.1 from the run worktree, healthy only when the path answers 200."""
        cfg: dict[str, Any] = {}
        path = wt / "deploy" / "local.json"
        try:  # from the app's work folder (a run's fs_root) without following a link: a role wrote it
            cfg = json.loads(await asyncio.to_thread(safefs.read_text, self.work_root, path))
        except FileNotFoundError:
            if spec.get("config_required", True):
                return {"ok": False, "error": "There is no deploy/local.json (it must give port and health)"}
        except OSError:
            return {"ok": False, "error": "deploy/local.json is not a plain file in the run's worktree (a link is not read)"}
        except ValueError as exc:
            return {"ok": False, "error": f"deploy/local.json is not valid JSON: {exc}"}
        port = cfg.get("port", spec.get("port", 8080))
        health = cfg.get("health", spec.get("health", "/"))
        if not isinstance(port, int) or not 1024 <= port <= 65535:
            return {"ok": False, "error": f"port in deploy/local.json must be an integer from 1024 to 65535: {port!r}"}
        if not isinstance(health, str) or not health.startswith("/") or len(health) > 200:
            return {"ok": False, "error": f"health in deploy/local.json must be a path starting with /: {health!r}"}
        st = await self.site.start(rid, wt, port=port, ttl_s=float(spec.get("ttl_min") or 120) * 60)
        if st["state"] != "running":
            return {"ok": False, "error": st.get("error") or "the service did not start"}
        code = await site_mod.http_status(int(st["port"]), health)
        if code != 200:
            await self.site.stop()
            return {"ok": False, "error": f"health check GET {health} returned {code or 'no answer'}, not 200"}
        note = "" if st["port"] == port else f"{port} was in use, switched to {st['port']}"
        return {"ok": True, "url": st["url"], "note": note}


    def cards(self) -> list[dict[str, Any]]:
        return board.cards(self.runs)

    def route(self, requirement: str) -> dict[str, Any]:
        """Team preview: which team the orchestrator picks for *requirement*, and why (no run is started); with the
        company standards it touches, which of its members Kiro Crew has, and its knowledge source."""
        out = routing.route(requirement)
        pick = out.get("team")
        names = self.member_names()
        out["crew"] = {"members": sorted(names) if names is not None else None, "error": self.crew.get("error") or ""}
        if pick:
            try:
                full = load_team(TEAM_DIR / pick["file"])
            except (OSError, ValueError):
                full = {}
            out["standards"] = standards_mod.match(requirement, full)
            out["knowledge"] = self.knowledge_view(str((full.get("knowledge") or {}).get("source") or ""))
            here = self.member_names(full["workspace"]) if full.get("workspace") else names  # as create_run looks
            for r in pick["roles"]:
                r["on_crew"] = None if here is None or not r.get("member") else r["member"] in here
        return out

    async def cleanup_sessions(self) -> dict[str, Any]:
        """Clean up ended sessions: delete the Kiro Crew sessions and folders this app opened, except those of a running run and of
        a signed one (a run a person signed off is one to show again: its sessions stay openable)."""
        keep = {r.parent for r in self.runs.values() if not r.ended or r.s.get("signoff")}
        try:
            done = await self.sessions.cleanup(keep)
        except Exception as exc:  # noqa: BLE001
            raise AppError(f"Cleaning up sessions failed: {exc}"[:300], "cleanup_failed", 502)
        return {"ok": True, **done, "kept_runs": sorted(r.rid for r in self.runs.values() if not r.ended or r.s.get("signoff"))}

    def board(self, rid: str | None = None) -> dict[str, Any]:
        return board.build(self.runs, rid, mgr=self.manager(), scrub=self.scrub, now=time.time(), crew=self)

    def _all_events(self, run: TeamRun) -> list[dict[str, Any]]:
        """Every event of *run* (read again only when it has new ones)."""
        seq = int(run.s.get("seq") or 0)
        got = self._events_cache.get(run.rid)
        if got is None or got[0] != seq:
            got = (seq, store_mod.all_events(self.data_dir / "runs" / run.rid / "events.jsonl"))
            self._events_cache[run.rid] = got
        return got[1]


CREW_REFRESH_S = 5.0
STATE_DIR = "state"  # in agentReadOnlyDirs (app.json), with runs, uploads and library
STATE_FILES = ("site.json", "sessions.json")
BRANCH_RETRY_S = 30.0


async def _open_on_this_mac(cmd: list[str]) -> int | None:
    proc = await asyncio.create_subprocess_exec(*cmd, stdin=asyncio.subprocess.DEVNULL, stdout=asyncio.subprocess.DEVNULL,
                                                stderr=asyncio.subprocess.DEVNULL)
    try:
        return await asyncio.wait_for(proc.wait(), 10)
    except asyncio.TimeoutError:
        return None


def get_or_build(ctx: Any) -> Service:
    name = getattr(ctx, "name", APP_NAME) or APP_NAME
    svc = _REGISTRY.get(name)
    if svc is None:
        svc = Service(ctx)
        _REGISTRY[name] = svc
    elif ctx is not svc.ctx:
        svc.ctx = ctx
    return svc


def current(name: str = APP_NAME) -> Service | None:
    return _REGISTRY.get(name)


def discard(name: str = APP_NAME) -> Service | None:
    return _REGISTRY.pop(name, None)
