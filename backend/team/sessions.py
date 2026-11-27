"""Role agents as Kiro Crew chat sessions: every role of a run gets one session, in a folder of the run under
"Video Builder team" in the dashboard's sidebar. A person can open any of them, read every step and type into it; the app
still dispatches, merges, tests and sends work back. This is the only way the app runs agents: it talks to Kiro Crew
through its HTTP API (``gateway.py``) and never reaches into the Crew process.

``SessionManager`` is the agent manager the sequencer and the board use (``spawn_session``, ``get``, ``all_agents``,
``cancel``, ``continue_conversation_async``, ``remind``, ``recent``, ``history``, ``credits_of`` …); its ``SessionInfo`` objects
carry what ``agent_fields`` below reads. Tests pass a fake with the same surface.

A role may name the Crew member it is (``member``, e.g. ``aidlc-product-agent`` of the "Agents" page): its session boots
the app's own template of that role (prompt, tools). Without it the session falls back to the Crew member of the
same name, else to Crew's default agent; ``agent_kind`` says which it got.

What a session takes (checked by ``scripts/probe-sessions.py``): ``POST /api/chat/slots`` in the run's folder, then
its project directory set to the role's worktree (the agent's cwd), then ``trust`` for that one slot (the app holds
``permissions.sessionApproval``, granted by the owner), then the task sent as one message. A turn is over when the
slot is idle twice in a row and the transcript has the reply. A turn KiroCrew could not start (an ``error`` row,
e.g. ``memory_unavailable`` from a race at turn start) is sent again, at most twice.

State lives in ``sessions.json`` in the app's data dir, so a backend reload keeps every role's session.
"""

from __future__ import annotations

import asyncio
import json
import os
import re
import secrets
import tempfile
import time
from pathlib import Path
from typing import Any, Callable

from .gateway import GatewayError

PREFIX = "s-"
ROOT_FOLDER = "Video Builder team"
IDLE_POLLS = 2          # idle this many polls in a row (after the reply is in) = the turn is over
MISSING_POLLS = 3       # gone from this many listings in a row = closed or deleted by someone
RESENDS = 2             # a turn KiroCrew refused to start is sent again at most this often
NO_START_S = 90.0       # sent, idle and nothing in the transcript for this long: send again
STALL_S = 180.0         # busy with no new transcript row for this long: shown as "stalled"
DONE_LINE = re.compile(r"^\s*DONE\s*[:：]", re.M)  # a turn is the agent's work finished only when its reply says so (a full-width colon is accepted too)
STUCK_S = 240.0         # busy with nothing new for this long: the turn is stopped and the agent told to carry on
NUDGES = 2              # a turn cut short (a transient model error, or stuck) is continued at most this often
TRANSIENT = re.compile(r"transient|5\d\d|runtime failed|timed? ?out|overloaded|rate.?limit|throttl|temporarily|unavailable",
                       re.I)
HISTORY = 400
_FIELDS = ("id", "task", "parent_session_key", "slot", "title", "folder", "cwd", "model", "conv_root", "send_ids",
           "requested", "started", "sent_at", "done", "queued", "queued_reason", "result", "streaming_text", "error",
           "user_stopped", "talking", "gone", "turns", "tool_count", "last_tool", "last_activity", "stalled", "credits", "calls",
           "resends", "seen_busy", "idle", "missing", "sig", "agent", "agent_kind", "nudges", "tools_before")
KNOWLEDGE_TOOL = "local_knowledge_search"  # kirocrew-core's knowledge search: shown as "Knowledge search"


def _num(val: Any, default: float = 0) -> float:
    return val if isinstance(val, (int, float)) and not isinstance(val, bool) else default


def first_line(text: Any) -> str:
    return str(text or "").split("\n", 1)[0].strip()


def find_agent(mgr: Any, agent_id: str | None) -> Any | None:
    """A role's agent by id, else None."""
    if mgr is None or not agent_id:
        return None
    try:
        return mgr.get(agent_id)
    except Exception:  # noqa: BLE001
        return None


def find_by_tag(mgr: Any, parent: str, match: Callable[[str], bool]) -> Any | None:
    """The newest agent of *parent* whose task's first line passes *match*: finds one whose id never reached run.json
    (the app stopped between the start and the save), so it is adopted instead of started twice."""
    try:
        infos = list(mgr.all_agents)
    except Exception:  # noqa: BLE001
        infos = []
    hits = [i for i in infos if getattr(i, "parent_session_key", "") == parent and match(first_line(getattr(i, "task", "")))]
    return max(hits, key=lambda i: _num(getattr(i, "started", 0))) if hits else None


async def cancel(mgr: Any, agent_id: str) -> bool:
    try:
        return bool(await mgr.cancel(agent_id))
    except Exception:  # noqa: BLE001
        return False


async def cancel_parent(mgr: Any, parent: str) -> None:
    """Every agent of *parent* still going (catches one started while the run was being stopped)."""
    try:
        await mgr.cancel_for_parent(parent)
    except Exception:  # noqa: BLE001
        pass


def agent_fields(info: Any) -> dict[str, Any]:
    """What the sequencer and the board read of a role's agent, read defensively."""
    def g(name: str, default: Any = None) -> Any:
        return getattr(info, name, default)

    error, stopped = str(g("error", "") or ""), bool(g("user_stopped", False))
    queued = bool(g("queued", False))
    return {
        "id": str(g("id", "") or ""), "done": bool(g("done", False)), "queued": queued,
        "queued_reason": str(g("queued_reason", "") or "") or ("queued, waiting for Kiro Crew to start this session" if queued else "") or None,
        "result": str(g("result", "") or ""), "text": str(g("streaming_text", "") or ""), "error": error or None,
        "outcome": "stopped" if stopped else ("failed" if error else "completed"),
        "turns": int(_num(g("turns"))), "tool_count": int(_num(g("tool_count"))), "last_tool": str(g("last_tool", "") or ""),
        # every tool call of the agent's task, also those before the orchestrator stopped a turn and sent a follow-up
        "tool_total": int(_num(g("tools_before"))) + int(_num(g("tool_count"))),
        "last_activity": _num(g("last_activity"), 0) or None, "started": _num(g("started"), 0) or None,
        "stalled": bool(g("stalled", False)), "awaiting": bool(g("_awaiting_approval", False)),
        "talking": bool(g("talking", False)),
    }


class SessionInfo:
    """What ``agent_fields`` reads of a role's agent, plus what a session needs."""

    conversation_key = ""
    result_path = ""
    _awaiting_approval = False

    def __init__(self, **kw: Any) -> None:
        self.id = ""
        self.task = ""
        self.parent_session_key = ""
        self.slot: str | None = None
        self.title = ""
        self.folder = ""
        self.cwd = ""
        self.model = ""
        self.conv_root: str | None = None  # the session's first info: what a fix round continues
        self.send_ids: list[str] = []
        self.requested = time.time()
        self.started: float | None = None
        self.sent_at: float | None = None
        self.done = False
        self.queued = True
        self.queued_reason: str | None = "opening the Crew session"
        self.result = ""
        self.streaming_text = ""
        self.error: str | None = None
        self.user_stopped = False
        self.turns = 0
        self.tool_count = 0
        self.last_tool = ""
        self.last_activity: float | None = None
        self.stalled = False
        self.gone = False      # Kiro Crew no longer has this session (deleted there): "Open the session in Crew" would fail
        self.talking = False   # a person is talking with the agent in its Crew session: its turns end without DONE
        self.credits: float | None = None
        self.calls: list[dict[str, Any]] = []
        self.resends = 0
        self.seen_busy = False
        self.idle = 0
        self.missing = 0
        self.sig = ""
        self.agent = ""        # the Crew member asked for
        self.agent_kind = ""   # what the session got: member, template, or "" (Crew's default agent)
        self.nudges = 0        # times a cut-short turn was continued
        self.tools_before = 0  # tool calls before the latest follow-up message (tool_count counts from that one)
        for k, v in kw.items():
            setattr(self, k, v)

    def to_dict(self) -> dict[str, Any]:
        return {k: getattr(self, k) for k in _FIELDS}

    @classmethod
    def from_dict(cls, d: dict[str, Any]) -> "SessionInfo":
        return cls(**{k: d[k] for k in _FIELDS if k in d})


def _tool_call(m: dict[str, Any], scrub: Callable[[str], str]) -> dict[str, Any]:
    meta = m.get("meta") if isinstance(m.get("meta"), dict) else {}
    name = str(meta.get("tool_name") or "") or "tool"
    detail = str(m.get("content") or "").replace("🔧", "").strip()
    raw = meta.get("input")
    try:
        args = json.loads(raw) if isinstance(raw, str) and raw.strip().startswith("{") else raw
    except ValueError:
        args = None
    if isinstance(args, dict):
        for k in ("command", "path", "file_path", "pattern", "query"):
            if isinstance(args.get(k), str) and args[k].strip():
                detail = args[k]
                break
    tool = {"shell": "Running", "execute_bash": "Running", "write": "Writing", "fs_write": "Writing", "read": "Reading",
            "fs_read": "Reading", "glob": "Finding", "grep": "Searching", KNOWLEDGE_TOOL: "Knowledge search",
            "knowledge_list_sources": "List knowledge sources"}.get(name, name[:1].upper() + name[1:])
    for word in (tool, name):  # KiroCrew's row text often starts with the tool's own word ("Reading a.md:1")
        if detail.lower().startswith(word.lower() + " "):
            detail = detail[len(word) + 1:]
            break
    detail = " ".join(scrub(detail).split())
    return {"at": _epoch(m.get("ts")), "tool": tool, "kind": str(meta.get("kind") or "") or None,
            "detail": (detail[:119] + "…") if len(detail) > 120 else (detail or None)}


def _epoch(stamp: Any) -> float:
    from datetime import datetime

    try:
        return datetime.fromisoformat(str(stamp).replace("Z", "+00:00")).timestamp()
    except ValueError:
        return 0.0


def _slug(text: str) -> str:
    return re.sub(r"[^a-z0-9-]+", "-", text.lower()).strip("-")[:40] or "run"


class SessionManager:
    sessions = True

    def __init__(self, gw: Any, *, app: str, state_file: Path, log: Any, now: Callable[[], float] = time.time,
                 scrub: Callable[[str], str] = lambda s: s) -> None:
        self.gw, self.app, self.state_file, self.log, self.now, self.scrub = gw, app, Path(state_file), log, now, scrub
        self._infos: dict[str, SessionInfo] = {}
        self._folders: dict[str, dict[str, Any]] = {}  # parent → {"id", "name"}
        self._folder_lock = asyncio.Lock()
        self._tasks: set[asyncio.Task[Any]] = set()
        self._dirty = False
        self.max_concurrent = 16

    # ---- persistence ----------------------------------------------------------------------------------- #

    def load(self) -> None:
        try:
            data = json.loads(self.state_file.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            return
        for d in data.get("infos", []):
            if isinstance(d, dict) and str(d.get("id", "")).startswith(PREFIX):
                info = SessionInfo.from_dict(d)
                if not info.done and info.queued and not info.slot:  # it was being opened when the app stopped
                    info.done, info.error = True, "this session was not open yet when the app restarted"
                self._infos[info.id] = info
        self._folders = {k: v for k, v in (data.get("folders") or {}).items() if isinstance(v, dict)}

    def _save_now(self) -> None:
        self.state_file.parent.mkdir(parents=True, exist_ok=True)
        keep = sorted(self._infos.values(), key=lambda i: i.requested)[-400:]
        text = json.dumps({"infos": [i.to_dict() for i in keep], "folders": self._folders}, ensure_ascii=False)
        fd, tmp = tempfile.mkstemp(dir=self.state_file.parent, prefix=".sessions.")
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            fh.write(text)
            fh.flush()
            os.fsync(fh.fileno())
        os.replace(tmp, self.state_file)

    async def save(self) -> None:
        if self._dirty:
            self._dirty = False
            await asyncio.to_thread(self._save_now)

    # ---- the agent manager surface the sequencer and the board use ------------------------------------- #

    def get(self, agent_id: str) -> SessionInfo | None:
        return self._infos.get(agent_id)

    @property
    def all_agents(self) -> list[SessionInfo]:
        return list(self._infos.values())

    @property
    def running_count(self) -> int:
        return sum(1 for i in self._infos.values() if not i.done and not i.queued)

    @property
    def queued_count(self) -> int:
        return sum(1 for i in self._infos.values() if not i.done and i.queued)

    def spawn_session(self, task: str, *, parent_session_key: str, cwd: str, model: str | None = None, title: str = "",
                      folder: str = "", agent: str = "", **_: Any) -> SessionInfo:
        """A new session for a role (synchronous: it is opened in the background, on the next poll)."""
        info = SessionInfo(id=PREFIX + secrets.token_hex(5), task=task, parent_session_key=parent_session_key, cwd=cwd,
                           model=model or "", title=title or "agent", folder=folder or parent_session_key,
                           requested=self.now(), agent=agent or "")
        info.conv_root = info.id
        self._infos[info.id] = info
        self._dirty = True
        self._background(self._open(info))
        return info

    async def continue_conversation_async(self, conv_id: str, task: str, *, parent_session_key: str, **_: Any) -> SessionInfo:
        """The next turn in the session of *conv_id* (a fix or review round keeps the role's whole conversation)."""
        root = self._infos.get(conv_id)
        info = SessionInfo(id=PREFIX + secrets.token_hex(5), task=task, parent_session_key=parent_session_key,
                           requested=self.now(), conv_root=conv_id)
        self._infos[info.id] = info
        self._dirty = True
        if root is None or not root.slot:
            info.done, info.error = True, "conversation_gone: cannot find this role's session"
            return info
        busy = [i for i in self._infos.values() if i.slot == root.slot and not i.done and i is not info]
        if busy:
            info.done, info.error = True, "conversation_busy: this session still has an unfinished turn"
            return info
        info.slot, info.title, info.folder, info.cwd, info.model = root.slot, root.title, root.folder, root.cwd, root.model
        info.agent, info.agent_kind = root.agent, root.agent_kind
        try:
            await self._send(info)
        except Exception as exc:  # noqa: BLE001
            info.done, info.error = True, f"could not send: {exc}"[:300]
            return info
        info.queued, info.queued_reason, info.started = False, None, self.now()
        return info

    async def cancel(self, agent_id: str) -> bool:
        info = self._infos.get(agent_id)
        if info is None or info.done:
            return False
        if info.slot:
            try:
                await self.gw.stop(info.slot)
            except Exception as exc:  # noqa: BLE001
                self.log.info("video-builder-team: stopping session %s: %s", info.slot, exc)
        info.done, info.user_stopped = True, True
        self._dirty = True
        return True

    async def cancel_for_parent(self, parent: str) -> None:
        await asyncio.gather(*(self.cancel(i.id) for i in list(self._infos.values()) if i.parent_session_key == parent))

    # ---- what the board and the sequencer read beyond SubagentInfo -------------------------------------- #

    def credits_of(self, agent_id: str) -> float | None:
        info = self._infos.get(agent_id)
        return info.credits if info is not None else None

    def slot_of(self, agent_id: str | None) -> str | None:
        info = self._infos.get(agent_id or "")
        return info.slot if info is not None else None

    def recent(self, agent_id: str | None) -> list[dict[str, Any]]:
        info = self._infos.get(agent_id or "")
        return list(info.calls[-8:]) if info is not None else []

    def history(self, agent_id: str) -> list[dict[str, Any]]:
        info = self._infos.get(agent_id)
        return list(info.calls) if info is not None else []

    def folder_of(self, parent: str) -> dict[str, Any] | None:
        return self._folders.get(parent)

    # ---- opening, sending, watching -------------------------------------------------------------------- #

    def _background(self, coro: Any) -> None:
        task = asyncio.get_running_loop().create_task(coro)
        self._tasks.add(task)
        task.add_done_callback(self._tasks.discard)

    async def _folder_for(self, info: SessionInfo) -> str:
        async with self._folder_lock:
            have = self._folders.get(info.parent_session_key)
            if have and have.get("id"):
                return str(have["id"])
            folders = await self.gw.folders()
            root = next((f for f in folders if f.get("name") == ROOT_FOLDER and not f.get("parent_id")
                         and f.get("owner_app") in (self.app, None, "")), None)
            if root is None:
                root = await self.gw.create_folder(ROOT_FOLDER)
            run_dir = str(Path(info.cwd).parents[1]) if info.cwd and len(Path(info.cwd).parents) > 1 else None
            sub = await self.gw.create_folder(info.folder[:60], parent_id=str(root.get("id") or ""),
                                              project_dir=run_dir if run_dir and Path(run_dir).is_dir() else None)
            self._folders[info.parent_session_key] = {"id": str(sub.get("id") or ""), "name": info.folder[:60],
                                                      "root": str(root.get("id") or "")}
            self._dirty = True
            return self._folders[info.parent_session_key]["id"]

    async def _open(self, info: SessionInfo) -> None:
        try:
            folder_id = await self._folder_for(info)
            n = sum(1 for i in self._infos.values() if i.parent_session_key == info.parent_session_key and i.slot) + 1
            name = f"{self.app}-{_slug(info.parent_session_key.split(':')[-1])}-{n}-{secrets.token_hex(2)}"
            row = await self._create(info, name, folder_id)
            key = str(row.get("key") or row.get("name") or "")
            if not key:
                raise GatewayError(0, "creating the session did not return a key", "no_key")
            info.slot = key
            await self.gw.set_project(key, info.cwd)
            await self.gw.trust(key)
            await self._send(info)
            info.queued, info.queued_reason, info.started = False, None, self.now()
        except asyncio.CancelledError:
            raise
        except Exception as exc:  # noqa: BLE001
            info.done, info.error = True, f"failed to open the Crew session: {exc}"[:300]
            self.log.warning("video-builder-team: opening a session for %s failed: %s", info.title, exc)
        self._dirty = True

    async def _create(self, info: SessionInfo, name: str, folder_id: str) -> dict[str, Any]:
        """The slot, booting the role from the template this app registered in Kiro Crew (``<role>-agent``: its prompt,
        tools); the Crew member of that name when there is no such template; else Crew's default agent. A Crew member
        itself carries no prompt (a Bot starts from the built-in worker), so the template comes first."""
        kinds = ("template", "member", "") if info.agent else ("",)
        for kind in kinds:
            # Kiro Crew accepts a template by its own inner name (``<role>-agent``); the namespaced ``<app>--<role>-agent``
            # is answered with 409 agent_choice_unavailable
            asked = f"{info.agent}-agent" if kind == "template" else info.agent
            try:
                row = await self.gw.create_slot(name=name, title=info.title, folder_id=folder_id, model=info.model,
                                                agent=asked if kind else "", agent_kind=kind)
            except GatewayError as exc:
                if kind and exc.status in (400, 404, 409):
                    self.log.info("video-builder-team: %s as a %s is not there (%s), trying the next", info.agent, kind, exc.code)
                    continue
                raise
            info.agent_kind = kind
            return row
        raise GatewayError(409, f"cannot open a session for {info.agent}", "agent_choice_unavailable")  # pragma: no cover

    def knowledge_hits(self, agent_id: str | None) -> list[dict[str, Any]]:
        """What the role's session asked the knowledge base (Knowledge search calls), oldest first."""
        info = self._infos.get(agent_id or "")
        return [c for c in (info.calls if info is not None else []) if c.get("tool") == "Knowledge search"]

    def agent_of(self, agent_id: str | None) -> dict[str, str] | None:
        info = self._infos.get(agent_id or "")
        return {"name": info.agent, "kind": info.agent_kind} if info is not None and info.agent else None

    async def _send(self, info: SessionInfo) -> None:
        sid = f"{info.id}-{len(info.send_ids)}"
        info.send_ids.append(sid)
        info.sent_at, info.idle, info.seen_busy, info.sig = self.now(), 0, False, ""
        info.last_activity = info.sent_at
        self._dirty = True
        await self.gw.send(str(info.slot), info.task, sid)

    async def _follow_up(self, info: SessionInfo, text: str, shown: str) -> None:
        """One more message from the orchestrator into the same task (the reply to it is the task's result)."""
        info.tools_before, info.tool_count = info.tools_before + info.tool_count, 0  # the next poll counts from here
        sid = f"{info.id}-{len(info.send_ids)}"
        info.send_ids.append(sid)
        info.sent_at, info.idle, info.seen_busy, info.sig = self.now(), 0, False, ""
        info.last_activity = info.sent_at
        info.last_tool = shown
        self._dirty = True
        await self.gw.send(str(info.slot), text, sid)

    async def _nudge(self, info: SessionInfo, why: str) -> None:
        """The turn was cut short (the model backend failed mid-way, or it hung): the same session is told to carry on;
        what it did so far is in its worktree. Counted against NUDGES."""
        info.nudges += 1
        self.log.info("video-builder-team: session %s was cut short (%s), continuing (%d)", info.slot, why, info.nudges)
        await self._follow_up(info, "(Orchestrator) Your previous turn was interrupted: " + why + ". Everything you changed is in the working directory: run `git status` and "
                              "`git log --oneline -3` to see how far you got, then finish the original task; when done, commit as originally asked, and write `DONE: ` plus a one-sentence summary on the first line of your last reply.",
                              f"Interrupted ({why}); the orchestrator asked it to carry on (attempt {info.nudges})")

    async def remind(self, agent_id: str, message: str) -> bool:
        """The orchestrator interrupts a working agent (its budget is nearly used up): the current turn is stopped and
        *message* is sent into the same session; the agent's answer to it is its task's result. False: not live."""
        info = self._infos.get(agent_id)
        if info is None or info.done or info.queued or not info.slot:
            return False
        try:
            await self.gw.stop(str(info.slot))
        except Exception as exc:  # noqa: BLE001 - an idle turn has nothing to stop
            self.log.info("video-builder-team: stopping session %s before a reminder: %s", info.slot, exc)
        await self._follow_up(info, message, "the orchestrator reminded it to wrap up")
        return True

    def gone_slots(self) -> set[str]:
        """Slots Kiro Crew no longer has (the person or Crew deleted the session): no point offering to open them."""
        return {str(i.slot) for i in self._infos.values() if i.slot and i.gone}

    async def _check_gone(self) -> None:
        """Now and then, mark the finished sessions Crew has dropped (one listing, at most every 30 s)."""
        now = self.now()
        if now - float(getattr(self, "_gone_at", 0) or 0) < 30:
            return
        todo = [i for i in self._infos.values() if i.slot and not i.queued and not i.gone and (i.done or i.talking)]
        if not todo:
            return
        self._gone_at = now
        try:
            keys = {str(r.get("key") or "") for r in await self.gw.slots()}
        except Exception:  # noqa: BLE001
            return
        for i in todo:
            if str(i.slot) not in keys:
                i.missing_done = getattr(i, "missing_done", 0) + 1
                if i.missing_done >= 2:
                    i.gone, self._dirty = True, True
            else:
                i.missing_done = 0

    async def poll(self) -> None:
        """One look at every live session: a single listing, then the transcript of each one that is live."""
        await self._check_gone()
        live = [i for i in self._infos.values() if not i.done and i.slot and not i.queued]
        if live:
            try:
                rows = {str(r.get("key") or ""): r for r in await self.gw.slots()}
            except Exception as exc:  # noqa: BLE001
                self.log.info("video-builder-team: listing sessions failed: %s", exc)
                rows = None
            if rows is not None:
                await asyncio.gather(*(self._update(i, rows.get(str(i.slot))) for i in live), return_exceptions=True)
        await self.save()

    async def _update(self, info: SessionInfo, row: dict[str, Any] | None) -> None:
        now = self.now()
        if row is None:
            info.missing += 1
            if info.missing >= MISSING_POLLS:
                info.done, info.error = True, "Crew can no longer find this session (it was closed or deleted)"
                self._dirty = True
            return
        info.missing = 0
        busy = bool(row.get("running") or row.get("pending_approval") or int(row.get("queue_depth") or 0))
        info._awaiting_approval = bool(row.get("pending_approval"))
        try:
            msgs = await self.gw.messages(str(info.slot), limit=300)
        except Exception as exc:  # noqa: BLE001
            self.log.info("video-builder-team: reading session %s failed: %s", info.slot, exc)
            return
        mine = None
        for idx in range(len(msgs) - 1, -1, -1):
            meta = msgs[idx].get("meta") if isinstance(msgs[idx].get("meta"), dict) else {}
            if msgs[idx].get("role") == "user" and meta.get("sendId") in info.send_ids:
                mine = idx
                break
        after = msgs[mine + 1:] if mine is not None else []
        calls = [_tool_call(m, self.scrub) for m in after if m.get("role") == "tool"]
        replies = [m for m in after if m.get("role") == "assistant" and str(m.get("content") or "").strip()]
        errors = [m for m in after if m.get("role") == "error"]
        info.calls, info.tool_count, info.turns = calls[-HISTORY:], len(calls), len(replies)
        if calls:
            info.last_tool = f"{calls[-1]['tool']} {calls[-1]['detail'] or ''}".strip()
        spent = [((m.get("meta") or {}).get("turn_stats") or {}).get("credits") for m in replies]
        vals = [float(v) for v in spent if isinstance(v, (int, float))]
        info.credits = round(sum(vals), 3) if vals else info.credits
        sig = f"{len(after)}:{len(str(after[-1].get('content') or '')) if after else 0}"
        if sig != info.sig:
            info.sig, info.last_activity = sig, now
        if busy and not calls and not replies:  # it has not produced a word or a tool call yet: it is queued in Crew waiting for its turn (this can take long when memory is tight and there are many sessions); that is not stalled, so do not interrupt
            info.last_activity = now
        info.stalled = busy and now - float(info.last_activity or now) > STALL_S
        self._dirty = True
        quiet = now - float(info.last_activity or now)
        if busy and quiet > STUCK_S and info.nudges < NUDGES:  # hung: stop the turn, then let it carry on
            try:
                await self.gw.stop(str(info.slot))
            except Exception as exc:  # noqa: BLE001
                self.log.info("video-builder-team: stopping stuck session %s: %s", info.slot, exc)
            await self._nudge(info, f"no activity for {int(quiet)} seconds")
            return
        last = after[-1] if after else None
        if (not busy and last is not None and last.get("role") == "error" and (calls or replies) and info.nudges < NUDGES
                and TRANSIENT.search(f"{last.get('content') or ''} {(last.get('meta') or {}).get('code') or ''}")):
            await self._nudge(info, "temporary error in the model backend")  # mid-way: the first-turn refusal below sends the task again
            return
        if errors and not replies and not calls and not busy:
            if info.resends < RESENDS:  # KiroCrew did not start the turn (memory_unavailable at turn start and the like)
                info.resends += 1
                self.log.info("video-builder-team: session %s refused the turn (%s), sending again", info.slot,
                              ((errors[-1].get("meta") or {}).get("code") or "error"))
                await self._send(info)
                return
        if not after and not busy and now - float(info.sent_at or now) > NO_START_S and info.resends < RESENDS:
            info.resends += 1
            await self._send(info)
            return
        if busy:
            info.seen_busy, info.idle = True, 0
            return
        info.idle += 1
        if info.idle < IDLE_POLLS or not (replies or errors or (info.seen_busy and info.idle >= IDLE_POLLS + 1)):
            return
        # A person is talking to it in the session (the message is not from the orchestrator): the end of a turn does not mean the work is done. It is done only when its reply has a "DONE:" line;
        # otherwise this turn only answered the person, the item stays open, downstream does not proceed, and the budget stops counting.
        human = [m for m in after if m.get("role") == "user" and (m.get("meta") or {}).get("sendId") not in info.send_ids
                 and not str(m.get("content") or "").startswith("(Orchestrator)")]
        if replies and human and not DONE_LINE.search(str(replies[-1].get("content") or "")):
            info.talking, info.idle = True, 0
            self._dirty = True
            return
        info.talking = False
        if replies:
            info.result = str(replies[-1].get("content") or "")
            info.streaming_text = "\n\n".join(str(m.get("content") or "") for m in replies)[-20000:]
        elif errors:
            info.error = (str(errors[-1].get("content") or "") or "KiroCrew reported an error")[:300]
        else:
            info.error = "this turn ended without a reply"
        info.done = True

    # ---- cleaning up the demo sessions ----------------------------------------------------------------- #

    async def cleanup(self, keep_parents: set[str]) -> dict[str, int]:
        """Delete every session this app opened, except those of *keep_parents* (runs still going), and hide the run
        folders they leave empty under "Video Builder team": KiroCrew lets only a person delete a folder."""
        keep_slots = {i.slot for i in self._infos.values() if i.parent_session_key in keep_parents and i.slot}
        keep_folders = {str(v.get("id")) for k, v in self._folders.items() if k in keep_parents}
        slots = [r for r in await self.gw.slots() if r.get("app") == self.app and str(r.get("key")) not in keep_slots]
        deleted = 0
        for r in slots:
            try:
                await self.gw.delete_slot(str(r.get("key")))
                deleted += 1
            except Exception as exc:  # noqa: BLE001
                self.log.info("video-builder-team: deleting session %s: %s", r.get("key"), exc)
        folders = await self.gw.folders()
        root_ids = {str(f.get("id")) for f in folders if f.get("name") == ROOT_FOLDER and not f.get("parent_id")}
        gone = 0
        for f in folders:
            fid = str(f.get("id"))
            if (str(f.get("parent_id") or "") in root_ids and fid not in keep_folders and f.get("owner_app") == self.app
                    and not f.get("hidden")):
                try:
                    await self.gw.hide_folder(fid)
                    gone += 1
                except Exception as exc:  # noqa: BLE001
                    self.log.info("video-builder-team: hiding folder %s: %s", fid, exc)
        for parent in [k for k in self._folders if k not in keep_parents]:
            self._folders.pop(parent, None)
        for info in self._infos.values():
            if info.parent_session_key not in keep_parents and info.slot:
                if not info.done:
                    info.done, info.user_stopped = True, True
                info.slot = None
        self._dirty = True
        await self.save()
        return {"sessions": deleted, "folders": gone}
